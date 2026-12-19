<?php

// namespace App\Http\Controllers\User\Transfer;

// use App\Http\Controllers\Controller;
// use Illuminate\Http\Request;

// class QrController extends Controller
// {
//     //
// }


namespace App\Http\Controllers\User\Transfer;

use App\Http\Controllers\Concerns\ChecksApproval;
use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\QrTransfer;
use App\Models\Transaction;
use App\Models\TransactionEntrie;
use App\Models\UserNotification;
use App\Support\MainAccount;
use App\Support\QrCodes;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/*
  How QR transfer works:
  1. The payer makes a code for an amount. That amount is LOCKED in their account for 10 minutes.
  2. Whoever scans the code receives the money. The locked money moves to the scanner's main account.
  3. If nobody scans it in 10 minutes (or the payer cancels), the lock is removed.
*/
class QrController extends Controller
{
    use ChecksApproval;

    /** Makes a new code and locks the amount. The PIN (or fingerprint) is checked here, because the payer is not there when it is scanned. */
    public function generate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:'.QrTransfer::MIN, 'max:'.QrTransfer::MAX],
            'note' => ['nullable', 'string', 'max:60'],
            'idempotency_key' => ['required', 'string', 'max:100'],
            'auth' => ['nullable', 'in:biometric'],
            'pin' => ['required_without:auth', 'nullable', 'digits:4'],
        ]);

        $amount = round((float) $data['amount'], 2);

        if ($problem = $this->approvalProblem($request, $amount)) {
            return $problem;
        }

        $result = $this->make($request->user(), $amount, $data['note'] ?? null, $data['idempotency_key']);

        if (isset($result['error'])) {
            return $this->fail(...$result['error']);
        }

        return response()->json([
            'qr' => $result['qr']->load(['user', 'account'])->toApi(),
            'balance' => $result['balance'],
        ], 201);
    }

    /** One of my codes (the screen asks again every few seconds to see if it was scanned). */
    public function show(Request $request, string $code): JsonResponse
    {
        $qr = $request->user()->qrTransfers()->where('code', $code)->firstOrFail();
        $qr = QrCodes::expireIfDue($qr);

        return response()->json(['qr' => $qr->load(['user', 'account', 'usedBy'])->toApi()]);
    }

    /** A new code for the same amount. The old one is closed and its money unlocked first. */
    public function refresh(Request $request, string $code): JsonResponse
    {
        $user = $request->user();
        $old = $user->qrTransfers()->where('code', $code)->firstOrFail();

        if ($old->status === 'used') {
            return $this->fail('qr_used', 'This code was already scanned.', 422);
        }

        QrCodes::release($old->id, 'cancelled');

        $result = $this->make($user, (float) $old->amount, $old->note, 'qr-'.Str::random(24));

        if (isset($result['error'])) {
            return $this->fail(...$result['error']);
        }

        return response()->json([
            'qr' => $result['qr']->load(['user', 'account'])->toApi(),
            'balance' => $result['balance'],
        ], 201);
    }

    /** Closes my code and unlocks the money. */
    public function cancel(Request $request, string $code): JsonResponse
    {
        $qr = $request->user()->qrTransfers()->where('code', $code)->firstOrFail();

        if ($qr->status === 'used') {
            return $this->fail('qr_used', 'This code was already scanned.', 422);
        }

        QrCodes::release($qr->id, 'cancelled');

        return response()->json(['qr' => $qr->refresh()->load(['user', 'account'])->toApi()]);
    }

    /** The scanner reads a code. Shows who is paying and how much, before anything moves. */
    public function resolve(Request $request): JsonResponse
    {
        $data = $request->validate(['payload' => ['required', 'string', 'max:200']]);

        $qr = $this->findFromPayload($data['payload']);

        if (! $qr) {
            return $this->fail('invalid_qr', 'This is not a CloudVault QR code.', 422);
        }

        $qr = QrCodes::expireIfDue($qr);

        if ((int) $qr->user_id === (int) $request->user()->id) {
            return $this->fail('qr_own', 'This is your own code. Show it to the person who will receive the money.', 422);
        }

        if ($qr->status === 'used') {
            return $this->fail('qr_used', 'This code was already scanned.', 422);
        }

        if ($qr->status !== 'active') {
            return $this->fail('qr_expired', 'This code has expired. Ask for a new one.', 422);
        }

        return response()->json(['qr' => $qr->load(['user', 'account'])->toApi()]);
    }

    /** The scanner accepts: the locked money moves to their main account. */
    public function claim(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate(['code' => ['required', 'string', 'max:40']]);

        $found = QrTransfer::where('code', $data['code'])->first();

        if (! $found) {
            return $this->fail('invalid_qr', 'This is not a CloudVault QR code.', 422);
        }

        if ((int) $found->user_id === (int) $user->id) {
            return $this->fail('qr_own', 'You cannot scan your own code.', 422);
        }

        $receiverId = MainAccount::for($user->id)->id;

        $result = DB::transaction(function () use ($found, $user, $receiverId) {
            $qr = QrTransfer::whereKey($found->id)->lockForUpdate()->first();

            // already claimed by this same person (a repeated tap): give the same answer
            if ($qr->status === 'used') {
                return (int) $qr->used_by_user_id === (int) $user->id
                    ? ['qr' => $qr]
                    : ['error' => ['qr_used', 'This code was already scanned.', 422]];
            }

            if ($qr->status !== 'active' || $qr->expires_at->isPast()) {
                return ['error' => ['qr_expired', 'This code has expired. Ask for a new one.', 422]];
            }

            $accounts = Account::whereIn('id', [$qr->account_id, $receiverId])->orderBy('id')->lockForUpdate()->get()->keyBy('id');
            $payer = $accounts[$qr->account_id] ?? null;
            $receiver = $accounts[$receiverId] ?? null;

            if (! $payer || ! $receiver) {
                return ['error' => ['account_missing', 'Something is wrong with this code.', 422]];
            }

            if ($receiver->status !== 'active') {
                return ['error' => ['account_inactive', 'Your account cannot receive money right now.', 403]];
            }

            $amount = (float) $qr->amount;

            // the money was locked when the code was made, so it must still be there
            if ((float) $payer->balance < $amount || (float) $payer->locked_balance < $amount) {
                return ['error' => ['qr_unavailable', 'This code can no longer be paid.', 422]];
            }

            $payerName = strtoupper($payer->account_name);
            $receiverName = strtoupper($receiver->account_name);

            $transaction = Transaction::create([
                'reference' => Transaction::newReference(),
                'idempotency_key' => 'qr-claim-'.$qr->id,
                'type' => 'transfer',
                'category' => 'qr_transfer',
                'channel' => 'qr',
                'sender_account_id' => $payer->id,
                'receiver_account_id' => $receiver->id,
                'recipient_name' => $receiverName,
                'recipient_bank_name' => 'CloudVault',
                'recipient_account_number' => $receiver->account_number,
                'amount' => $amount,
                'fee' => 0,
                'description' => $qr->note ?: 'QR transfer',
                'status' => 'completed',
                'meta' => ['narration' => $qr->note, 'qr_id' => $qr->id],
                'completed_at' => now(),
            ]);

            $payer->decrement('balance', $amount);
            $payer->decrement('locked_balance', $amount);
            $receiver->increment('balance', $amount);
            $payer->refresh();
            $receiver->refresh();

            TransactionEntrie::create([
                'transaction_id' => $transaction->id, 'account_id' => $payer->id,
                'entry_type' => 'debit', 'amount' => $amount, 'balance_after' => $payer->balance,
            ]);
            TransactionEntrie::create([
                'transaction_id' => $transaction->id, 'account_id' => $receiver->id,
                'entry_type' => 'credit', 'amount' => $amount, 'balance_after' => $receiver->balance,
            ]);

            $qr->update([
                'status' => 'used',
                'used_by_user_id' => $user->id,
                'transaction_id' => $transaction->id,
                'used_at' => now(),
            ]);

            $naira = '₦'.number_format($amount, 2);

            UserNotification::create([
                'user_id' => $qr->user_id,
                'type' => 'debit',
                'transaction_id' => $transaction->id,
                'title' => 'Debit alert',
                'message' => "{$receiverName} scanned your QR code. {$naira} was sent.",
                'is_read' => false,
            ]);

            UserNotification::create([
                'user_id' => $user->id,
                'type' => 'credit',
                'transaction_id' => $transaction->id,
                'title' => 'Credit alert',
                'message' => "You received {$naira} from {$payerName} by QR code.",
                'is_read' => false,
            ]);

            return ['qr' => $qr];
        });

        if (isset($result['error'])) {
            return $this->fail(...$result['error']);
        }

        $qr = $result['qr']->load(['user', 'account']);

        return response()->json([
            'transaction_id' => $qr->transaction_id,
            'amount' => (float) $qr->amount,
            'payer_name' => $qr->user?->full_name,
        ]);
    }

    /* ----- helpers ----- */

    /** Locks the amount and creates the code. */
    private function make($user, float $amount, ?string $note, string $key): array
    {
        QrCodes::sweep($user->id); // free the money of old codes first

        $mainId = MainAccount::for($user->id)->id;

        return DB::transaction(function () use ($user, $mainId, $amount, $note, $key) {
            $main = Account::whereKey($mainId)->lockForUpdate()->firstOrFail();

            $existing = QrTransfer::where('idempotency_key', $key)->first();
            if ($existing) {
                return (int) $existing->user_id === (int) $user->id
                    ? ['qr' => $existing, 'balance' => $main->availableBalance()]
                    : ['error' => ['duplicate', 'This request was already used.', 409]];
            }

            if ($main->status !== 'active') {
                return ['error' => ['account_inactive', 'Your account cannot make payments right now.', 403]];
            }

            if ($main->availableBalance() < $amount) {
                return ['error' => ['insufficient_funds', 'Insufficient balance.', 422]];
            }

            if ($user->qrTransfers()->active()->count() >= QrTransfer::MAX_ACTIVE) {
                return ['error' => ['too_many_codes', 'You already have '.QrTransfer::MAX_ACTIVE.' active codes. Cancel one or wait for it to expire.', 422]];
            }

            do {
                $code = Str::lower(Str::random(24));
            } while (QrTransfer::where('code', $code)->exists());

            $main->increment('locked_balance', $amount);

            $qr = QrTransfer::create([
                'code' => $code,
                'idempotency_key' => $key,
                'user_id' => $user->id,
                'account_id' => $main->id,
                'amount' => $amount,
                'note' => $note ? trim($note) : null,
                'status' => 'active',
                'expires_at' => now()->addMinutes(QrTransfer::TTL_MINUTES),
            ]);

            $main->refresh();

            return ['qr' => $qr, 'balance' => $main->availableBalance()];
        });
    }

    /** "CVB:abc123..." -> the code, or null if this is not one of ours. */
    private function findFromPayload(string $payload): ?QrTransfer
    {
        $payload = trim($payload);

        if (! str_starts_with($payload, QrTransfer::PREFIX)) {
            return null;
        }

        return QrTransfer::where('code', substr($payload, strlen(QrTransfer::PREFIX)))->first();
    }

    private function fail(string $code, string $message, int $status): JsonResponse
    {
        return response()->json(['code' => $code, 'message' => $message], $status);
    }
}
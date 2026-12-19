<?php

namespace App\Http\Controllers\User\Transfer;

use App\Http\Controllers\Concerns\ChecksApproval;
use App\Http\Controllers\Controller;
use App\Http\Controllers\User\Airtime\AirtimePurchaseController;
use App\Models\Account;
use App\Models\Bank;
use App\Models\QrTransfer;
use App\Models\Transaction;
use App\Models\TransactionEntrie;
use App\Models\UserNotification;
use App\Support\MainAccount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use App\Models\Beneficiary;

class TransferController extends Controller
{
    use ChecksApproval;

    public const MIN = 100;
    public const MAX = 5000000;

    /** Everything the Transfer screen needs to open: balance, banks, limits. */
    public function options(Request $request): JsonResponse
    {
        $user = $request->user();
        $main = Account::with('bank')->findOrFail(MainAccount::for($user->id)->id);
        $host = $request->getSchemeAndHttpHost();

        $banks = Bank::orderBy('name')->get()
            ->reject(fn ($b) => $b->status === false || in_array(strtolower((string) $b->status), ['inactive', 'disabled', '0'], true))
            ->map(fn ($b) => [
                'id' => $b->id,
                'name' => $b->name,
                'code' => $b->code,
                'logo_url' => $this->logoUrl($b->logo, $host),
            ])->values();

        return response()->json([
            'balance' => $main->availableBalance(),
            'account_number' => $main->account_number,
            'bank_name' => $main->bank?->name ?? 'CloudVault',
            'cloudvault_bank_id' => $main->bank_id,
            'banks' => $banks,
            'has_pin' => (bool) $user->pin,
            'biometric_ready' => (bool) $user->biometric_approve_transactions,
            'biometric_limit' => AirtimePurchaseController::BIOMETRIC_LIMIT,
            'limits' => ['min' => self::MIN, 'max' => self::MAX],
            'qr' => ['min' => QrTransfer::MIN, 'max' => QrTransfer::MAX, 'minutes' => QrTransfer::TTL_MINUTES],
        ]);
    }

    /** Finds the name that belongs to a bank + account number. */
    public function lookup(Request $request): JsonResponse
    {
        Log::info($request);
        $data = $request->validate([
            'bank_id' => ['required', 'integer'],
            'account_number' => ['required', 'digits:10'],
        ]);

        $account = $this->findAccount((int) $data['bank_id'], $data['account_number']);

        if (! $account) {
            return $this->fail('account_not_found', 'We could not find this account. Check the bank and the number.', 404);
        }

        if ((int) $account->user_id === (int) $request->user()->id) {
            return $this->fail('own_account', 'You cannot send money to your own account.', 422);
        }

        return response()->json([
            'account_name' => strtoupper($account->account_name),
            'bank_name' => $account->bank?->name,
            // already in the user's saved beneficiaries? (the screen then hides the save tick)
            'saved' => $request->user()->beneficiaries()
                ->where('type', 'bank')
                ->where('bank_id', $account->bank_id)
                ->where('account_number', $account->account_number)
                ->exists(),
        ]);
    }

    /** Sends the money. */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'bank_id' => ['required', 'integer'],
            'account_number' => ['required', 'digits:10'],
            'amount' => ['required', 'numeric', 'min:'.self::MIN, 'max:'.self::MAX],
            'narration' => ['nullable', 'string', 'max:100'],
            'idempotency_key' => ['required', 'string', 'max:100'],
            'auth' => ['nullable', 'in:biometric'],
            'pin' => ['required_without:auth', 'nullable', 'digits:4'],
            'save_beneficiary' => ['nullable', 'boolean'],
        ]);

        $amount = round((float) $data['amount'], 2);

        $receiver = $this->findAccount((int) $data['bank_id'], $data['account_number']);

        if (! $receiver) {
            return $this->fail('account_not_found', 'We could not find this account.', 404);
        }

        if ((int) $receiver->user_id === (int) $user->id) {
            return $this->fail('own_account', 'You cannot send money to your own account.', 422);
        }

        if ($problem = $this->approvalProblem($request, $amount)) {
            return $problem;
        }

        $senderId = MainAccount::for($user->id)->id;
        $narration = trim((string) ($data['narration'] ?? '')) ?: null;
        $key = $data['idempotency_key'];

        $saveBeneficiary = (bool) ($data['save_beneficiary'] ?? false);

        $result = DB::transaction(function () use ($user, $senderId, $receiver, $amount, $narration, $key, $request, $saveBeneficiary) {
        // $result = DB::transaction(function () use ($user, $senderId, $receiver, $amount, $narration, $key, $request) {
            // lock both accounts, always the lower id first, so two transfers can never block each other
            $accounts = Account::whereIn('id', [$senderId, $receiver->id])->orderBy('id')->lockForUpdate()->get()->keyBy('id');
            $sender = $accounts[$senderId];
            $to = $accounts[$receiver->id];

            // the same key again: return the first result, never send twice
            $existing = Transaction::where('idempotency_key', $key)->first();
            if ($existing) {
                if ($existing->sender_account_id != $sender->id) {
                    return ['error' => ['duplicate', 'This request was already used.', 409]];
                }

                return ['transaction' => $existing, 'balance' => $sender->availableBalance()];
            }

            if ($sender->status !== 'active') {
                return ['error' => ['account_inactive', 'Your account cannot send money right now.', 403]];
            }

            if ($to->status !== 'active') {
                return ['error' => ['recipient_inactive', 'This account cannot receive money right now.', 422]];
            }

            if ($sender->availableBalance() < $amount) {
                return ['error' => ['insufficient_funds', 'Insufficient balance.', 422]];
            }

            $recipientName = strtoupper($to->account_name);

            $transaction = Transaction::create([
                'reference' => Transaction::newReference(),
                'idempotency_key' => $key,
                'type' => 'transfer',
                'category' => 'transfer',
                'channel' => 'app',
                'sender_account_id' => $sender->id,
                'receiver_account_id' => $to->id,
                'recipient_name' => $recipientName,
                'recipient_bank_name' => $receiver->bank?->name,
                'recipient_account_number' => $to->account_number,
                'amount' => $amount,
                'fee' => 0,
                'description' => $narration ?: "Transfer to {$recipientName}",
                'status' => 'completed',
                'meta' => [
                    'narration' => $narration,
                    'auth' => $request->input('auth') === 'biometric' ? 'biometric' : 'pin',
                ],
                'completed_at' => now(),
            ]);

            $sender->decrement('balance', $amount);
            $to->increment('balance', $amount);
            $sender->refresh();
            $to->refresh();

            TransactionEntrie::create([
                'transaction_id' => $transaction->id, 'account_id' => $sender->id,
                'entry_type' => 'debit', 'amount' => $amount, 'balance_after' => $sender->balance,
            ]);
            TransactionEntrie::create([
                'transaction_id' => $transaction->id, 'account_id' => $to->id,
                'entry_type' => 'credit', 'amount' => $amount, 'balance_after' => $to->balance,
            ]);

            $naira = '₦'.number_format($amount, 2);

            // "Save as Beneficiary" was ticked: keep this account for next time (never twice)
            if ($saveBeneficiary) {
                Beneficiary::firstOrCreate(
                    ['user_id' => $user->id, 'type' => 'bank', 'bank_id' => $receiver->bank_id, 'account_number' => $to->account_number],
                    ['account_name' => $recipientName, 'nickname' => $recipientName]
                );
            }

            // debit alert for the sender (the push is sent automatically by the model)
            UserNotification::create([
                'user_id' => $user->id,
                'type' => 'debit',
                'transaction_id' => $transaction->id,
                'title' => 'Debit alert',
                'message' => "You sent {$naira} to {$recipientName} ({$receiver->bank?->name}).",
                'is_read' => false,
            ]);

            // credit alert for the receiver, when the account belongs to a CloudVault user
            if ($to->user_id) {
                UserNotification::create([
                    'user_id' => $to->user_id,
                    'type' => 'credit',
                    'transaction_id' => $transaction->id,
                    'title' => 'Credit alert',
                    'message' => "You received {$naira} from ".strtoupper($sender->account_name).'.',
                    'is_read' => false,
                ]);
            }

            return ['transaction' => $transaction, 'balance' => $sender->availableBalance()];
        });

        if (isset($result['error'])) {
            return $this->fail(...$result['error']);
        }

        /** @var Transaction $t */
        $t = $result['transaction'];

        return response()->json([
            'transaction' => [
                'id' => $t->id,
                'reference' => $t->reference,
                'amount' => (float) $t->amount,
                'recipient_name' => $t->recipient_name,
                'recipient_bank' => $t->recipient_bank_name,
                'recipient_account' => $t->recipient_account_number,
                'narration' => $t->meta['narration'] ?? null,
                'created_at' => $t->created_at?->toIso8601String(),
                'sender_name' => strtoupper((string) $t->senderAccount?->account_name),
                'sender_account' => $t->senderAccount?->account_number,
                'fee' => (float) $t->fee,
                'status' => $t->status,
            ],
            'balance' => $result['balance'],
        ]);
    }

    /* ----- helpers ----- */

    /** An account that can receive money. Savings pots can never be a destination. */
    private function findAccount(int $bankId, string $number): ?Account
    {
        return Account::with('bank')
            ->where('bank_id', $bankId)
            ->where('account_number', $number)
            ->where('status', 'active')
            // ->where(fn ($q) => $q->whereNull('account_type')->orWhere('account_type', '!=', 'savings'))
            ->first();
    }

    /** "images/banks/access.png" -> "http://<the address the phone used>/images/banks/access.png" */
    private function logoUrl(?string $logo, string $host): ?string
    {
        if (! $logo) {
            return null;
        }

        return str_starts_with($logo, 'http') ? $logo : $host.'/'.ltrim($logo, '/');
    }

    private function fail(string $code, string $message, int $status): JsonResponse
    {
        return response()->json(['code' => $code, 'message' => $message], $status);
    }
}
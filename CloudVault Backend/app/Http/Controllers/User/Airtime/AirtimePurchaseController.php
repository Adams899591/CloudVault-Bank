<?php
namespace App\Http\Controllers\User\Airtime;

use App\Http\Controllers\Concerns\VerifiesTransactionPin;
use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Beneficiary;
use App\Models\DataPlan;
use App\Models\MobileNetwork;
use App\Models\Transaction;
use App\Models\TransactionEntrie;
use App\Models\UserNotification;
use App\Support\MainAccount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AirtimePurchaseController extends Controller
{
    use VerifiesTransactionPin;

    /** Fingerprint alone can approve up to this amount. Above it the PIN is needed. */
    public const BIOMETRIC_LIMIT = 20000;

    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'type' => ['required', 'in:airtime,data'],
            'network_id' => ['required', 'integer'],
            'phone' => ['required', 'regex:/^0\d{10}$/'],
            'amount' => ['required_if:type,airtime', 'nullable', 'integer',
                'min:'.AirtimeOptionsController::MIN, 'max:'.AirtimeOptionsController::MAX],
            'plan_id' => ['required_if:type,data', 'nullable', 'integer'],
            'save_beneficiary' => ['nullable', 'boolean'],
            'idempotency_key' => ['required', 'string', 'max:100'],
            'auth' => ['nullable', 'in:biometric'],
            'pin' => ['required_without:auth', 'nullable', 'digits:4'],
        ]);

        $network = MobileNetwork::active()->find($data['network_id']);
        if (! $network) {
            return $this->fail('invalid_network', 'That network is not available.', 422);
        }

        $isData = $data['type'] === 'data';
        $plan = null;

        if ($isData) {
            $plan = DataPlan::active()
                ->where('mobile_network_id', $network->id)
                ->find($data['plan_id']);

            if (! $plan) {
                return $this->fail('invalid_plan', 'That data plan is not available.', 422);
            }
            $amount = (float) $plan->price;
        } else {
            $amount = (float) $data['amount'];
        }

        // Approval: PIN, or fingerprint for smaller amounts
        if (($data['auth'] ?? null) === 'biometric') {
            if (! $user->biometric_approve_transactions) {
                return $this->fail('biometric_not_enabled', 'Fingerprint approval is not turned on.', 403);
            }
            if ($amount > self::BIOMETRIC_LIMIT) {
                return $this->fail('biometric_limit', 'For this amount please use your PIN.', 422);
            }
        } elseif ($problem = $this->pinProblem($request)) {
            return $problem;
        }

        // MainAccount::for() gives a plain object, so only its id is used here
        $accountId = MainAccount::for($user->id)->id;

        $result = DB::transaction(function () use ($user, $data, $network, $plan, $isData, $amount, $accountId) {
            // Lock the account row so two purchases cannot spend the same money
            $locked = Account::whereKey($accountId)->lockForUpdate()->firstOrFail();

            // Same key sent again: return the first result, never charge twice
            $existing = Transaction::where('idempotency_key', $data['idempotency_key'])->first();
            if ($existing) {
                if ($existing->sender_account_id != $locked->id) {
                    return ['error' => ['duplicate', 'This request was already used.', 409]];
                }

                return ['transaction' => $existing, 'balance' => $locked->availableBalance()];
            }

            if ($locked->status !== 'active') {
                return ['error' => ['account_inactive', 'Your account cannot make purchases right now.', 403]];
            }

            if ($locked->availableBalance() < $amount) {
                return ['error' => ['insufficient_funds', 'Insufficient balance.', 422]];
            }

            $label = $isData
                ? "{$network->name} {$plan->label()} data"
                : "{$network->name} airtime";

            $transaction = Transaction::create([
                'reference' => Transaction::newReference(),
                'idempotency_key' => $data['idempotency_key'],
                'type' => 'debit',
                'category' => $data['type'],
                'channel' => 'app',
                'sender_account_id' => $locked->id,
                'amount' => $amount,
                'fee' => 0,
                'description' => "{$label} to {$data['phone']}",
                'status' => 'completed',
                'mobile_network_id' => $network->id,
                'data_plan_id' => $plan?->id,
                'phone_number' => $data['phone'],
                'meta' => ['auth' => ($data['auth'] ?? null) === 'biometric' ? 'biometric' : 'pin'],
                'completed_at' => now(),
            ]);

            $locked->decrement('balance', $amount);
            $locked->refresh();

            TransactionEntrie::create([
                'transaction_id' => $transaction->id,
                'account_id' => $locked->id,
                'entry_type' => 'debit',
                'amount' => $amount,
                'balance_after' => $locked->balance,
            ]);

            if (! empty($data['save_beneficiary'])) {
                Beneficiary::firstOrCreate([
                    'user_id' => $user->id,
                    'type' => 'airtime',
                    'phone_number' => $data['phone'],
                ], [
                    'mobile_network_id' => $network->id,
                    'nickname' => $data['phone'],
                ]);
            }

            $naira = '₦'.number_format($amount);
            $spaced = preg_replace('/^(\d{4})(\d{3})(\d{4})$/', '$1 $2 $3', $data['phone']);

            UserNotification::create([
                'user_id' => $user->id,
                'type' => $data['type'],
                'transaction_id' => $transaction->id,
                'title' => $isData ? 'Data purchase successful' : 'Airtime purchase successful',
                'message' => $isData
                    ? "You bought {$network->name} {$plan->label()} data for {$spaced} ({$naira})."
                    : "You bought {$naira} {$network->name} airtime for {$spaced}.",
                'is_read' => false,
            ]);

            return ['transaction' => $transaction, 'balance' => $locked->availableBalance()];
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
                'phone' => $t->phone_number,
                'network' => $network->name,
                'plan' => $plan?->label(),
                'type' => $t->category,
            ],
            'balance' => $result['balance'],
            'beneficiaries' => $user->beneficiaries()
                ->where('type', 'airtime')->latest('id')->limit(20)->get()
                ->map->toPhoneApi()->values(),
        ]);
    }

    private function fail(string $code, string $message, int $status): JsonResponse
    {
        return response()->json(['code' => $code, 'message' => $message], $status);
    }
}
<?php

namespace App\Http\Controllers\User\Savings;

use App\Http\Controllers\Concerns\VerifiesTransactionPin;
use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\SavingsPlan;
use App\Models\User;
use App\Models\UserNotification;
use App\Support\MainAccount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class SavingsStoreController extends Controller
{
    use VerifiesTransactionPin;

    public const ICONS = [
        'piggy-bank-outline', 'gift-outline', 'airplane', 'home-outline',
        'school-outline', 'car-outline', 'cellphone', 'shield-check-outline',
    ];

    public function __invoke(Request $request): JsonResponse
    {
        $today = Carbon::now(SavingsPlan::RUN_TZ)->format('Y-m-d');

        $data = $request->validate([
            'title' => ['required', 'string', 'min:2', 'max:40'],
            'icon' => ['nullable', 'string', 'in:'.implode(',', self::ICONS)],
            'color' => ['nullable', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'amount' => ['required', 'numeric', 'min:'.SavingsPlan::MIN_DEPOSIT, 'max:'.SavingsPlan::MAX_DEPOSIT],
            'frequency' => ['required', 'in:daily,weekly,monthly'],
            'start_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:'.$today],
            'target_amount' => ['nullable', 'numeric', 'gt:0', 'max:1000000000'],
            'end_date' => ['nullable', 'date_format:Y-m-d', 'after:start_date'],
            'pin' => ['required', 'digits:4'],
        ]);

        if (! empty($data['target_amount']) && $data['target_amount'] < $data['amount']) {
            return $this->fail('invalid_goal', 'Your goal must be at least one deposit.', 422);
        }

        if ($problem = $this->pinProblem($request)) {
            return $problem;
        }

        $user = $request->user();
        $mainId = MainAccount::for($user->id)->id;

        $plan = DB::transaction(function () use ($user, $mainId, $data) {
            // lock the user so two taps cannot get past the limit of 5
            User::whereKey($user->id)->lockForUpdate()->first();

            if ($user->savingsPlans()->open()->count() >= SavingsPlan::MAX_ACTIVE) {
                return null;
            }

            $main = Account::findOrFail($mainId);

            $pot = Account::create([
                'user_id' => $user->id,
                'bank_id' => $main->bank_id,
                'account_number' => $this->newAccountNumber(),
                'account_name' => $data['title'],
                'account_type' => 'savings',
                'balance' => 0,
                'locked_balance' => 0,
                'currency' => $main->currency,
                'status' => 'active',
            ]);

            $plan = SavingsPlan::create([
                'user_id' => $user->id,
                'account_id' => $pot->id,
                'source_account_id' => $main->id,
                'title' => trim($data['title']),
                'icon' => $data['icon'] ?? 'piggy-bank-outline',
                'color' => $data['color'] ?? '#34e6a0',
                'amount' => $data['amount'],
                'frequency' => $data['frequency'],
                'start_date' => $data['start_date'],
                'next_run_at' => SavingsPlan::firstRun($data['start_date']),
                'target_amount' => $data['target_amount'] ?? null,
                'end_date' => $data['end_date'] ?? null,
                'status' => 'active', 
            ]);

            UserNotification::create([
                'user_id' => $user->id,
                'type' => 'savings',
                'title' => 'Savings plan created',
                'message' => "\"{$plan->title}\" is set. We will save ₦".number_format((float) $plan->amount, 2).' '.$plan->frequency.' from your main account.',
                'is_read' => false,
            ]);

            return $plan;
        });

        if (! $plan) {
            return $this->fail('plan_limit', 'You can have up to '.SavingsPlan::MAX_ACTIVE.' savings plans at a time.', 422);
        }

        $plan->load('account');

        return response()->json(['plan' => $plan->toApi()], 201);
    }

    private function newAccountNumber(): string
    {
        do {
            $number = '3'.random_int(100000000, 999999999);
        } while (Account::where('account_number', $number)->exists());

        return $number;
    }

    private function fail(string $code, string $message, int $status): JsonResponse
    {
        return response()->json(['code' => $code, 'message' => $message], $status);
    }
}
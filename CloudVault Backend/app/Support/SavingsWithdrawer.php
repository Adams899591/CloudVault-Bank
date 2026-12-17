<?php

namespace App\Support;

use App\Models\Account;
use App\Models\SavingsPlan;
use App\Models\Transaction;
use App\Models\TransactionEntrie;
use Illuminate\Support\Facades\DB;

class SavingsWithdrawer
{
    // Note:  is SavingsWithdrawer used by both Withdraw and Cancel.

    /**
     * Moves money from a plan's savings pot back to the user's main account.
     * A running plan charges 10% of the amount. A finished plan charges nothing.
     *
     * Returns ['ok' => true, 'transaction' => ..., 'fee' => ..., 'received' => ..., 'plan' => ...]
     * or ['error' => [code, message, status]].
     */
    public static function run(int $planId, int $userId, ?float $amount, string $key, bool $cancel = false): array
    {
        return DB::transaction(function () use ($planId, $userId, $amount, $key, $cancel) {
            $plan = SavingsPlan::where('user_id', $userId)->whereKey($planId)->lockForUpdate()->first();

            if (! $plan) {
                return ['error' => ['not_found', 'We could not find this plan.', 404]];
            }

            // the same key again: return the first result, never move money twice
            $existing = Transaction::where('idempotency_key', $key)->first();
            if ($existing) {
                if ((int) $existing->savings_plan_id !== (int) $plan->id) {
                    return ['error' => ['duplicate', 'This request was already used.', 409]];
                }

                return [
                    'ok' => true, 'transaction' => $existing, 'plan' => $plan,
                    'fee' => (float) $existing->fee,
                    'received' => round((float) $existing->amount - (float) $existing->fee, 2),
                ];
            }

            if ($plan->status === 'cancelled') {
                return ['error' => ['plan_cancelled', 'This plan was cancelled.', 422]];
            }

            $accounts = Account::whereIn('id', [$plan->source_account_id, $plan->account_id])
                ->orderBy('id')->lockForUpdate()->get()->keyBy('id');

            $main = $accounts[$plan->source_account_id] ?? null;
            $pot = $accounts[$plan->account_id] ?? null;

            if (! $main || ! $pot) {
                return ['error' => ['account_missing', 'Something is wrong with this plan. Please contact support.', 422]];
            }

            $balance = (float) $pot->balance;
            $amount = $cancel ? $balance : (float) $amount;

            if ($amount > 0 && $amount - $balance > 0.001) {
                return ['error' => ['insufficient_savings', 'You do not have that much saved in this plan.', 422]];
            }

            $early = $plan->isEarly();
            $fee = SavingsPlan::feeFor($amount, $early);
            $received = round($amount - $fee, 2);

            $tx = null;

            if ($amount > 0) {
                $tx = Transaction::create([
                    'reference' => Transaction::newReference(),
                    'idempotency_key' => $key,
                    'type' => 'transfer',
                    'category' => 'savings_withdrawal',
                    'channel' => 'app',
                    'sender_account_id' => $pot->id,
                    'receiver_account_id' => $main->id,
                    'recipient_name' => 'Main account',
                    'amount' => $amount,
                    'fee' => $fee,
                    'description' => ($cancel ? 'Cancelled plan: ' : 'Withdrawal from ').$plan->title,
                    'status' => 'completed',
                    'savings_plan_id' => $plan->id,
                    'meta' => ['fee_rate' => $early ? SavingsPlan::WITHDRAW_FEE : 0, 'received' => $received, 'cancel' => $cancel],
                    'completed_at' => now(),
                ]);

                $pot->decrement('balance', $amount);
                $main->increment('balance', $received);
                $pot->refresh();
                $main->refresh();

                TransactionEntrie::create([
                    'transaction_id' => $tx->id, 'account_id' => $pot->id,
                    'entry_type' => 'debit', 'amount' => $amount, 'balance_after' => $pot->balance,
                ]);
                TransactionEntrie::create([
                    'transaction_id' => $tx->id, 'account_id' => $main->id,
                    'entry_type' => 'credit', 'amount' => $received, 'balance_after' => $main->balance,
                ]);
            }

            if ($cancel) {
                $plan->update(['status' => 'cancelled', 'next_run_at' => null, 'paused_reason' => null]);
                $pot->update(['status' => 'closed']);
            }

            return ['ok' => true, 'transaction' => $tx, 'plan' => $plan->fresh(['account']), 'fee' => $fee, 'received' => $received];
        });
    }
}
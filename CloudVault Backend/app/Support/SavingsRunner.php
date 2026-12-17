<?php

namespace App\Support;

use App\Models\Account;
use App\Models\SavingsPlan;
use App\Models\Transaction;
use App\Models\TransactionEntrie;
use App\Models\UserNotification;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class SavingsRunner
{
    /**
     * Takes one due deposit for one plan. A plan is only ever handled once per due time,
     * because the transaction key is built from the plan and the due time.
     */
    public static function run(int $planId): void
    {
        DB::transaction(function () use ($planId) {
            $plan = SavingsPlan::whereKey($planId)->lockForUpdate()->first();

            if (! $plan || $plan->status !== 'active' || ! $plan->next_run_at || $plan->next_run_at->isFuture()) {
                return;
            }

            // lock both accounts, always in the same order, so two jobs can never block each other
            $accounts = Account::whereIn('id', [$plan->source_account_id, $plan->account_id])
                ->orderBy('id')->lockForUpdate()->get()->keyBy('id');

            $main = $accounts[$plan->source_account_id] ?? null;
            $pot = $accounts[$plan->account_id] ?? null;

            if (! $main || ! $pot) {
                return;
            }

            $dueAt = $plan->next_run_at->copy();
            $amount = (float) $plan->amount;
            $title = $plan->title;

            $ok = $main->status === 'active' && $main->availableBalance() >= $amount;

            if ($ok) {
                $key = 'sav-'.$plan->id.'-'.$dueAt->timestamp;

                if (Transaction::where('idempotency_key', $key)->exists()) {
                    // already done: just move the plan forward
                    $plan->update(['next_run_at' => $plan->nextSlotAfter(Carbon::now())]);

                    return;
                }

                $tx = Transaction::create([
                    'reference' => Transaction::newReference(),
                    'idempotency_key' => $key,
                    'type' => 'transfer',
                    'category' => 'savings_deposit',
                    'channel' => 'system',
                    'sender_account_id' => $main->id,
                    'receiver_account_id' => $pot->id,
                    'recipient_name' => $title,
                    'amount' => $amount,
                    'fee' => 0,
                    'description' => "Savings deposit to {$title}",
                    'status' => 'completed',
                    'savings_plan_id' => $plan->id,
                    'meta' => ['due_at' => $dueAt->toIso8601String()],
                    'completed_at' => now(),
                ]);

                $main->decrement('balance', $amount);
                $pot->increment('balance', $amount);
                $main->refresh();
                $pot->refresh();

                TransactionEntrie::create([
                    'transaction_id' => $tx->id, 'account_id' => $main->id,
                    'entry_type' => 'debit', 'amount' => $amount, 'balance_after' => $main->balance,
                ]);
                TransactionEntrie::create([
                    'transaction_id' => $tx->id, 'account_id' => $pot->id,
                    'entry_type' => 'credit', 'amount' => $amount, 'balance_after' => $pot->balance,
                ]);

                $plan->failed_attempts = 0;
                $plan->last_run_at = now();
                $plan->paused_reason = null;

                $next = $plan->nextSlotAfter(Carbon::now());
                $reached = $plan->target_amount > 0 && (float) $pot->balance >= (float) $plan->target_amount;

                if ($reached || $plan->isPastEnd($next)) {
                    $plan->status = 'completed';
                    $plan->next_run_at = null;
                    $plan->save();

                    self::notify($plan, 'Savings goal reached', $reached
                        ? "You reached your goal for \"{$title}\" with ".self::naira($pot->balance).'. You can withdraw it any time without a fee.'
                        : "Your plan \"{$title}\" has finished with ".self::naira($pot->balance).' saved. You can withdraw it any time without a fee.');

                    return;
                }

                $plan->next_run_at = $next;
                $plan->save();

                self::notify($plan, 'Savings deposit successful',
                    self::naira($amount)." was saved to \"{$title}\". Total saved: ".self::naira($pot->balance).'.');

                return;
            }

            // not enough money (or the account is not active): skip this deposit
            $plan->failed_attempts = (int) $plan->failed_attempts + 1;
            $plan->last_run_at = now();
            $next = $plan->nextSlotAfter(Carbon::now());

            if ($plan->failed_attempts >= SavingsPlan::MAX_MISSED) {
                $plan->status = 'paused';
                $plan->paused_reason = SavingsPlan::MAX_MISSED.' deposits in a row could not be taken';
                $plan->next_run_at = null;
                $plan->save();

                self::notify($plan, 'Savings plan paused',
                    "\"{$title}\" was paused after ".SavingsPlan::MAX_MISSED.' missed deposits. Add money to your account and resume it when you are ready.');

                return;
            }

            if ($plan->isPastEnd($next)) {
                $plan->status = 'completed';
                $plan->next_run_at = null;
                $plan->save();

                self::notify($plan, 'Savings plan finished', "Your plan \"{$title}\" has finished.");

                return;
            }

            $plan->next_run_at = $next;
            $plan->save();

            self::notify($plan, 'Savings deposit failed',
                'We could not save '.self::naira($amount)." to \"{$title}\" because your balance was too low. "
                .'We will try again on '.$next->copy()->setTimezone(SavingsPlan::RUN_TZ)->format('j M').'.');
        });
    }

    private static function notify(SavingsPlan $plan, string $title, string $message): void
    {
        // no transaction link on purpose: savings alerts do not open a receipt
        UserNotification::create([
            'user_id' => $plan->user_id,
            'type' => 'savings',
            'title' => $title,
            'message' => $message,
            'is_read' => false,
        ]);
    }

    private static function naira(float|string $n): string
    {
        return '₦'.number_format((float) $n, 2);
    }
}
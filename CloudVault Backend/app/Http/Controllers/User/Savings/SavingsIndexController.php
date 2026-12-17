<?php

namespace App\Http\Controllers\User\Savings;

use App\Http\Controllers\Controller;
use App\Models\SavingsPlan;
use App\Support\MainAccount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SavingsIndexController extends Controller
{
    /** The Savings page: total saved, the plans in use, and how many past plans there are. */
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();

        $plans = $user->savingsPlans()->current()->with('account')->withDeposited()->get();

        $rank = ['active' => 0, 'completed' => 1, 'paused' => 2];
        $plans = $plans->sort(function ($a, $b) use ($rank) {
            return [$rank[$a->status] ?? 9, $a->next_run_at?->timestamp ?? PHP_INT_MAX]
                <=> [$rank[$b->status] ?? 9, $b->next_run_at?->timestamp ?? PHP_INT_MAX];
        })->values();

        $total = round((float) $plans->sum(fn ($p) => (float) $p->account?->balance), 2);
        $openCount = $plans->whereIn('status', ['active', 'paused'])->count();

        $next = $plans->where('status', 'active')->whereNotNull('next_run_at')->sortBy('next_run_at')->first();

        $main = \App\Models\Account::find(MainAccount::for($user->id)->id);

        return response()->json([
            'total_saved' => $total,
            'open_count' => $openCount,
            'max_plans' => SavingsPlan::MAX_ACTIVE,
            'can_create' => $openCount < SavingsPlan::MAX_ACTIVE,
            'past_count' => $user->savingsPlans()->past()->count(),
            'balance' => $main?->availableBalance() ?? 0,
            'has_pin' => (bool) $user->pin,
            'fee_rate' => SavingsPlan::WITHDRAW_FEE,
            'next_deposit' => $next ? [
                'title' => $next->title,
                'amount' => (float) $next->amount,
                'at' => $next->next_run_at->toIso8601String(),
            ] : null,
            'plans' => $plans->map->toApi()->values(),
        ]);
    }
}
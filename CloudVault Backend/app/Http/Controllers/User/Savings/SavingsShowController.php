<?php

namespace App\Http\Controllers\User\Savings;

use App\Http\Controllers\Controller;
use App\Models\SavingsPlan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SavingsShowController extends Controller
{
    /** One plan with its recent deposits and withdrawals. */
    public function __invoke(Request $request, int $plan): JsonResponse
    {
        $plan = $request->user()->savingsPlans()->with('account')->withDeposited()->findOrFail($plan);

        $activity = $plan->transactions()->latest('id')->limit(30)->get()->map(fn ($t) => [
            'id' => $t->id,
            'reference' => $t->reference,
            'type' => $t->category === 'savings_deposit' ? 'deposit' : 'withdraw',
            'amount' => (float) $t->amount,
            'fee' => (float) $t->fee,
            'status' => $t->status,
            'created_at' => $t->created_at?->toIso8601String(),
        ])->values();

        return response()->json([
            'plan' => $plan->toApi(),
            'activity' => $activity,
            'fee_rate' => SavingsPlan::WITHDRAW_FEE,
        ]);
    }
}
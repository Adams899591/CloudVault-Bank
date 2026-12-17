<?php

namespace App\Http\Controllers\User\Savings;

use App\Http\Controllers\Concerns\VerifiesTransactionPin;
use App\Http\Controllers\Controller;
use App\Models\SavingsPlan;
use App\Support\SavingsWithdrawer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class SavingsStatusController extends Controller
{
    use VerifiesTransactionPin;

    public function pause(Request $request, int $plan): JsonResponse
    {
        $plan = $request->user()->savingsPlans()->findOrFail($plan);

        if ($plan->status !== 'active') {
            return $this->fail('not_active', 'Only a running plan can be paused.', 422);
        }

        $plan->update(['status' => 'paused', 'paused_reason' => 'You paused this plan', 'next_run_at' => null]);

        return response()->json(['plan' => $plan->fresh(['account'])->toApi()]);
    }

    public function resume(Request $request, int $plan): JsonResponse
    {
        $plan = $request->user()->savingsPlans()->findOrFail($plan);

        if ($plan->status !== 'paused') {
            return $this->fail('not_paused', 'This plan is not paused.', 422);
        }

        if ($plan->isPastEnd(Carbon::now())) {
            $plan->update(['status' => 'completed', 'paused_reason' => null, 'next_run_at' => null]);

            return response()->json(['plan' => $plan->fresh(['account'])->toApi()]);
        }

        $plan->update([
            'status' => 'active',
            'failed_attempts' => 0,
            'paused_reason' => null,
            'next_run_at' => $plan->nextSlotAfter(Carbon::now()),
        ]);

        return response()->json(['plan' => $plan->fresh(['account'])->toApi()]);
    }

    /** Closes the plan and sends everything saved back to the main account (10% fee on a running plan). */
    public function cancel(Request $request, int $plan): JsonResponse
    {
        $data = $request->validate([
            'idempotency_key' => ['required', 'string', 'max:100'],
            'pin' => ['required', 'digits:4'],
        ]);

        $found = $request->user()->savingsPlans()->findOrFail($plan);

        if (! in_array($found->status, ['active', 'paused'], true)) {
            return $this->fail('not_open', 'This plan is already finished.', 422);
        }

        if ($problem = $this->pinProblem($request)) {
            return $problem;
        }

        $result = SavingsWithdrawer::run($plan, $request->user()->id, null, $data['idempotency_key'], true);

        if (isset($result['error'])) {
            [$code, $message, $status] = $result['error'];

            return $this->fail($code, $message, $status);
        }

        return response()->json([
            'fee' => $result['fee'],
            'received' => $result['received'],
            'plan' => $result['plan']->load('account')->toApi(),
        ]);
    }

    private function fail(string $code, string $message, int $status): JsonResponse
    {
        return response()->json(['code' => $code, 'message' => $message], $status);
    }
}
<?php

namespace App\Http\Controllers\User\Savings;

use App\Http\Controllers\Concerns\VerifiesTransactionPin;
use App\Http\Controllers\Controller;
use App\Models\SavingsPlan;
use App\Support\SavingsWithdrawer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SavingsWithdrawController extends Controller
{
    use VerifiesTransactionPin;

    /** Takes money out of a plan and sends it to the main account. */
    public function __invoke(Request $request, int $plan): JsonResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:100'],
            'idempotency_key' => ['required', 'string', 'max:100'],
            'pin' => ['required', 'digits:4'],
        ]);

        $request->user()->savingsPlans()->findOrFail($plan);

        if ($problem = $this->pinProblem($request)) {
            return $problem;
        }

        $result = SavingsWithdrawer::run($plan, $request->user()->id, (float) $data['amount'], $data['idempotency_key']);

        if (isset($result['error'])) {
            [$code, $message, $status] = $result['error'];

            return response()->json(['code' => $code, 'message' => $message], $status);
        }

        $plan = $result['plan']->load('account');

        return response()->json([
            'fee' => $result['fee'],
            'received' => $result['received'],
            'fee_rate' => SavingsPlan::WITHDRAW_FEE,
            'plan' => $plan->toApi(),
        ]);
    }
}
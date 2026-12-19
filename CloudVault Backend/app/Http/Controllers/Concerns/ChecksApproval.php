<?php

// namespace App\Http\Controllers\Concerns;

// use App\Http\Controllers\Controller;
// use Illuminate\Http\Request;

// class ChecksApproval extends Controller
// {
//     //
// }


namespace App\Http\Controllers\Concerns;

use App\Http\Controllers\User\Airtime\AirtimePurchaseController;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Approval for money moves: the PIN, or the fingerprint for smaller amounts.
 * Same rules as airtime. Returns an error response, or null when everything is fine.
 */
trait ChecksApproval
{
    use VerifiesTransactionPin;

    protected function approvalProblem(Request $request, float $amount): ?JsonResponse
    {
        if ($request->input('auth') === 'biometric') {
            if (! $request->user()->biometric_approve_transactions) {
                return response()->json(['code' => 'biometric_not_enabled', 'message' => 'Fingerprint approval is not turned on.'], 403);
            }

            if ($amount > AirtimePurchaseController::BIOMETRIC_LIMIT) {
                return response()->json(['code' => 'biometric_limit', 'message' => 'For this amount please use your PIN.'], 422);
            }

            return null;
        }

        return $this->pinProblem($request);
    }
}
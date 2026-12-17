<?php

namespace App\Http\Controllers\User\Savings;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SavingsHistoryController extends Controller
{
    /** Past plans: cancelled, or finished and fully withdrawn. */
    public function __invoke(Request $request): JsonResponse
    {
        $plans = $request->user()->savingsPlans()->past()
            ->with('account')->withDeposited()
            ->latest('updated_at')->limit(100)->get();

        return response()->json(['plans' => $plans->map->toApi()->values()]);
    }
}
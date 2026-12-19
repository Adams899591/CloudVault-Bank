<?php

namespace App\Http\Controllers\User\Transfer;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BeneficiaryController extends Controller
{
    /** The user's saved bank accounts, newest first. */
    public function index(Request $request): JsonResponse
    {
        $host = $request->getSchemeAndHttpHost();

        $list = $request->user()->beneficiaries()
            ->where('type', 'bank')
            ->whereNotNull('bank_id')
            ->with('bank')
            ->latest('id')
            ->get()
            ->map(fn ($b) => $b->toBankApi($host))
            ->values();

        return response()->json(['beneficiaries' => $list]);
    }

    /** Removes one saved account (only the user's own). */
    public function destroy(Request $request, int $beneficiary): JsonResponse
    {
        $request->user()->beneficiaries()
            ->where('type', 'bank')
            ->findOrFail($beneficiary)
            ->delete();

        return response()->json(['ok' => true]);
    }
}

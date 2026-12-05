<?php

// namespace App\Http\Controllers\Auth;

// use App\Http\Controllers\Controller;
// use Illuminate\Http\Request;

// class FingerprintLoginController extends Controller
// {
//     //
// }

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Support\AuthPayload;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FingerprintLoginController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $user = $request->user(); // found from the biometric token

        if (! $user->fingerprint_login) {
            return response()->json(['message' => 'Fingerprint login is turned off. Log in with your password.'], 403);
        }

        if ($user->status !== 'active') {
            return response()->json(['message' => 'This account is not active. Please contact support.'], 403);
        }

        return response()->json(AuthPayload::make($user));
    }
}
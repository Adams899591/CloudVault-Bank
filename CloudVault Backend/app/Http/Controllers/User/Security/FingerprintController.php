<?php

namespace App\Http\Controllers\User\Security;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FingerprintController extends Controller
{
    /**
     * Turn fingerprint login on and give the phone a biometric token.
     * Also used for "Scan Fingerprint Again" and for restoring on a new phone.
     */
    public function enable(Request $request): JsonResponse
    {
        $user = $request->user();

        $user->fingerprint_login = true;
        $user->save();

        // one biometric token per user: remove the old one, issue a new one
        $user->tokens()->where('name', 'biometric')->delete();
        $token = $user->createToken('biometric', ['biometric-login'])->plainTextToken;

        return response()->json([
            'message'         => 'Fingerprint has been set successfully.',
            'biometric_token' => $token,
            'settings'        => $user->biometricSettings(),
        ]);
    }

    public function disable(Request $request): JsonResponse
    {
        $user = $request->user();

        $user->fingerprint_login = false;

        // no biometric method left: transaction approval and the token go too
        if (! $user->face_id_login) {
            $user->biometric_approve_transactions = false;
            $user->tokens()->where('name', 'biometric')->delete();
        }

        $user->save();

        return response()->json([
            'message'  => 'Fingerprint login has been turned off.',
            'settings' => $user->biometricSettings(),
        ]);
    }
}
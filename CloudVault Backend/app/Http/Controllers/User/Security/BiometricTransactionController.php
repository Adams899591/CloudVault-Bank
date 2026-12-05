<?php

namespace App\Http\Controllers\User\Security;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BiometricTransactionController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $request->validate([
            'enabled' => ['required', 'boolean'],
        ]);

        $user    = $request->user();
        $enabled = $request->boolean('enabled');

        if ($enabled && ! $user->fingerprint_login && ! $user->face_id_login) {
            return response()->json([
                'message' => 'Turn on fingerprint or face login first.',
            ], 422);
        }

        $user->biometric_approve_transactions = $enabled;
        $user->save();

        return response()->json([
            'message'  => $enabled
                ? 'Biometric approval for transactions is on.'
                : 'Biometric approval for transactions is off.',
            'settings' => $user->biometricSettings(),
        ]);
    }
}
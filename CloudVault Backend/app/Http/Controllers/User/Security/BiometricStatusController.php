<?php

namespace App\Http\Controllers\User\Security;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BiometricStatusController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        return response()->json([
            'settings' => $request->user()->biometricSettings(),
        ]);
    }
}
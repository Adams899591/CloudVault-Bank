<?php

// namespace App\Http\Controllers\Concerns;

// use App\Http\Controllers\Controller;
// use Illuminate\Http\Request;

// class VerifiesTransactionPin extends Controller
// {
//     //
// }


namespace App\Http\Controllers\Concerns;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;

trait VerifiesTransactionPin
{
    /**
     * Returns null when the PIN is correct, otherwise a ready JSON error.
     * 5 wrong tries lock the PIN for 10 minutes.
     */
    protected function pinProblem(Request $request): ?JsonResponse
    {
        $user = $request->user();

        if (! $user->pin) {
            return response()->json([
                'code' => 'pin_not_set',
                'message' => 'Set your transaction PIN first.',
            ], 403);
        }

        $key = 'card-pin:'.$user->id;

        if (RateLimiter::tooManyAttempts($key, 5)) {
            $minutes = (int) ceil(RateLimiter::availableIn($key) / 60);

            return response()->json([
                'code' => 'pin_locked',
                'message' => "Too many wrong attempts. Try again in {$minutes} minute(s).",
            ], 429);
        }

        if (! Hash::check((string) $request->input('pin'), $user->pin)) {
            RateLimiter::hit($key, 600);
            $left = max(0, 5 - RateLimiter::attempts($key));

            return response()->json([
                'code' => 'pin_wrong',
                'message' => $left > 0 ? "Wrong PIN. {$left} attempt(s) left." : 'Wrong PIN.',
            ], 422);
        }

        RateLimiter::clear($key);

        return null;
    }
}
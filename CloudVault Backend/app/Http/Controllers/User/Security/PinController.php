<?php

namespace App\Http\Controllers\User\Security;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class PinController extends Controller
{
    /**
     * Set the transaction PIN for the first time.
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate(
            [
                'pin' => ['required', 'digits:4', 'confirmed'],
            ],
            [
                'pin.digits'    => 'Your PIN must be exactly 4 digits.',
                'pin.confirmed' => 'PINs do not match. Try again.',
                'pin.required'  => 'Enter a 4-digit PIN.',
            ]
        );

        $user = $request->user();

        if ($user->hasPin()) {
            return response()->json([
                'message' => 'You already have a transaction PIN.',
            ], 409);
        }

        $pin = (string) $request->input('pin');

        if ($this->isTooEasy($pin)) {
            return response()->json([
                'message' => 'That PIN is too easy to guess. Choose a different one.',
            ], 422);
        }

        $user->pin = Hash::make($pin);
        $user->save();

        return response()->json([
            'message' => 'Transaction PIN set successfully.',
            'has_pin' => true,
        ]);
    }



    /**
     * Reset the transaction PIN. No old PIN is asked for.
     */
    public function reset(Request $request): JsonResponse
    {
        $request->validate(
            [
                'pin' => ['required', 'digits:4', 'confirmed'],
            ],
            [
                'pin.digits'    => 'Your PIN must be exactly 4 digits.',
                'pin.confirmed' => 'PINs do not match. Try again.',
                'pin.required'  => 'Enter a 4-digit PIN.',
            ]
        );

        $pin = (string) $request->input('pin');

        if ($this->isTooEasy($pin)) {
            return response()->json([
                'message' => 'That PIN is too easy to guess. Choose a different one.',
            ], 422);
        }

        $user = $request->user();
        $user->pin = Hash::make($pin);
        $user->save();

        return response()->json([
            'message' => 'Transaction PIN reset successfully.',
            'has_pin' => true,
        ]);
    }



    /**
     * Same digit four times (1111) or a straight run (1234, 4321).
     */
    private function isTooEasy(string $pin): bool
    {
        if (preg_match('/^(\d)\1{3}$/', $pin)) {
            return true;
        }

        return in_array($pin, [
            '0123', '1234', '2345', '3456', '4567', '5678', '6789',
            '3210', '4321', '5432', '6543', '7654', '8765', '9876',
        ], true);
    }
}
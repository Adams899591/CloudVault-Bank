<?php

namespace App\Http\Controllers\User\Security;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class PasswordController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $request->validate(
            [
                'current_password' => ['required', 'string'],
                'password'         => [
                    'required',
                    'string',
                    'confirmed',
                    'different:current_password',
                    Password::min(8)->letters()->mixedCase()->numbers(),
                ],
            ],
            [
                'current_password.required' => 'Enter your current password.',
                'password.required'         => 'Enter a new password.',
                'password.confirmed'        => 'Passwords do not match.',
                'password.different'        => 'New password must be different from the current one.',
                'password.min'              => 'Your new password must be at least 8 characters.',
                'password.mixed'            => 'Your new password needs an uppercase and a lowercase letter.',
                'password.letters'          => 'Your new password needs at least one letter.',
                'password.numbers'          => 'Your new password needs at least one number.',
            ]
        );

        $user = $request->user();

        if (! Hash::check($request->input('current_password'), $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => 'Your current password is incorrect.',
            ]);
        }

        $user->password = Hash::make($request->input('password'));
        $user->save();

        // log out every other device: keep only the token used for this request
        // (the phone's biometric token is left alone so fingerprint/face login keeps working)
        $currentId = $user->currentAccessToken()->id;

        $user->tokens()
            ->where('name', 'access')
            ->where('id', '!=', $currentId)
            ->delete();

        return response()->json([
            'message' => 'Password changed successfully.',
        ]);
    }
}
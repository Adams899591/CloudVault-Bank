<?php

namespace App\Support;

use App\Models\User;

class AuthPayload
{
    public static function make(User $user): array
    {
        return [
            // the normal token for the whole app
            'token' => $user->createToken('access', ['access'])->plainTextToken,
            'user'  => [
                'id'                => $user->id,
                'full_name'         => $user->full_name,
                'username'          => $user->username,
                'email'             => $user->email,
                'phone'             => $user->phone,
                'tier'              => $user->tier,
                'profile_image'     => $user->profile_image,
                'fingerprint_login' => (bool) $user->fingerprint_login,
                'face_id_login'     => (bool) $user->face_id_login,
            ],
        ];
    }
}
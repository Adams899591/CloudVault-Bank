<?php

// namespace App\Support;

// use App\Models\User;

// class AuthPayload
// {
//     public static function make(User $user, bool $withBiometric = false): array
//     {
//         $payload = [
//             // the normal token for the whole app
//             'token' => $user->createToken('access', ['access'])->plainTextToken,
//             'user'  => [
//                 'id'                => $user->id,
//                 'full_name'         => $user->full_name,
//                 'username'          => $user->username,
//                 'email'             => $user->email,
//                 'phone'             => $user->phone,
//                 'tier'              => $user->tier,
//                 'profile_image'     => $user->profile_image ? asset($user->profile_image) : null,
//                 'fingerprint_login' => (bool) $user->fingerprint_login,
//                 'face_id_login'     => (bool) $user->face_id_login,
//             ],
//         ];

//         // the special token that can only be used for fingerprint / face login
//         if ($withBiometric && ($user->fingerprint_login || $user->face_id_login)) {
//             $user->tokens()->where('name', 'biometric')->delete();
//             $payload['biometric_token'] = $user->createToken('biometric', ['biometric-login'])->plainTextToken;
//         }

//         return $payload;
//     }
// }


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
                // 'profile_image'     => $user->profile_image ? asset($user->profile_image) : null,
                // 'profile_image'     => $user->profile_image_url,
                'profile_image'     => $user->profile_image,
                'fingerprint_login' => (bool) $user->fingerprint_login,
                'face_id_login'     => (bool) $user->face_id_login,
            ],
        ];
    }
}
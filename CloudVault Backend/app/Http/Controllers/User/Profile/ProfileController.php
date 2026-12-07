<?php

namespace App\Http\Controllers\User\Profile;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();
 
        return response()->json([
            'profile' => [
                'id'                => $user->id,
                'full_name'         => $user->full_name,
                'username'          => $user->username,
                'email'             => $user->email,
                'phone'             => $user->phone,
                'gender'            => $user->gender,
                'tier'              => $user->tier,
                'date_of_birth'     => $user->date_of_birth
                    ? Carbon::parse($user->date_of_birth)->format('d M Y')
                    : null,
                'member_since'      => $user->created_at?->format('M Y'),
                'profile_image_url' => $user->profile_image_url,
            ],
        ]);
    }
}

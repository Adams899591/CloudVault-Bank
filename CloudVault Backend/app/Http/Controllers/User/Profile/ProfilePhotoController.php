<?php

namespace App\Http\Controllers\User\Profile;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProfilePhotoController extends Controller
{
    /**
     * Save a new profile photo (replaces the old one).
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate(
            [
                'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            ],
            [
                'photo.required' => 'Choose a photo first.',
                'photo.image'    => 'The file must be a picture.',
                'photo.mimes'    => 'Use a JPG, PNG or WEBP picture.',
                'photo.max'      => 'The picture is too large. Choose one under 5 MB.',
                'photo.uploaded' => 'The picture could not be uploaded. Try a smaller one.',
            ]
        );

        $user = $request->user();
        $old  = $user->profile_image;

        // stored in storage/app/public/profile-photos, served from /storage/profile-photos/...
        $path = $request->file('photo')->store('profile-photos', 'public');

        $user->profile_image = $path;
        $user->save();

        $this->deleteFile($old);

        return response()->json([
            'message'           => 'Profile photo updated.',
            'profile_image_url' => $user->profile_image_url,
        ]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $user = $request->user();
        $old  = $user->profile_image;

        $user->profile_image = null;
        $user->save();

        $this->deleteFile($old);

        return response()->json([
            'message'           => 'Profile photo removed.',
            'profile_image_url' => null,
        ]); 
    }

    /**
     * Remove the old file from disk (ignore links such as seeded http addresses).
     */
    private function deleteFile(?string $path): void
    {
        if ($path && ! str_starts_with($path, 'http')) {
            Storage::disk('public')->delete($path);
        }
    }
}
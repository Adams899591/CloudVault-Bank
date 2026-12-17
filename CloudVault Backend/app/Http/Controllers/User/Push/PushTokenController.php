<?php

// namespace App\Http\Controllers\User\Push;

// use App\Http\Controllers\Controller;
// use Illuminate\Http\Request;

// class PushTokenController extends Controller
// {
//     //
// }


namespace App\Http\Controllers\User\Push;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
 
class PushTokenController extends Controller
{
    /** Saves this phone's push token on the logged-in user. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['token' => ['required', 'string', 'max:255']]);

        // one phone belongs to one user: take the token away from anyone who used this phone before
        User::where('push_token', $data['token'])
            ->where('id', '!=', $request->user()->id)
            ->update(['push_token' => null]);

        $request->user()->update(['push_token' => $data['token']]);

        return response()->json(['ok' => true]);
    }

    /** Called on logout. */
    public function destroy(Request $request): JsonResponse
    {
        $request->user()->update(['push_token' => null]);

        return response()->json(['ok' => true]);
    }
}
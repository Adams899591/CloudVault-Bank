<?php

// namespace App\Http\Controllers\User\Card;

// use App\Http\Controllers\Controller;
// use Illuminate\Http\Request;

// class CardSettingsController extends Controller
// {
//     //
// }



namespace App\Http\Controllers\User\Card;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CardSettingsController extends Controller
{
    public function __invoke(Request $request, int $card): JsonResponse
    {
        $data = $request->validate([
            'online_enabled' => ['required', 'boolean'],
            'international_enabled' => ['required', 'boolean'],
        ]);

        $card = $request->user()->cards()->with('user')->live()->findOrFail($card);

        if (! $card->isManageable()) {
            return response()->json(['message' => 'This card cannot be changed.'], 422);
        }

        $card->update($data);

        return response()->json(['card' => $card->toApi()]);
    }
}
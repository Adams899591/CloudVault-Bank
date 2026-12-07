<?php

// namespace App\Http\Controllers\User\Card;

// use App\Http\Controllers\Controller;
// use Illuminate\Http\Request;

// class CardFreezeController extends Controller
// {
//     //
// }


namespace App\Http\Controllers\User\Card;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CardFreezeController extends Controller
{
    public function __invoke(Request $request, int $card): JsonResponse
    {
        $data = $request->validate(['frozen' => ['required', 'boolean']]);

        $card = $request->user()->cards()->with('user')->live()->findOrFail($card);

        if (! $card->isManageable()) {
            return response()->json([
                'message' => 'This card cannot be frozen or unfrozen.',
            ], 422);
        }

        $card->update(['status' => $data['frozen'] ? 'frozen' : 'active']);

        return response()->json(['card' => $card->toApi()]);
    }
}
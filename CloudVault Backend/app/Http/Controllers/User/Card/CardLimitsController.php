<?php

// namespace App\Http\Controllers\User\Card;

// use App\Http\Controllers\Controller;
// use Illuminate\Http\Request;

// class CardLimitsController extends Controller
// {
//     //
// }



namespace App\Http\Controllers\User\Card;

use App\Http\Controllers\Controller;
use App\Models\Card;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CardLimitsController extends Controller
{
    public function __invoke(Request $request, int $card): JsonResponse
    {
        $data = $request->validate([
            'daily_limit' => ['required', 'numeric', Rule::in(Card::DAILY_OPTIONS)],
            'monthly_limit' => ['required', 'numeric', Rule::in(Card::MONTHLY_OPTIONS)],
        ]);

        $card = $request->user()->cards()->with('user')->live()->findOrFail($card);

        if (! $card->isManageable()) {
            return response()->json(['message' => 'This card cannot be changed.'], 422);
        }

        if ($data['daily_limit'] > $data['monthly_limit']) {
            return response()->json([
                'message' => 'Daily limit cannot be higher than the monthly limit.',
            ], 422);
        }

        $card->update([
            'daily_limit' => $data['daily_limit'],
            'monthly_limit' => $data['monthly_limit'],
        ]);

        return response()->json(['card' => $card->toApi()]);
    }
}
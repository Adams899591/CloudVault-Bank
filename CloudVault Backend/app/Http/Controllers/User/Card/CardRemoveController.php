<?php

namespace App\Http\Controllers\User\Card;

use App\Http\Controllers\Concerns\VerifiesTransactionPin;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CardRemoveController extends Controller
{
    use VerifiesTransactionPin;

    /**
     * The card is closed, not deleted, so old transactions still point to it.
     * Closed cards no longer count toward the 3 card limit.
     */
    public function __invoke(Request $request, int $card): JsonResponse
    {
        $request->validate(['pin' => ['required', 'digits:4']]);

        // 404 when the card belongs to someone else or is already removed
        $card = $request->user()->cards()->live()->findOrFail($card);

        if ($problem = $this->pinProblem($request)) {
            return $problem;
        }

        $card->update(['status' => 'closed']);

        return response()->json(['message' => 'Card removed.']);
    }
}

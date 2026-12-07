<?php

// namespace App\Http\Controllers\User\Card;

// use App\Http\Controllers\Controller;
// use Illuminate\Http\Request;

// class CardDetailsController extends Controller
// {
//     //
// }



namespace App\Http\Controllers\User\Card;

use App\Http\Controllers\Concerns\VerifiesTransactionPin;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CardDetailsController extends Controller
{
    use VerifiesTransactionPin;

    public function __invoke(Request $request, int $card): JsonResponse
    {
        $request->validate(['pin' => ['required', 'digits:4']]);

        // 404 when the card belongs to someone else
        $card = $request->user()->cards()->with('user')->live()->findOrFail($card);

        if ($problem = $this->pinProblem($request)) {
            return $problem;
        }

        return response()->json([
            'details' => [
                'card_number' => trim(chunk_split((string) $card->card_number, 4, ' ')),
                'expiry' => $card->expiry(),
                'cvv' => $card->cvv,
                'holder' => $card->holderName(),
                'brand' => $card->brand ?: 'verve',
                'type' => $card->card_type ?: 'virtual',
            ],
        ])->header('Cache-Control', 'no-store');
    }
}
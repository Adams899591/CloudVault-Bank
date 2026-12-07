<?php

// namespace App\Http\Controllers\User\Card;

// use App\Http\Controllers\Controller;
// use Illuminate\Http\Request;

// class CardController extends Controller
// {
//     //
// }

namespace App\Http\Controllers\User\Card;

use App\Http\Controllers\Concerns\VerifiesTransactionPin;
use App\Http\Controllers\Controller;
use App\Models\Card;
use App\Models\User;
use App\Support\MainAccount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CardController extends Controller
{
    use VerifiesTransactionPin;

    public function index(Request $request): JsonResponse
    {
        $cards = $request->user()
            ->cards()
            ->with('user')
            ->live()
            ->orderBy('id')
            ->get()
            ->map->toApi()
            ->values();

        return response()->json([
            'cards' => $cards,
            'max' => Card::MAX_PER_USER,
            'limit_options' => [
                'daily' => Card::DAILY_OPTIONS,
                'monthly' => Card::MONTHLY_OPTIONS,
            ],
        ]);
    }

    /** Called when the Add Card screen opens. */
    public function eligibility(Request $request): JsonResponse
    {
        $user = $request->user();
        $count = $user->cards()->live()->count();
        $canAdd = $count < Card::MAX_PER_USER;

        return response()->json([
            'can_add' => $canAdd,
            'count' => $count,
            'max' => Card::MAX_PER_USER,
            'message' => $canAdd ? null : $this->limitMessage(),
            'has_pin' => (bool) $user->pin,
            'holder' => mb_strtoupper($user->full_name ?? $user->name ?? ''),
            'expiry' => now()->addYears(4)->format('m/y'),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'brand' => ['required', Rule::in(Card::BRANDS)],
            'pin' => ['required', 'digits:4'],
        ]);

        if ($problem = $this->pinProblem($request)) {
            return $problem;
        }

        $user = $request->user();

        $result = DB::transaction(function () use ($user, $data) {
            // lock the user row so two taps cannot create a 4th card
            User::whereKey($user->id)->lockForUpdate()->first();

            if ($user->cards()->live()->count() >= Card::MAX_PER_USER) {
                return null;
            }

            $expires = now()->addYears(4);
            $number = Card::generateNumber($data['brand']);
            $month = $expires->format('m');
            $year = $expires->format('Y');

            // return $user->cards()->create([
            //     'account_id' => MainAccount::for($user->id)->id,
            //     // 'card_holder' => mb_strtoupper($user->full_name ?? $user->name ?? ''),
            //     'cardholder_name' => mb_strtoupper($user->full_name ?? $user->name ?? ''),
            //     'brand' => $data['brand'],
            //     // 'card_type' => 'virtual',
            //     "is_virtual" => 'virtual',
            //     'card_number' => $number,
            //     'expiry_month' => $month,
            //     'expiry_year' => $year,
            //     'cvv' => Card::deriveCvv($number, $month, $year),
            //     'status' => 'active',
            //     'daily_limit' => 100000,
            //     'monthly_limit' => 1000000,
            //     'online_enabled' => true,
            //     'international_enabled' => false,
            // ]);

            return $user->cards()->create([
                'account_id' => MainAccount::for($user->id)->id,
                'cardholder_name' => mb_strtoupper($user->full_name ?? $user->name ?? ''),
                'brand' => $data['brand'],
                'is_virtual' => true,
                'card_number' => $number,
                'last_four' => substr($number, -4),
                'expiry_month' => (int) $month,
                'expiry_year' => (int) $year,
                'cvv' => Card::deriveCvv($number, $month, $year),
                'status' => 'active',
                'daily_limit' => 100000,
                'monthly_limit' => 1000000,
                'online_enabled' => true,
                'international_enabled' => false,
            ]);
        });

        if (! $result) {
            return response()->json([
                'code' => 'card_limit',
                'message' => $this->limitMessage(),
            ], 422);
        }

        return response()->json(['card' => $result->load('user')->toApi()], 201);
    }

    private function limitMessage(): string
    {
        return "You already have 3 cards. You can't add more than 3 cards.";
    }
}
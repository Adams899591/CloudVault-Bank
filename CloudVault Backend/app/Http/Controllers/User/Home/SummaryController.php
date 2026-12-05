<?php

// namespace App\Http\Controllers\User\Home;

// use App\Http\Controllers\Controller;
// use Illuminate\Http\Request;

// class SummaryController extends Controller
// {
//     //
// }


namespace App\Http\Controllers\User\Home;

use App\Http\Controllers\Controller;
use App\Support\MainAccount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SummaryController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();
        $account = MainAccount::for($user->id);

        $unread = DB::table('user_notifications')
            ->where('user_id', $user->id)
            ->where('is_read', false)
            ->count();

        return response()->json([
            'user' => [
                'id'                => $user->id,
                'full_name'         => $user->full_name,
                'profile_image_url' => $user->profile_image_url, // null when there is no photo
            ],
            'account' => $account ? [
                'id'             => $account->id,
                'account_number' => $account->account_number,
                'account_name'   => $account->account_name,
                'balance'        => (float) $account->balance,
                'locked_balance' => (float) $account->locked_balance,
                'currency'       => $account->currency,
            ] : null,
            'unread_notifications' => $unread,
        ]);
    }
}
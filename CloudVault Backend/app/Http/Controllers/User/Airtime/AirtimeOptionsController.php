<?php
namespace App\Http\Controllers\User\Airtime;

use App\Http\Controllers\Controller;
use App\Models\DataPlan;
use App\Models\MobileNetwork;
use App\Support\MainAccount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Models\Account;

class AirtimeOptionsController extends Controller
{
    public const MIN = 50;
    public const MAX = 50000;

    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();
        $account = Account::with('bank')->findOrFail(MainAccount::for($user->id)->id);

        $networks = MobileNetwork::active()->orderBy('id')->get();

        $plans = DataPlan::active()
            ->whereIn('mobile_network_id', $networks->pluck('id'))
            ->orderBy('price')
            ->get();

        $beneficiaries = $user->beneficiaries()
            ->where('type', 'airtime')
            ->latest('id')
            ->limit(20)
            ->get();

        return response()->json([
            'balance' => $account->availableBalance(),
            'account' => [
                'number' => $account->account_number,
                'bank' => $account->bank?->name ?? 'CloudVault Bank',
            ],
            'networks' => $networks->map->toApi()->values(),
            'plans' => $plans->map->toApi()->values(),
            'limits' => ['min' => self::MIN, 'max' => self::MAX],
            'has_pin' => (bool) $user->pin,
            'biometric_ready' => (bool) $user->biometric_approve_transactions,
            'beneficiaries' => $beneficiaries->map->toPhoneApi()->values(),
        ]);
    }
}
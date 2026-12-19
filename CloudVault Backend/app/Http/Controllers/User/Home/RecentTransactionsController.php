<?php
namespace App\Http\Controllers\User\Home;

use App\Http\Controllers\Controller;
use App\Support\MainAccount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RecentTransactionsController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $account = MainAccount::for($request->user()->id);

        if (! $account) {
            return response()->json(['transactions' => []]);
        }

        $limit = min(max((int) $request->query('limit', 5), 1), 20);

        $rows = DB::table('transactions')
            ->where(function ($q) use ($account) {
                $q->where('sender_account_id', $account->id)
                  ->orWhere('receiver_account_id', $account->id);
            })
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit($limit)
            ->get(['id', 'reference', 'type', 'category', 'description', 'status',
                   'amount', 'sender_account_id', 'receiver_account_id', 'created_at']);

        $transactions = $rows->map(function ($t) use ($account) {
            // money came into the account = credit, otherwise debit
            $direction = (int) $t->receiver_account_id === (int) $account->id ? 'credit' : 'debit';

            return [
                'id'          => $t->id,
                'reference'   => $t->reference,
                'title'       => $this->title($t, $direction),
                'type'        => $t->type,
                'category'    => $t->category,
                'direction'   => $direction,
                'amount'      => (float) $t->amount,
                'status'      => $t->status,
                'description' => $t->description,
                'created_at'  => \Illuminate\Support\Carbon::parse($t->created_at)->toIso8601String(),
            ];
        })->values();

        return response()->json(['transactions' => $transactions]);
    }

    private function title(object $t, string $direction): string
    {
        $in = $direction === 'credit';

        return match (true) {
            $t->category === 'transfer'           => $in ? 'Transfer Received' : 'Transfer Sent',
            $t->category === 'qr_transfer'        => $in ? 'QR Transfer Received' : 'QR Transfer Sent',
            $t->category === 'savings_deposit'    => 'Savings Deposit',
            $t->category === 'savings_withdrawal' => 'Savings Withdrawal',
            $t->category === 'airtime'            => 'Airtime Purchase',
            $t->category === 'data'               => 'Data Purchase',
            $t->type === 'deposit'                => $t->category === 'salary' ? 'Salary' : 'Deposit',
            $t->type === 'withdrawal'             => 'Withdrawal',
            $t->type === 'bill'                   => 'Utility Bill',
            $t->type === 'card_purchase'          => $t->category === 'shopping' ? 'Shopping' : 'Card Purchase',
            default                               => ucfirst(str_replace('_', ' ', (string) $t->type)),
        };
    }

}
<?php

namespace App\Http\Controllers\User\Transaction;

use App\Http\Controllers\Controller;
use App\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TransactionReceiptController extends Controller
{
    public function __invoke(Request $request, int $transaction): JsonResponse
    {
        $userId = $request->user()->id;

        // transactions has no user_id, so ownership is checked through the accounts
        $t = Transaction::with(['senderAccount.bank', 'mobileNetwork', 'dataPlan'])
            ->where(function ($q) use ($userId) {
                $q->whereHas('senderAccount', fn ($a) => $a->where('user_id', $userId))
                    ->orWhereHas('receiverAccount', fn ($a) => $a->where('user_id', $userId));
            })
            ->findOrFail($transaction);

        $isData = $t->category === 'data';
        $fee = (float) $t->fee;
        $amount = (float) $t->amount;

        return response()->json([
            'receipt' => [
                'id' => $t->id,
                'reference' => $t->reference,
                'type' => $isData ? 'data' : 'airtime',
                'title' => $isData ? 'Data Purchase' : 'Airtime Purchase',
                'status' => $t->status,
                'amount' => $amount,
                'fee' => $fee,
                'total' => round($amount + $fee, 2),
                'network' => $t->mobileNetwork?->name,
                'phone' => $t->phone_number,
                'plan' => $t->dataPlan?->label(),
                'source_name' => $t->senderAccount?->account_name,
                'source_account' => $t->senderAccount?->account_number,
                'created_at' => $t->created_at?->toIso8601String(),
            ],
        ]);
    }
}
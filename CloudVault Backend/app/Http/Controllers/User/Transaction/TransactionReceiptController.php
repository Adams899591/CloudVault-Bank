<?php

// namespace App\Http\Controllers\User\Transaction;

// use App\Http\Controllers\Controller;
// use App\Models\Transaction;
// use Illuminate\Http\JsonResponse;
// use Illuminate\Http\Request;

// class TransactionReceiptController extends Controller
// {
//     public function __invoke(Request $request, int $transaction): JsonResponse
//     {
//         $userId = $request->user()->id;

//         // transactions has no user_id, so ownership is checked through the accounts
//         $t = Transaction::with(['senderAccount.bank', 'mobileNetwork', 'dataPlan'])
//             ->where(function ($q) use ($userId) {
//                 $q->whereHas('senderAccount', fn ($a) => $a->where('user_id', $userId))
//                     ->orWhereHas('receiverAccount', fn ($a) => $a->where('user_id', $userId));
//             })
//             ->findOrFail($transaction);

//         $isData = $t->category === 'data';
//         $fee = (float) $t->fee;
//         $amount = (float) $t->amount;

//         return response()->json([
//             'receipt' => [
//                 'id' => $t->id,
//                 'reference' => $t->reference,
//                 'type' => $isData ? 'data' : 'airtime',
//                 'title' => $isData ? 'Data Purchase' : 'Airtime Purchase',
//                 'status' => $t->status,
//                 'amount' => $amount,
//                 'fee' => $fee,
//                 'total' => round($amount + $fee, 2),
//                 'network' => $t->mobileNetwork?->name,
//                 'phone' => $t->phone_number,
//                 'plan' => $t->dataPlan?->label(),
//                 'source_name' => $t->senderAccount?->account_name,
//                 'source_account' => $t->senderAccount?->account_number,
//                 'created_at' => $t->created_at?->toIso8601String(),
//             ],
//         ]);
//     }
// }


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

        // The transaction has no user_id, so ownership is checked through its accounts
        $t = Transaction::with(['senderAccount.bank', 'receiverAccount.bank', 'mobileNetwork', 'dataPlan'])
            ->where(function ($q) use ($userId) {
                $q->whereHas('senderAccount', fn ($a) => $a->where('user_id', $userId))
                    ->orWhereHas('receiverAccount', fn ($a) => $a->where('user_id', $userId));
            })
            ->findOrFail($transaction);

        $fee = (float) $t->fee;
        $amount = (float) $t->amount;

        $base = [
            'id' => $t->id,
            'reference' => $t->reference,
            'status' => $t->status,
            'amount' => $amount,
            'fee' => $fee,
            'created_at' => $t->created_at?->toIso8601String(),
        ];

        // ----- transfers: sent by bank transfer, or by QR code -----
        if (in_array($t->category, ['transfer', 'qr_transfer'], true)) {
            $isDebit = (int) $t->senderAccount?->user_id === (int) $userId;

            return response()->json(['receipt' => $base + [
                'type' => 'transfer',
                'title' => $t->category === 'qr_transfer' ? 'QR Transfer' : 'Transfer',
                'direction' => $isDebit ? 'debit' : 'credit',
                'total' => $isDebit ? round($amount + $fee, 2) : $amount,
                // the other side of the transfer, as seen by this user
                'counterparty_name' => $isDebit ? $t->recipient_name : strtoupper((string) $t->senderAccount?->account_name),
                'counterparty_bank' => $isDebit ? $t->recipient_bank_name : ($t->senderAccount?->bank?->name ?? 'CloudVault'),
                'counterparty_account' => $isDebit ? $t->recipient_account_number : $t->senderAccount?->account_number,
                'narration' => $t->meta['narration'] ?? null,
                'source_name' => $isDebit ? $t->senderAccount?->account_name : $t->receiverAccount?->account_name,
                'source_account' => $isDebit ? $t->senderAccount?->account_number : $t->receiverAccount?->account_number,
            ]]);
        }

        // ----- airtime and data (unchanged) -----
        $isData = $t->category === 'data';

        return response()->json(['receipt' => $base + [
            'type' => $isData ? 'data' : 'airtime',
            'title' => $isData ? 'Data Purchase' : 'Airtime Purchase',
            'total' => round($amount + $fee, 2),
            'network' => $t->mobileNetwork?->name,
            'phone' => $t->phone_number,
            'plan' => $t->dataPlan?->label(),
            'source_name' => $t->senderAccount?->account_name,
            'source_account' => $t->senderAccount?->account_number,
        ]]);
    }
}
<?php

namespace App\Support;

use App\Models\Account;
use App\Models\QrTransfer;
use Illuminate\Support\Facades\DB;

class QrCodes
{
    /**
     * Closes an active code and gives the locked money back to the payer.
     * Does nothing if the code is not active any more (used, expired or cancelled).
     */
    public static function release(int $id, string $status): void
    {
        DB::transaction(function () use ($id, $status) {
            $qr = QrTransfer::whereKey($id)->lockForUpdate()->first();

            if (! $qr || $qr->status !== 'active') {
                return;
            }

            $account = Account::whereKey($qr->account_id)->lockForUpdate()->first();

            if ($account) {
                $account->locked_balance = max(0, (float) $account->locked_balance - (float) $qr->amount);
                $account->save();
            }

            $qr->update(['status' => $status]);
        });
    }

    /** If the 10 minutes are over, close the code now. Returns the fresh code. */
    public static function expireIfDue(QrTransfer $qr): QrTransfer
    {
        if ($qr->status === 'active' && $qr->expires_at->isPast()) {
            self::release($qr->id, 'expired');
            $qr->refresh();
        }

        return $qr;
    }

    /** Closes every code that has run out of time (for one user, or for everyone). */
    public static function sweep(?int $userId = null): int
    {
        $ids = QrTransfer::active()
            ->where('expires_at', '<=', now())
            ->when($userId, fn ($q) => $q->where('user_id', $userId))
            ->pluck('id');

        foreach ($ids as $id) {
            try {
                self::release($id, 'expired');
            } catch (\Throwable $e) {
                report($e);
            }
        }

        return $ids->count();
    }
}
<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

class MainAccount
{
    const CLOUDVAULT_CODE = '999';

    public static function for(int $userId): ?object
    {
        return DB::table('accounts')
            ->join('banks', 'banks.id', '=', 'accounts.bank_id')
            ->where('accounts.user_id', $userId)
            ->where('banks.code', self::CLOUDVAULT_CODE)
            ->select('accounts.*')
            ->first();
    }
}
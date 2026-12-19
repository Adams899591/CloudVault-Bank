<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Beneficiary extends Model
{
    protected $guarded = [];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function mobileNetwork(): BelongsTo
    {
        return $this->belongsTo(MobileNetwork::class);
    }

    public function bank(): BelongsTo
    {
        return $this->belongsTo(Bank::class);
    }

    /** A saved phone number (airtime and data). */
    public function toPhoneApi(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->nickname,
            'phone' => $this->phone_number,
            'network_id' => $this->mobile_network_id,
        ];
    }

    /** A saved bank account (transfers). $host is the address the phone used, so the logo link works. */
    public function toBankApi(string $host): array
    {
        $logo = $this->bank?->logo;

        return [
            'id' => $this->id,
            'name' => $this->account_name,
            'nickname' => $this->nickname,
            'account_number' => $this->account_number,
            'bank_id' => $this->bank_id,
            'bank_name' => $this->bank?->name,
            'logo_url' => $logo ? (str_starts_with($logo, 'http') ? $logo : $host.'/'.ltrim($logo, '/')) : null,
        ];
    }
}
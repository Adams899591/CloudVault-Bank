<?php

// namespace App\Models;

// use Illuminate\Database\Eloquent\Model;

// class Beneficiary extends Model
// {
//     //
//       protected $guarded = [];
// }


namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Beneficiary extends Model
{
    protected $guarded = [];

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function mobileNetwork(): BelongsTo { return $this->belongsTo(MobileNetwork::class); }
    public function bank(): BelongsTo { return $this->belongsTo(Bank::class); }

    public function toPhoneApi(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->nickname,
            'phone' => $this->phone_number,
            'network_id' => $this->mobile_network_id,
        ];
    }
}
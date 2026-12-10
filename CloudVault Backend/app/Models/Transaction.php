<?php

// namespace App\Models;

// use Illuminate\Database\Eloquent\Model;

// class Transaction extends Model
// {
//     //
//       protected $guarded = [];
// }


namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Transaction extends Model
{
    protected $guarded = [];

    protected $casts = [
        'meta' => 'array',
        'completed_at' => 'datetime',
    ];

    public function senderAccount(): BelongsTo { return $this->belongsTo(Account::class, 'sender_account_id'); }
    public function receiverAccount(): BelongsTo { return $this->belongsTo(Account::class, 'receiver_account_id'); }
    public function mobileNetwork(): BelongsTo { return $this->belongsTo(MobileNetwork::class); }
    public function dataPlan(): BelongsTo { return $this->belongsTo(DataPlan::class); }
    public function entries(): HasMany { return $this->hasMany(TransactionEntrie::class); }

    /** TXN-9824510738-CVB */
    public static function newReference(): string
    {
        do {
            $reference = 'TXN-'.random_int(1000000000, 9999999999).'-CVB';
        } while (self::where('reference', $reference)->exists());

        return $reference;
    }
}
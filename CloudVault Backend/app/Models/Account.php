<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Account extends Model
{
    //
    protected $guarded = [];

    
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function bank(): BelongsTo { return $this->belongsTo(Bank::class); }
    public function entries(): HasMany { return $this->hasMany(TransactionEntrie::class); }

    public function availableBalance(): float
    {
        return round((float) $this->balance - (float) $this->locked_balance, 2);
    }
}

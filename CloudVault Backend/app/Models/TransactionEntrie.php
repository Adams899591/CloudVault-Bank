<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TransactionEntrie extends Model
{
    //
      protected $guarded = [];
    public function transaction(): BelongsTo { return $this->belongsTo(Transaction::class); }
    public function account(): BelongsTo { return $this->belongsTo(Account::class); }
}

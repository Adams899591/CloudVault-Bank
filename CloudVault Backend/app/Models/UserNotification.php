<?php

// namespace App\Models;

// use Illuminate\Database\Eloquent\Model;

// class UserNotification extends Model
// {
//     //
//       protected $guarded = [];
// }

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserNotification extends Model
{
    protected $guarded = [];

    protected $casts = ['is_read' => 'boolean'];

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function transaction(): BelongsTo { return $this->belongsTo(Transaction::class); }

    public function toApi(): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'title' => $this->title,
            'message' => $this->message,
            'is_read' => (bool) $this->is_read,
            'created_at' => $this->created_at?->toIso8601String(),
            'transaction_id' => $this->transaction_id,
        ];
    }
}
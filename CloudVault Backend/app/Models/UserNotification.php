<?php

namespace App\Models;

use App\Support\PushNotifier;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserNotification extends Model
{
    protected $guarded = [];

    protected $casts = [
        'is_read' => 'boolean',
    ];

    /** Events fire only after the database transaction is saved, so a rolled-back purchase never sends a push. */
    public $afterCommit = true;



    // TAKE NOTE OF THIS ON HOW TO USE BOOTEDS
    // protected static function booted(): void
    // {
    //     static::creating(function ($model) {
    //         // runs every time, just BEFORE a new row is saved
    //     });

    //     static::created(function ($model) {
    //         // runs every time, just AFTER a new row is saved
    //     });

    //     static::updated(function ($model) {
    //         // runs every time a row is changed
    //     });

    //     static::deleted(function ($model) {
    //         // runs every time a row is deleted
    //     });
    // }


    // Note: booted():  help you register a rule for laravel to call in once
    protected static function booted(): void
    {
        // every notification saved in the database is also pushed to the user's phone
        static::created(function (UserNotification $n) {
            dispatch(function () use ($n) {
                if ($n->user) {
                    PushNotifier::send($n->user, $n->title, $n->message, [
                        'notification_id' => $n->id,
                        'type' => $n->type,
                        'transaction_id' => $n->transaction_id,
                    ]);
                }
            })->afterResponse();
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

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
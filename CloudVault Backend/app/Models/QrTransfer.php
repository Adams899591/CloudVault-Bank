<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QrTransfer extends Model
{
    public const TTL_MINUTES = 10;
    public const MIN = 100;
    public const MAX = 1000000;
    public const MAX_ACTIVE = 3;
    public const PREFIX = 'CVB:';

    protected $guarded = [];

    protected $casts = [
        'amount' => 'float',
        'expires_at' => 'datetime',
        'used_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** The payer's account, where the money is locked. */
    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'account_id');
    }

    /** The person who scanned the code and received the money. */
    public function usedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'used_by_user_id');
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    public function scopeActive(Builder $q): Builder
    {
        return $q->where('status', 'active');
    }

    /** What is written inside the QR picture. */
    public function payload(): string
    {
        return self::PREFIX.$this->code;
    }

    public function secondsLeft(): int
    {
        if ($this->status !== 'active') {
            return 0;
        }

        return max(0, $this->expires_at->timestamp - now()->timestamp);
    }

    public function toApi(): array
    {
        return [
            'code' => $this->code,
            'payload' => $this->payload(),
            'amount' => (float) $this->amount,
            'note' => $this->note,
            'status' => $this->status,
            'expires_at' => $this->expires_at?->toIso8601String(),
            'seconds_left' => $this->secondsLeft(),
            'payer_name' => $this->user?->full_name,
            'payer_account' => $this->account?->account_number,
            'bank_name' => 'CloudVault',
            'transaction_id' => $this->transaction_id,
            'received_by' => $this->usedBy?->full_name,
        ];
    }
}
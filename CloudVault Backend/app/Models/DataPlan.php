<?php

// namespace App\Models;

// use Illuminate\Database\Eloquent\Model;

// class DataPlan extends Model
// {
//     //
//       protected $guarded = [];
// }

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DataPlan extends Model
{
    protected $guarded = [];

    public function mobileNetwork(): BelongsTo { return $this->belongsTo(MobileNetwork::class); }

    public function scopeActive(Builder $query): Builder { return $query->where('status', 'active'); }

    /** "1GB · 30 days" */
    public function label(): string
    {
        return $this->data_amount.' · '.$this->validity;
    }

    /** Reads days from text like "1 day", "7 days", "2 weeks", "30 days". */
    public function validityDays(): int
    {
        if (! preg_match('/(\d+)\s*(hour|hr|day|week|month)/i', (string) $this->validity, $m)) {
            return 30;
        }

        $n = (int) $m[1];

        return match (strtolower($m[2])) {
            'hour', 'hr' => 1,
            'day' => $n,
            'week' => $n * 7,
            default => $n * 30,
        };
    }

    public function toApi(): array
    {
        return [
            'id' => $this->id,
            'network_id' => $this->mobile_network_id,
            'name' => $this->data_amount,
            'validity' => $this->validity,
            'validity_days' => $this->validityDays(),
            'price' => (float) $this->price,
        ];
    }
}
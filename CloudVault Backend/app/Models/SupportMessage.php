<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class SupportMessage extends Model
{
    protected $guarded = [];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function toApi(): array
    {
        return [
            'id'         => $this->id,
            'role'       => $this->role,
            'message'    => $this->message,
            'image_url'  => $this->image_path ? asset("storage/" . $this->image_path) : null,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Builder;

class MobileNetwork extends Model
{
    //
      protected $guarded = [];



    public function dataPlans(): HasMany { return $this->hasMany(DataPlan::class); }

    public function scopeActive(Builder $query): Builder { return $query->where('status', 'active'); }

    public function toApi(): array
    {
        return ['id' => $this->id, 'code' => strtolower($this->code), 'name' => $this->name];
    }
}

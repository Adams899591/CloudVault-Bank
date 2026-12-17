<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SavingsPlan extends Model
{
    public const MAX_ACTIVE = 5;          // active or paused plans a user can have
    public const WITHDRAW_FEE = 0.10;     // 10% of the amount, on early withdrawals
    public const MAX_MISSED = 3;          // missed deposits in a row before the plan pauses
    public const MIN_DEPOSIT = 100;
    public const MAX_DEPOSIT = 1000000;
    public const RUN_HOUR = 8;            // deposits are taken at 8:00 in the user's time
    public const RUN_TZ = 'Africa/Lagos';

    protected $guarded = [];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'next_run_at' => 'datetime',
        'last_run_at' => 'datetime',
        'amount' => 'float',
        'target_amount' => 'float',
    ];

    /* ----- relations ----- */

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** The savings pot that holds this plan's money. */
    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'account_id');
    }

    /** The main account the deposits are taken from. */
    public function sourceAccount(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'source_account_id');
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    /* ----- lists ----- */

    /** Plans the user is still working with (a finished plan stays here until its money is withdrawn). */
    public function scopeCurrent(Builder $q): Builder
    {
        return $q->where(function ($q) {
            $q->whereIn('status', ['active', 'paused'])
                ->orWhere(fn ($q) => $q->where('status', 'completed')
                    ->whereHas('account', fn ($a) => $a->where('balance', '>', 0)));
        });
    }

    /** Cancelled plans, and finished plans that have been fully withdrawn. */
    public function scopePast(Builder $q): Builder
    {
        return $q->where(function ($q) {
            $q->where('status', 'cancelled')
                ->orWhere(fn ($q) => $q->where('status', 'completed')
                    ->whereHas('account', fn ($a) => $a->where('balance', '<=', 0)));
        });
    }

    /** Active and paused plans: these count toward the limit of 5. */
    public function scopeOpen(Builder $q): Builder
    {
        return $q->whereIn('status', ['active', 'paused']);
    }

    /** Adds the total of deposits as `deposited`. */
    public function scopeWithDeposited(Builder $q): Builder
    {
        return $q->withSum(['transactions as deposited' => fn ($t) => $t->where('category', 'savings_deposit')], 'amount');
    }

    /* ----- rules ----- */

    /** Early = the plan is still running, so taking money out costs the fee. */
    public function isEarly(): bool
    {
        return in_array($this->status, ['active', 'paused'], true);
    }

    public static function feeFor(float $amount, bool $early): float
    {
        return $early ? round($amount * self::WITHDRAW_FEE, 2) : 0.0;
    }

    /* ----- dates ----- */

    private static function slotOn(string $ymd): Carbon
    {
        return Carbon::createFromFormat('Y-m-d H:i:s', $ymd.' '.sprintf('%02d:00:00', self::RUN_HOUR), self::RUN_TZ);
    }

    /** When the very first deposit is due: 8:00 on the start date, or right now if that time has passed. */
    public static function firstRun(string $startYmd): Carbon
    {
        $slot = self::slotOn($startYmd);

        return ($slot->isPast() ? Carbon::now() : $slot)->setTimezone(config('app.timezone'));
    }

    /** The first 8:00 slot of this plan after the given moment. Missed slots are skipped, not caught up. */
    public function nextSlotAfter(Carbon $after): Carbon
    {
        $start = Carbon::createFromFormat('Y-m-d', $this->start_date->format('Y-m-d'), self::RUN_TZ)->startOfDay();

        for ($k = 0; $k < 5000; $k++) {
            $day = match ($this->frequency) {
                'daily' => $start->copy()->addDays($k),
                'weekly' => $start->copy()->addWeeks($k),
                default => $start->copy()->addMonthsNoOverflow($k),
            };

            $slot = self::slotOn($day->format('Y-m-d'));

            if ($slot->gt($after)) {
                return $slot->setTimezone(config('app.timezone'));
            }
        }

        return Carbon::now()->addDay();
    }

    /** True when the given moment is after the plan's end date. */
    public function isPastEnd(Carbon $moment): bool
    {
        return $this->end_date
            && $moment->copy()->setTimezone(self::RUN_TZ)->format('Y-m-d') > $this->end_date->format('Y-m-d');
    }

    /* ----- api ----- */

    /** 0 to 1: how far the plan is. Uses the goal if there is one, otherwise the dates. */
    public function progress(float $saved): ?float
    {
        if ($this->target_amount > 0) {
            return round(min(1, $saved / $this->target_amount), 4);
        }

        if ($this->end_date) {
            $start = $this->start_date->timestamp;
            $end = $this->end_date->timestamp;

            return $end > $start ? round(max(0, min(1, (time() - $start) / ($end - $start))), 4) : null;
        }

        return null;
    }

    public function toApi(): array
    {
        $saved = (float) ($this->account?->balance ?? 0);

        return [
            'id' => $this->id,
            'title' => $this->title,
            'icon' => $this->icon,
            'color' => $this->color,
            'amount' => (float) $this->amount,
            'frequency' => $this->frequency,
            'saved' => $saved,
            'deposited' => (float) ($this->deposited ?? 0),
            'target_amount' => $this->target_amount ? (float) $this->target_amount : null,
            'start_date' => $this->start_date?->format('Y-m-d'),
            'end_date' => $this->end_date?->format('Y-m-d'),
            'status' => $this->status,
            'paused_reason' => $this->paused_reason,
            'failed_attempts' => (int) $this->failed_attempts,
            'next_run_at' => $this->status === 'active' ? $this->next_run_at?->toIso8601String() : null,
            'progress' => $this->progress($saved),
            'early' => $this->isEarly(),
            'ended_at' => in_array($this->status, ['completed', 'cancelled'], true)
                ? $this->updated_at?->toIso8601String() : null,
        ];
    }
}
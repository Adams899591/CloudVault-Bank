<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Support\Facades\Crypt;

class Card extends Model
{
    public const MAX_PER_USER = 3;

    public const BRANDS = ['verve', 'mastercard', 'visa'];

    public const DAILY_OPTIONS = [50000, 100000, 200000, 500000, 1000000];

    public const MONTHLY_OPTIONS = [500000, 1000000, 2000000, 5000000, 10000000];

    // protected $fillable = [
    //     'user_id',
    //     'account_id',
    //     'card_holder',
    //     'brand',
    //     'card_type',
    //     'card_number',
    //     'expiry_month',
    //     'expiry_year',
    //     'cvv',
    //     'status',
    //     'daily_limit',
    //     'monthly_limit',
    //     'online_enabled',
    //     'international_enabled',
    // ];

    protected $guarded = [];

    // never leave the server by accident
    protected $hidden = ['card_number', 'cvv'];

    protected $casts = [
        'daily_limit' => 'float',
        'monthly_limit' => 'float',
        'online_enabled' => 'boolean',
        'international_enabled' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Cards that still count (not closed, cancelled or expired). */
    public function scopeLive(Builder $query): Builder
    {
        return $query->whereNotIn('status', ['closed', 'cancelled', 'expired']);
    }

    public function isManageable(): bool
    {
        return in_array($this->status, ['active', 'frozen'], true);
    }

    public function lastFour(): string
    {
        return substr((string) $this->card_number, -4);
    }

    public function maskedNumber(): string
    {
        $n = (string) $this->card_number;

        return substr($n, 0, 4).' •••• •••• '.substr($n, -4);
    }

    public function expiry(): string
    {
        $year = substr((string) $this->expiry_year, -2);

        return str_pad((string) $this->expiry_month, 2, '0', STR_PAD_LEFT).'/'.$year;
    }

    public function holderName(): string
    {
        $name = $this->card_holder ?: ($this->user->full_name ?? $this->user->name ?? 'CARD HOLDER');

        return mb_strtoupper($name);
    }

    /** Safe shape for the app. Never includes the full number or CVV. */
    public function toApi(): array
    {
        return [
            'id' => $this->id,
            'brand' => $this->brand ?: 'verve',
            'type' => $this->card_type ?: 'virtual',
            'holder' => $this->holderName(),
            'masked_number' => $this->maskedNumber(),
            'last_four' => $this->lastFour(),
            'expiry' => $this->expiry(),
            'status' => $this->status,
            'daily_limit' => (float) $this->daily_limit,
            'monthly_limit' => (float) $this->monthly_limit,
            'online_enabled' => (bool) $this->online_enabled,
            'international_enabled' => (bool) $this->international_enabled,
        ];
    }

    /** 16 digit demo number with a valid Luhn check digit. */
    // public static function generateNumber(string $brand): string
    // {
    //     $prefix = ['verve' => '5399', 'mastercard' => '5412', 'visa' => '4532'][$brand] ?? '5399';

    //     do {
    //         $body = $prefix;
    //         while (strlen($body) < 15) {
    //             $body .= random_int(0, 9);
    //         }
    //         $number = $body.self::luhnDigit($body);
    //     } while (self::where('card_number', $number)->exists());

    //     return $number;
    // }
    public static function generateNumber(string $brand): string
    {
        $prefix = ['verve' => '5399', 'mastercard' => '5412', 'visa' => '4532'][$brand] ?? '5399';

        $body = $prefix;
        while (strlen($body) < 15) {
            $body .= random_int(0, 9);
        }

        return $body.self::luhnDigit($body);
    }





    private static function luhnDigit(string $body): int
    {
        $sum = 0;
        $double = true;
        for ($i = strlen($body) - 1; $i >= 0; $i--) {
            $d = (int) $body[$i];
            if ($double) {
                $d *= 2;
                if ($d > 9) {
                    $d -= 9;
                }
            }
            $sum += $d;
            $double = ! $double;
        }

        return (10 - ($sum % 10)) % 10;
    }

    /** CVV is derived, so it never needs a separate secret. */
    public static function deriveCvv(string $number, string $month, string $year): string
    {
        $hash = hash_hmac('sha256', $number.$month.$year, (string) config('app.key'));

        return str_pad((string) (hexdec(substr($hash, 0, 8)) % 1000), 3, '0', STR_PAD_LEFT);
    }

        /** card_number is stored encrypted. Reads give the real number, writes encrypt it. */
    protected function cardNumber(): Attribute
    {
        return Attribute::make(
            get: fn ($value) => self::reveal($value),
            set: fn ($value) => Crypt::encryptString((string) $value),
        );
    }

    /** cvv is stored encrypted too. */
    protected function cvv(): Attribute
    {
        return Attribute::make(
            get: fn ($value) => self::reveal($value),
            set: fn ($value) => Crypt::encryptString((string) $value),
        );
    }

    /** Decrypts a stored value. Plain (old) values are returned as they are. */
    private static function reveal($value): ?string
    {
        if ($value === null || $value === '') {
            return $value;
        }

        try {
            $plain = Crypt::decryptString((string) $value);
        } catch (\Throwable $e) {
            return (string) $value;
        }

        // values saved with encrypt() were serialized first: s:16:"5399...";
        if (preg_match('/^s:\d+:"(.*)";$/s', $plain, $m) || preg_match('/^i:(\d+);$/', $plain, $m)) {
            return $m[1];
        }

        return $plain;
    }
}
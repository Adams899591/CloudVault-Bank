<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\HasMany;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable; 
    use HasApiTokens;


    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $guarded = [];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'fingerprint_login'              => 'boolean',
            'face_id_login'                  => 'boolean',
            'biometric_approve_transactions' => 'boolean',
        ];
    }

    public function biometricSettings(): array
    {
        return [
            'fingerprint_login'              => (bool) $this->fingerprint_login,
            'face_id_login'                  => (bool) $this->face_id_login,
            'biometric_approve_transactions' => (bool) $this->biometric_approve_transactions,
        ];
    }

    // function to handle user image
    protected function profileImageUrl(): Attribute
    {
        return Attribute::get(function () {
            $path = $this->profile_image;

            if (! $path) {
                return null;                       // no photo yet
            }
            if (str_starts_with($path, 'http')) {
                return $path;
            }

            // Note: asset() will generate a URL like https://example.com/storage/profile-photos/abc.jpg
            return asset('storage/' . ltrim($path, '/'));
        });
    }

    public function hasPin(): bool
    {
        return ! empty($this->pin);
    }


    // ================== Relationship ================
    public function cards(): HasMany
    {
        return $this->hasMany(Card::class);
    }

    public function beneficiaries()
    {
        return $this->hasMany(Beneficiary::class);
    }

    public function userNotifications()
    {
        return $this->hasMany(UserNotification::class);
    }

    public function savingsPlans()
    {
        return $this->hasMany(SavingsPlan::class);
    }

    public function qrTransfers()
    {
        return $this->hasMany(QrTransfer::class);
    }

}

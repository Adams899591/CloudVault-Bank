<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('full_name');
            $table->string('username')->unique();
            $table->string('email')->unique();
            $table->string('phone', 20)->unique();
            $table->string('password');
            $table->string('pin')->nullable();                  // hashed 4-digit transaction PIN
            $table->date('date_of_birth')->nullable();
            $table->string('gender', 20)->nullable();
            $table->string('profile_image')->nullable();
            $table->text('bvn')->nullable();                    // encrypted cast, so text (ciphertext is long)
            $table->text('nin')->nullable();                    // encrypted cast
            $table->unsignedTinyInteger('tier')->default(1);
            $table->string('kyc_status', 20)->default('pending');
            $table->boolean('fingerprint_login')->default(false);
            $table->boolean('biometric_approve_transactions')->default(false);
            $table->boolean('face_id_login')->default(false);
            $table->boolean('face_id_require_attention')->default(true);
            $table->string('push_token')->nullable();
            $table->string('status', 20)->default('active');
            $table->rememberToken();
            $table->timestamps();
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('users');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('sessions');
    }
};

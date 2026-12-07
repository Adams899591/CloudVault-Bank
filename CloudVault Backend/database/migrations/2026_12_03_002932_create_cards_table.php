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
        Schema::create('cards', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('account_id')->constrained();
            $table->string('brand')->default('verve');
            $table->string('cardholder_name');
            $table->string('card_network', 20)->default("verve");                        // verve, mastercard, visa
            $table->boolean('is_virtual')->default(true);
            $table->text('card_number')->nullable()->unique();                   // DEMO ONLY: fake number, encrypted cast
            $table->string('last_four', 4)->substr();
            $table->text('cvv')->nullable();                           // DEMO ONLY: fake CVV, encrypted cast
            $table->unsignedTinyInteger('expiry_month')->nullable();
            $table->unsignedSmallInteger('expiry_year')->nullable();
            $table->string('pin')->nullable();                         // hashed card PIN
            $table->string('status', 20)->default('active');           // active, frozen, blocked
            $table->decimal('daily_limit', 15, 2)->default(100000);
            $table->decimal('monthly_limit', 15, 2)->default(100000);
            $table->boolean('online_enabled')->default(true);
            $table->boolean('international_enabled')->default(false);
            $table->boolean('contactless_enabled')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('cards');
    }
};

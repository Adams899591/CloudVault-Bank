<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('qr_transfers', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('idempotency_key', 100)->nullable()->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();   // the person paying
            $table->foreignId('account_id')->constrained('accounts');          // their account (money is locked here)
            $table->decimal('amount', 15, 2);
            $table->string('note', 120)->nullable();
            $table->string('status', 20)->default('active');                   // active, used, expired, cancelled
            $table->timestamp('expires_at');
            $table->foreignId('used_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('transaction_id')->nullable()->constrained('transactions')->nullOnDelete();
            $table->timestamp('used_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'expires_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('qr_transfers');
    }
};
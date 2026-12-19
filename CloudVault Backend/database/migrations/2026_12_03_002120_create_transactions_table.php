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
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 40)->unique();                 // TXN-9824510738-CVB
            $table->string('idempotency_key', 100)->nullable()->unique();
            $table->string('type', 20);                                // transfer, deposit, withdrawal, airtime, data, bill, card_purchase
            $table->string('category', 30)->nullable();                // shopping, utility, salary ...
            $table->string('channel', 20)->nullable();                 // bank_transfer, qr, card, bills

            $table->foreignId('sender_account_id')->nullable()->constrained('accounts');
            $table->foreignId('receiver_account_id')->nullable()->constrained('accounts');

            // snapshot shown on the receipt (kept even if records change later)
            $table->string('recipient_name')->nullable();
            $table->string('recipient_bank_name')->nullable();
            $table->string('recipient_account_number', 20)->nullable();

            $table->decimal('amount', 15, 2);
            $table->decimal('fee', 15, 2)->default(0);
            $table->text('description')->nullable();                   // narration / note
            $table->string('status', 20)->default('pending');          // pending,  successful, failed
            $table->string('failure_code', 50)->nullable();            // e.g. ERR_NET_TIMEOUT

            // airtime / data purchases
            $table->foreignId('mobile_network_id')->nullable()->constrained();
            $table->foreignId('data_plan_id')->nullable()->constrained();
            $table->foreignId('savings_plan_id')->nullable()->constrained('savings_plans')->nullOnDelete();
            $table->string('phone_number', 20)->nullable();

            $table->json('meta')->nullable();                          // bill provider, electricity token, etc.
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
        });
    }
// 2026_12_10_202622_create_savings_plans_table.php
    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('transactions');
    }
};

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
        Schema::create('qr_payments', function (Blueprint $table) {
            $table->id();
            $table->string('code', 64)->unique();                      // random token inside the QR
            $table->foreignId('payer_account_id')->constrained('accounts');   // who generated it (money locked)
            $table->decimal('amount', 15, 2);
            $table->text('note')->nullable();
            $table->string('status', 20)->default('active');           // active, paid, expired, cancelled
            $table->timestamp('expires_at');                           // now + 10 minutes
            $table->foreignId('receiver_account_id')->nullable()->constrained('accounts');   // who scanned it
            $table->foreignId('transaction_id')->nullable()->constrained();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'expires_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('qr_payments');
    }
};

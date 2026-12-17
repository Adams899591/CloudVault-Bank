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
        Schema::create('savings_plans', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')->constrained()->cascadeOnDelete();

            // the savings pot that holds this plan's money (an accounts row with account_type = 'savings')
            $table->foreignId('account_id')->constrained('accounts')->restrictOnDelete();
            // the main account the deposits are taken from
            $table->foreignId('source_account_id')->constrained('accounts')->restrictOnDelete();

            $table->string('title', 60);              // "December money"
            $table->string('icon', 30)->nullable();   // optional look of the plan
            $table->string('color', 9)->nullable();

            $table->decimal('amount', 15, 2);         // amount per deposit
            $table->string('frequency', 10);          // daily | weekly | monthly
            $table->date('start_date');
            $table->dateTime('next_run_at')->nullable(); // when the next deposit is due
            $table->dateTime('last_run_at')->nullable();

            $table->decimal('target_amount', 15, 2)->nullable(); // optional goal
            $table->date('end_date')->nullable();                // optional end date

            $table->string('status', 15)->default('active');     // active | paused | completed | cancelled
            $table->unsignedTinyInteger('failed_attempts')->default(0); // failed deposits in a row
            $table->string('paused_reason', 120)->nullable();

            $table->timestamps();

            // the scheduled job looks for active plans that are due
            $table->index(['status', 'next_run_at']);
            $table->index(['user_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('savings_plans');
    }
};

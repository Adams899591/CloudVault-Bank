<?php

namespace App\Console\Commands;

use App\Models\SavingsPlan;
use App\Support\SavingsRunner;
use Illuminate\Console\Command;

class RunSavingsDeposits extends Command
{

    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'savings:run';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Takes the savings deposits that are due';

    
    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $count = 0;

        SavingsPlan::where('status', 'active')
            ->where('next_run_at', '<=', now())
            ->orderBy('id')
            ->pluck('id')
            ->each(function ($id) use (&$count) {
                try {
                    SavingsRunner::run($id);
                    $count++;
                } catch (\Throwable $e) {
                    // one broken plan must not stop the others
                    report($e);
                }
            });

        $this->info("Checked {$count} due plan(s).");

        return self::SUCCESS;
    }
}
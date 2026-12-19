<?php

namespace App\Console\Commands;

use App\Support\QrCodes;
use Illuminate\Console\Command;

class ExpireQrCodes extends Command
{
    protected $signature = 'qr:expire';

    protected $description = 'Closes QR codes that have run out of time and unlocks the money';

    public function handle(): int
    {
        $count = QrCodes::sweep();

        $this->info("Closed {$count} expired code(s).");

        return self::SUCCESS;
    }
}
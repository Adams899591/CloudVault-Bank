<?php

// namespace Database\Seeders;

// use App\Models\User;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
// use Illuminate\Database\Seeder;

// class DatabaseSeeder extends Seeder
// {
//     use WithoutModelEvents;

//     /**
//      * Seed the application's database.
//      */
//     public function run(): void
//     {
//         // User::factory(10)->create();

//         User::factory()->create([
//             'name' => 'Test User',
//             'email' => 'test@example.com',
//         ]);
//     }
// }





namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        /*
        |--------------------------------------------------------------------------
        | SETTINGS: change this number to create as many users as you want
        |--------------------------------------------------------------------------
        */
        $userCount = 30; // 10, 50, 500 ...

        $now = now();

        // Small helper: pick one random item from a list
        $pick = fn (array $list) => $list[mt_rand(0, count($list) - 1)];

        // Small helper: insert many rows in chunks (fast)
        $flush = function (string $table, array $rows) {
            foreach (array_chunk($rows, 200) as $chunk) {
                DB::table($table)->insert($chunk);
            }
        };

        /*
        |--------------------------------------------------------------------------
        | 0. CLEAN UP: empty every table so the seeder can be run again safely
        |--------------------------------------------------------------------------
        */
        Schema::disableForeignKeyConstraints();
        foreach ([
            'support_messages', 'user_notifications', 'qr_payments', 'cards',
            'beneficiaries', 'transaction_entries', 'transactions', 'accounts',
            'data_plans', 'mobile_networks', 'banks', 'users',
        ] as $table) {
            DB::table($table)->truncate();
        }
        Schema::enableForeignKeyConstraints();

        /*
        |--------------------------------------------------------------------------
        | 1. BANKS: 10 real Nigerian banks + CloudVault Bank (our own bank)
        |    The logo is only a path. Fix the paths when your images are ready.
        |    CloudVault's code (999) is fictional.
        |--------------------------------------------------------------------------
        */
        $banks = [
            ['Access Bank',     '044', 'images/banks/access.png'],
            ['GTBank',          '058', 'images/banks/gtbank.jpeg'],
            ['Zenith Bank',     '057', 'images/banks/zenith.png'],
            ['First Bank',      '011', 'images/banks/first-bank.png'],
            ['UBA',             '033', 'images/banks/uba.jpeg'],
            ['Fidelity Bank',   '070', 'images/banks/fidelity.jpg'],
            ['Stanbic IBTC',    '221', 'images/banks/Stanbic.png'],
            ['Sterling Bank',   '232', 'images/banks/sterling.jpeg'],
            ['Wema Bank',       '035', 'images/banks/wema.png'],
            ['FCMB',            '214', 'images/banks/fcmb.png'],
            ['CloudVault Bank', '999', 'images/banks/cloudvault.png'],
        ];

        $bankIds = [];   // bank code => bank id
        $bankNames = []; // bank code => bank name
        foreach ($banks as [$name, $code, $logo]) {
            $bankIds[$code] = DB::table('banks')->insertGetId([
                'name'       => $name,
                'code'       => $code,
                'logo'       => $logo,
                'status'     => 'active',
                'created_at' => $now,
                'updated_at' => $now,
            ]);
            $bankNames[$code] = $name;
        }

        // Every other bank (not CloudVault) can be used for the "other bank" accounts
        $externalCodes = array_values(array_diff(array_keys($bankIds), ['999']));

        /*
        |--------------------------------------------------------------------------
        | 2. MOBILE NETWORKS (for airtime and data)
        |--------------------------------------------------------------------------
        */
        $networks = [
            ['MTN',     'mtn',     'images/networks/mtn.png'],
            ['Airtel',  'airtel',  'images/networks/airtel.png'],
            ['Glo',     'glo',     'images/networks/glo.png'],
            ['9mobile', '9mobile', 'images/networks/9mobile.png'],
        ];

        $networkIds = [];   // network code => network id
        $networkNames = []; // network code => network name
        foreach ($networks as [$name, $code, $logo]) {
            $networkIds[$code] = DB::table('mobile_networks')->insertGetId([
                'name'       => $name,
                'code'       => $code,
                'logo'       => $logo,
                'status'     => 'active',
                'created_at' => $now,
                'updated_at' => $now,
            ]);
            $networkNames[$code] = $name;
        }

        /*
        |--------------------------------------------------------------------------
        | 3. DATA PLANS: fake records only (nothing is really sold). Prices in Naira (₦).
        |    Format: [data amount, validity, price]
        |--------------------------------------------------------------------------
        */
        $plans = [
            'mtn' => [
                ['500MB', '7 days', 500], ['1GB', '30 days', 1000], ['2GB', '30 days', 1500],
                ['5GB', '30 days', 3500], ['10GB', '30 days', 4500],
            ],
            'airtel' => [
                ['1GB', '7 days', 800], ['3GB', '30 days', 1500], ['6GB', '30 days', 2500],
                ['10GB', '30 days', 3000],
            ],
            'glo' => [
                ['1.6GB', '30 days', 1000], ['5.8GB', '30 days', 2000], ['10GB', '30 days', 3000],
                ['30GB', '30 days', 10000],
            ],
            '9mobile' => [
                ['1.5GB', '30 days', 1000], ['4.5GB', '30 days', 2000], ['11GB', '30 days', 4000],
            ],
        ];

        $planIds = [];    // "network|amount" => plan id, e.g. "mtn|5GB"
        $planPrices = []; // "network|amount" => price
        foreach ($plans as $networkCode => $list) {
            foreach ($list as [$dataAmount, $validity, $price]) {
                $key = $networkCode . '|' . $dataAmount;
                $planIds[$key] = DB::table('data_plans')->insertGetId([
                    'mobile_network_id' => $networkIds[$networkCode],
                    'name'              => $networkNames[$networkCode] . ' ' . $dataAmount,
                    'data_amount'       => $dataAmount,
                    'validity'          => $validity,
                    'price'             => $price,
                    'status'            => 'active',
                    'created_at'        => $now,
                    'updated_at'        => $now,
                ]);
                $planPrices[$key] = $price;
            }
        }

        /*
        |--------------------------------------------------------------------------
        | 4. SAMPLE DATA used to generate random people and activity
        |--------------------------------------------------------------------------
        */
        $maleNames = ['Chinedu', 'Tunde', 'Ibrahim', 'Emeka', 'Segun', 'Musa', 'Obinna', 'Kunle', 'Abdullahi',
            'Femi', 'Ahmed', 'Daniel', 'Yusuf', 'Sadiq', 'Ikenna', 'Tobi', 'Bashir', 'Kelechi', 'Ola', 'Nnamdi'];
        $femaleNames = ['Amina', 'Ngozi', 'Funke', 'Hauwa', 'Blessing', 'Fatima', 'Chioma', 'Aisha', 'Zainab',
            'Folake', 'Ifeoma', 'Halima', 'Temitope', 'Grace', 'Nkechi', 'Maryam', 'Yetunde', 'Bukola', 'Amaka', 'Hadiza'];
        $lastNames = ['Okafor', 'Bello', 'Bakare', 'Eze', 'Musa', 'Adeyemi', 'Nwosu', 'Sani', 'Ogunleye', 'Udoh',
            'Yusuf', 'Balogun', 'Ibrahim', 'Okonkwo', 'Abubakar', 'Lawal', 'Chukwu', 'Danjuma', 'Olawale', 'Garba',
            'Afolabi', 'Suleiman', 'Mohammed', 'Adebayo', 'Okoro'];
        $phonePrefixes = ['803', '806', '810', '813', '816', '703', '706', '708', '802', '805', '807', '815', '903', '906', '908'];

        $narrations = ['Rent contribution', 'Birthday gift', 'Lunch and transport', 'Supplier payment', 'School fees',
            'Refund', 'Payment for services', 'Family support', 'Thanks for yesterday', 'Weekend trip', 'Groceries'];

        $merchants = [ // [name, category]
            ['Shoprite', 'shopping'], ['Jumia', 'shopping'], ['Konga', 'shopping'], ['Chicken Republic', 'food'],
            ["Domino's Pizza", 'food'], ['Bolt', 'transport'], ['Uber', 'transport'], ['Netflix', 'entertainment'],
            ['Spotify', 'entertainment'], ['TotalEnergies', 'transport'], ['Ebeano Supermarket', 'shopping'],
        ];

        $billers = [ // [name, type]
            ['IKEDC Prepaid', 'electricity'], ['DSTV', 'cable'], ['GOtv', 'cable'], ['Spectranet', 'internet'],
        ];

        $supportPairs = [
            ['How do I increase my transfer limit?', 'You can increase your limit by completing your KYC and upgrading your tier in Profile > Verification.'],
            ['Why did my transfer fail?', 'Transfers can fail because of a network timeout. If it failed, no money was taken. Please try again.'],
            ['How do I freeze my card?', 'Open Cards, select the card, and turn on "Freeze card". You can unfreeze it any time.'],
            ['Can I change my PIN?', 'Yes. Go to Profile > Security > Change PIN and follow the steps.'],
        ];

        $notifTemplates = [ // [type, title, message]
            ['transaction', 'Credit Alert', 'You received money in your account.'],
            ['transaction', 'Debit Alert', 'A transfer from your account was successful.'],
            ['security', 'New Login', 'Your account was accessed from a new device.'],
            ['promo', 'Get a Virtual Card', 'Create a virtual card for safer online shopping.'],
            ['general', 'Tip', 'Turn on fingerprint login for faster, safer access.'],
        ];

        /*
        |--------------------------------------------------------------------------
        | 5. USERS + ACCOUNTS
        |    Every user gets:
        |      - a main account at CloudVault Bank (this is the one used in the app)
        |      - a second account at another bank (so money can be sent "to other banks")
        |    The FIRST user is always Usman Adams (account 0123456789) so you can log in easily.
        |    Everyone's password is "password" and PIN is "1234".
        |    BVN and NIN are fake and stored encrypted.
        |--------------------------------------------------------------------------
        */
        $password = Hash::make('password'); // hashed once, reused for everyone (much faster)
        $pin = Hash::make('1234');

        $users = [];    // all users and their accounts (used later for transactions)
        $balances = []; // account id => running balance (₦)

        for ($i = 0; $i < $userCount; $i++) {
            $isFirst = $i === 0;

            $gender = $isFirst ? 'male' : $pick(['male', 'female']);
            $first = $isFirst ? 'Usman' : $pick($gender === 'male' ? $maleNames : $femaleNames);
            $last = $isFirst ? 'Adams' : $pick($lastNames);
            $fullName = $first . ' ' . $last;
            $suffix = $isFirst ? '' : (string) $i; // keeps usernames/emails unique

            $userId = DB::table('users')->insertGetId([
                'full_name'                      => $fullName,
                'username'                       => strtolower($first . '_' . $last) . $suffix,
                'email'                          => strtolower($first . '.' . $last) . $suffix . '@example.com',
                'phone'                          => $isFirst ? '08012345678' : '0' . $pick($phonePrefixes) . sprintf('%07d', 1000000 + $i),
                'password'                       => $password,
                'pin'                            => $pin,
                'date_of_birth'                  => sprintf('%d-%02d-%02d', mt_rand(1980, 2003), mt_rand(1, 12), mt_rand(1, 28)),
                'gender'                         => $gender,
                'profile_image'                  => null,
                'bvn'                            => Crypt::encryptString(sprintf('22%09d', 100000000 + $i)),
                'nin'                            => Crypt::encryptString(sprintf('12%09d', 100000000 + $i)),
                'tier'                           => $isFirst ? 3 : mt_rand(1, 3),
                'kyc_status'                     => 'verified',
                'fingerprint_login'              => $isFirst ? true : (bool) mt_rand(0, 1),
                'biometric_approve_transactions' => $isFirst ? true : (bool) mt_rand(0, 1),
                'face_id_login'                  => false,
                'face_id_require_attention'      => true,
                'push_token'                     => null,
                'status'                         => 'active',
                'remember_token'                 => null,
                'created_at'                     => $now->copy()->subDays(60),
                'updated_at'                     => $now,
            ]);

            // Main account at CloudVault Bank
            $primaryNumber = $isFirst ? '0123456789' : '30' . sprintf('%08d', 10000000 + $i);
            $primaryOpening = $isFirst ? 800000 : mt_rand(500, 2000) * 1000; // ₦500,000 to ₦2,000,000
            $primaryId = DB::table('accounts')->insertGetId([
                'user_id'        => $userId,
                'bank_id'        => $bankIds['999'],
                'account_number' => $primaryNumber,
                'account_name'   => strtoupper($fullName),
                'account_type'   => 'savings',
                'balance'        => $primaryOpening,
                'locked_balance' => 0,
                'currency'       => 'NGN',
                'status'         => 'active',
                'created_at'     => $now->copy()->subDays(60),
                'updated_at'     => $now,
            ]);
            $balances[$primaryId] = (float) $primaryOpening;

            // Second account at another (random) bank
            $externalCode = $pick($externalCodes);
            $externalNumber = '22' . sprintf('%08d', 10000000 + $i);
            $externalId = DB::table('accounts')->insertGetId([
                'user_id'        => $userId,
                'bank_id'        => $bankIds[$externalCode],
                'account_number' => $externalNumber,
                'account_name'   => strtoupper($fullName),
                'account_type'   => 'savings',
                'balance'        => 50000,
                'locked_balance' => 0,
                'currency'       => 'NGN',
                'status'         => 'active',
                'created_at'     => $now->copy()->subDays(60),
                'updated_at'     => $now,
            ]);
            $balances[$externalId] = 50000.00;

            $users[$i] = [
                'id'       => $userId,
                'name'     => $fullName,
                'phone'    => $isFirst ? '08012345678' : null, // filled below
                'primary'  => ['id' => $primaryId, 'number' => $primaryNumber, 'bank' => $bankNames['999'], 'bank_id' => $bankIds['999']],
                'external' => ['id' => $externalId, 'number' => $externalNumber, 'bank' => $bankNames[$externalCode], 'bank_id' => $bankIds[$externalCode]],
            ];
        }

        // Read the phone numbers back so airtime records use the user's real number
        foreach (DB::table('users')->select('id', 'phone')->get() as $row) {
            foreach ($users as $i => $u) {
                if ($u['id'] === $row->id) {
                    $users[$i]['phone'] = $row->phone;
                    break;
                }
            }
        }

        /*
        |--------------------------------------------------------------------------
        | 6. GENERATE ACTIVITY FOR EVERY USER
        |    Here we only PREPARE the records (transactions, cards, beneficiaries,
        |    notifications, chat, QR codes). Transactions are saved in section 7,
        |    sorted by date so that balances stay correct.
        |--------------------------------------------------------------------------
        */
        $specs = [];            // transactions waiting to be saved
        $cards = [];
        $beneficiaries = [];
        $notifications = [];
        $supportMessages = [];
        $qrPayments = [];
        $locks = [];            // account id => money locked by an active QR code

        // Random date in the last 55 days (for transactions)
        $when = fn () => $now->copy()->subDays(mt_rand(1, 55))->setTime(mt_rand(6, 22), mt_rand(0, 59));

        // Transfer fee (₦): 10 up to ₦5,000, 25 up to ₦50,000, 50 above
        $feeFor = fn ($amount) => $amount <= 5000 ? 10 : ($amount <= 50000 ? 25 : 50);

        // Receiver details for an account (used for the receipt)
        $partyOf = fn (array $account, string $name) => [
            'receiver'         => $account['id'],
            'recipient_name'   => $name,
            'recipient_bank'   => $account['bank'],
            'recipient_number' => $account['number'],
        ];

        // Pick another user (never the same one)
        $otherIndex = function (int $i) use ($userCount) {
            do {
                $j = mt_rand(0, $userCount - 1);
            } while ($j === $i);

            return $j;
        };

        $cardPrefixes = ['verve' => '5061', 'mastercard' => '5399', 'visa' => '4539'];

        foreach ($users as $i => $u) {
            $me = $u['primary']['id'];
            $others = $userCount > 1;

            // --- Salary deposits (2 per user)
            for ($k = 0; $k < 2; $k++) {
                $specs[] = array_merge([
                    'when' => $when(), 'type' => 'deposit', 'category' => 'salary', 'channel' => 'bank_transfer',
                    'amount' => mt_rand(150, 500) * 1000, 'description' => 'Monthly salary',
                ], $partyOf($u['primary'], $u['name']));
            }

            if ($others) {
                // --- Transfers sent (4 to 6): 70% to a CloudVault account, 30% to an account at another bank
                for ($k = 0, $n = mt_rand(4, 6); $k < $n; $k++) {
                    $j = $otherIndex($i);
                    $toExternal = mt_rand(1, 100) <= 30;
                    $target = $toExternal ? $users[$j]['external'] : $users[$j]['primary'];
                    $amount = mt_rand(1, 80) * 500; // ₦500 to ₦40,000

                    $specs[] = array_merge([
                        'when' => $when(), 'type' => 'transfer', 'category' => 'personal', 'channel' => 'bank_transfer',
                        'sender' => $me, 'amount' => $amount, 'fee' => $toExternal ? $feeFor($amount) : 0,
                        'description' => $pick($narrations),
                    ], $partyOf($target, $users[$j]['name']));
                }

                // --- Transfers received (1 to 2) from other CloudVault users (no fee)
                for ($k = 0, $n = mt_rand(1, 2); $k < $n; $k++) {
                    $j = $otherIndex($i);
                    $specs[] = array_merge([
                        'when' => $when(), 'type' => 'transfer', 'category' => 'personal', 'channel' => 'bank_transfer',
                        'sender' => $users[$j]['primary']['id'], 'amount' => mt_rand(1, 60) * 500, 'fee' => 0,
                        'description' => $pick($narrations),
                    ], $partyOf($u['primary'], $u['name']));
                }

                // --- A failed transfer (25% of users): no money moves
                if (mt_rand(1, 100) <= 25) {
                    $j = $otherIndex($i);
                    $specs[] = array_merge([
                        'when' => $when(), 'type' => 'transfer', 'category' => 'personal', 'channel' => 'bank_transfer',
                        'sender' => $me, 'amount' => mt_rand(2, 40) * 500, 'fee' => 10, 'description' => $pick($narrations),
                        'status' => 'failed', 'failure_code' => $pick(['ERR_NET_TIMEOUT', 'ERR_BANK_UNAVAILABLE']),
                    ], $partyOf($users[$j]['primary'], $users[$j]['name']));
                }

                // --- A QR payment that was PAID (50% of users): this user generated it, another user scanned it
                if (mt_rand(1, 100) <= 50) {
                    $j = $otherIndex($i);
                    $specs[] = array_merge([
                        'when' => $when(), 'type' => 'transfer', 'category' => 'personal', 'channel' => 'qr',
                        'sender' => $me, 'amount' => mt_rand(2, 20) * 500, 'description' => 'QR payment', 'qr' => true,
                    ], $partyOf($users[$j]['primary'], $users[$j]['name']));
                }

                // --- Saved beneficiaries (3 bank accounts)
                for ($k = 0; $k < 3; $k++) {
                    $j = $otherIndex($i);
                    $target = mt_rand(0, 1) ? $users[$j]['primary'] : $users[$j]['external'];
                    $beneficiaries[] = [
                        'user_id' => $u['id'], 'type' => 'bank', 'bank_id' => $target['bank_id'],
                        'account_number' => $target['number'], 'account_name' => strtoupper($users[$j]['name']),
                        'mobile_network_id' => null, 'phone_number' => null, 'nickname' => null,
                        'created_at' => $now, 'updated_at' => $now,
                    ];
                }
            }

            // --- Airtime purchases (1 to 2)
            for ($k = 0, $n = mt_rand(1, 2); $k < $n; $k++) {
                $code = array_rand($networkIds);
                $specs[] = [
                    'when' => $when(), 'type' => 'airtime', 'category' => 'airtime', 'channel' => 'bills',
                    'sender' => $me, 'amount' => mt_rand(1, 10) * 500, 'description' => $networkNames[$code] . ' airtime top-up',
                    'network_id' => $networkIds[$code], 'phone' => $u['phone'],
                    'recipient_name' => $networkNames[$code], 'recipient_number' => $u['phone'],
                ];
            }

            // --- Data bundles (1 to 2)
            for ($k = 0, $n = mt_rand(1, 2); $k < $n; $k++) {
                $key = array_rand($planIds);
                [$code, $dataAmount] = explode('|', $key);
                $specs[] = [
                    'when' => $when(), 'type' => 'data', 'category' => 'data', 'channel' => 'bills',
                    'sender' => $me, 'amount' => $planPrices[$key], 'description' => $networkNames[$code] . ' ' . $dataAmount . ' data bundle',
                    'network_id' => $networkIds[$code], 'plan_id' => $planIds[$key], 'phone' => $u['phone'],
                    'recipient_name' => $networkNames[$code], 'recipient_number' => $u['phone'],
                ];
            }

            // --- One bill payment (electricity, cable, internet)
            $biller = $pick($billers);
            $specs[] = [
                'when' => $when(), 'type' => 'bill', 'category' => 'utility', 'channel' => 'bills',
                'sender' => $me, 'amount' => mt_rand(4, 40) * 500, 'description' => $biller[0] . ' payment',
                'recipient_name' => $biller[0],
                'meta' => [
                    'provider' => $biller[0], 'bill_type' => $biller[1],
                    'customer_id' => (string) mt_rand(1000000000, 9999999999),
                    'token' => implode('-', array_map(fn () => sprintf('%04d', mt_rand(0, 9999)), range(1, 5))),
                ],
            ];

            // --- Card purchases (2 to 3)
            for ($k = 0, $n = mt_rand(2, 3); $k < $n; $k++) {
                $merchant = $pick($merchants);
                $specs[] = [
                    'when' => $when(), 'type' => 'card_purchase', 'category' => $merchant[1], 'channel' => 'card',
                    'sender' => $me, 'amount' => mt_rand(2, 60) * 500, 'description' => $merchant[0],
                    'recipient_name' => $merchant[0],
                ];
            }

            // --- QR codes that nobody paid: one EXPIRED (30%), one ACTIVE with money locked (30%)
            if (mt_rand(1, 100) <= 30) {
                $qrPayments[] = [
                    'code' => Str::random(64), 'payer_account_id' => $me, 'amount' => mt_rand(2, 20) * 500,
                    'note' => 'Nobody scanned this one', 'status' => 'expired',
                    'expires_at' => $now->copy()->subDays(2)->setTime(12, 10), 'receiver_account_id' => null,
                    'transaction_id' => null, 'paid_at' => null,
                    'created_at' => $now->copy()->subDays(2)->setTime(12, 0), 'updated_at' => $now->copy()->subDays(2)->setTime(12, 10),
                ];
            }
            if (mt_rand(1, 100) <= 30) {
                $lockAmount = mt_rand(2, 20) * 500;
                $qrPayments[] = [
                    'code' => Str::random(64), 'payer_account_id' => $me, 'amount' => $lockAmount,
                    'note' => 'Pay me back later', 'status' => 'active',
                    'expires_at' => $now->copy()->addMinutes(10), 'receiver_account_id' => null,
                    'transaction_id' => null, 'paid_at' => null,
                    'created_at' => $now, 'updated_at' => $now,
                ];
                $locks[$me] = $lockAmount; // balance still includes it; available = balance - locked_balance
            }

            // --- One saved airtime number
            $beneficiaries[] = [
                'user_id' => $u['id'], 'type' => 'airtime', 'bank_id' => null, 'account_number' => null,
                'account_name' => null, 'mobile_network_id' => $networkIds[array_rand($networkIds)],
                'phone_number' => $u['phone'], 'nickname' => 'My line',
                'created_at' => $now, 'updated_at' => $now,
            ];

            // --- Cards: one physical + (50% of users) one virtual. FAKE numbers, DEMO ONLY, stored encrypted.
            $cardList = [[$i === 0 ? 'verve' : $pick(['verve', 'mastercard', 'visa']), false]];
            if (mt_rand(0, 1)) {
                $cardList[] = [$pick(['mastercard', 'visa']), true];
            }
            foreach ($cardList as [$network, $virtual]) {
                $fixed = $i === 0 && ! $virtual; // Usman's physical card is always the same
                $number = $fixed ? '5399834512344821' : $cardPrefixes[$network] . sprintf('%06d%06d', mt_rand(0, 999999), mt_rand(0, 999999));

                $cards[] = [
                    'user_id' => $u['id'], 'account_id' => $me, 'cardholder_name' => strtoupper($u['name']),
                    'card_network' => $network, 'is_virtual' => $virtual,
                    'card_number' => Crypt::encryptString($number), 'last_four' => substr($number, -4),
                    'cvv' => Crypt::encryptString($fixed ? '123' : sprintf('%03d', mt_rand(0, 999))),
                    'expiry_month' => $fixed ? 11 : mt_rand(1, 12), 'expiry_year' => $fixed ? 2029 : mt_rand(2027, 2030),
                    'pin' => $pin, 'status' => 'active',
                    'daily_limit' => $virtual ? 200000 : 500000, 'monthly_limit' => $virtual ? 1000000 : 5000000,
                    'online_enabled' => true, 'international_enabled' => $virtual, 'contactless_enabled' => ! $virtual,
                    'created_at' => $now, 'updated_at' => $now,
                ];
            }

            // --- Notifications: a welcome message + 4 random ones
            $notifications[] = [
                'user_id' => $u['id'], 'title' => 'Welcome to CloudVault', 'type' => 'general', 'is_read' => true,
                'message' => 'Your account is ready. Enjoy fast and secure banking.',
                'created_at' => $now->copy()->subDays(60), 'updated_at' => $now->copy()->subDays(60),
            ];
            for ($k = 0; $k < 4; $k++) {
                $t = $pick($notifTemplates);
                $date = $now->copy()->subDays(mt_rand(1, 30));
                $notifications[] = [
                    'user_id' => $u['id'], 'title' => $t[1], 'type' => $t[0], 'is_read' => (bool) mt_rand(0, 1),
                    'message' => $t[2], 'created_at' => $date, 'updated_at' => $date,
                ];
            }

            // --- Support chat: 1 to 2 question-and-answer pairs
            for ($k = 0, $n = mt_rand(1, 2); $k < $n; $k++) {
                $pair = $pick($supportPairs);
                $date = $now->copy()->subDays(mt_rand(1, 30))->setTime(mt_rand(8, 20), mt_rand(0, 50));
                $supportMessages[] = [
                    'user_id' => $u['id'], 'role' => 'user', 'message' => $pair[0],
                    'created_at' => $date, 'updated_at' => $date,
                ];
                $supportMessages[] = [
                    'user_id' => $u['id'], 'role' => 'assistant', 'message' => $pair[1],
                    'created_at' => $date->copy()->addMinute(), 'updated_at' => $date->copy()->addMinute(),
                ];
            }
        }

        /*
        |--------------------------------------------------------------------------
        | 7. SAVE THE TRANSACTIONS (oldest first) + their debit/credit entries
        |    - a failed transaction moves no money and has no entries
        |    - if the sender cannot afford it, the transaction is skipped
        |      (so no balance ever goes negative)
        |--------------------------------------------------------------------------
        */
        $entries = [];
        $counter = 0;

        $post = function (array $t) use (&$balances, &$entries, &$counter) {
            $status = $t['status'] ?? 'successful';
            $fee = $t['fee'] ?? 0;
            $when = $t['when'];

            // Skip if the sender does not have enough money
            if ($status === 'successful' && ! empty($t['sender']) && $balances[$t['sender']] < $t['amount'] + $fee) {
                return null;
            }

            $counter++;

            $transactionId = DB::table('transactions')->insertGetId([
                'reference'                => sprintf('TXN-%010d-CVB', 9824510000 + $counter),
                'idempotency_key'          => (string) Str::uuid(),
                'type'                     => $t['type'],
                'category'                 => $t['category'] ?? null,
                'channel'                  => $t['channel'] ?? null,
                'sender_account_id'        => $t['sender'] ?? null,
                'receiver_account_id'      => $t['receiver'] ?? null,
                'recipient_name'           => $t['recipient_name'] ?? null,
                'recipient_bank_name'      => $t['recipient_bank'] ?? null,
                'recipient_account_number' => $t['recipient_number'] ?? null,
                'amount'                   => $t['amount'],
                'fee'                      => $fee,
                'description'              => $t['description'] ?? null,
                'status'                   => $status,
                'failure_code'             => $t['failure_code'] ?? null,
                'mobile_network_id'        => $t['network_id'] ?? null,
                'data_plan_id'             => $t['plan_id'] ?? null,
                'phone_number'             => $t['phone'] ?? null,
                'meta'                     => isset($t['meta']) ? json_encode($t['meta']) : null,
                'completed_at'             => $status === 'successful' ? $when : null,
                'created_at'               => $when,
                'updated_at'               => $when,
            ]);

            if ($status === 'successful') {
                // The sender is debited the amount plus the fee
                if (! empty($t['sender'])) {
                    $debit = round($t['amount'] + $fee, 2);
                    $balances[$t['sender']] = round($balances[$t['sender']] - $debit, 2);
                    $entries[] = [
                        'transaction_id' => $transactionId, 'account_id' => $t['sender'], 'entry_type' => 'debit',
                        'amount' => $debit, 'balance_after' => $balances[$t['sender']],
                        'created_at' => $when, 'updated_at' => $when,
                    ];
                }

                // The receiver is credited the amount (no fee)
                if (! empty($t['receiver'])) {
                    $balances[$t['receiver']] = round($balances[$t['receiver']] + $t['amount'], 2);
                    $entries[] = [
                        'transaction_id' => $transactionId, 'account_id' => $t['receiver'], 'entry_type' => 'credit',
                        'amount' => $t['amount'], 'balance_after' => $balances[$t['receiver']],
                        'created_at' => $when, 'updated_at' => $when,
                    ];
                }
            }

            return $transactionId;
        };

        // Oldest first, so every running balance is correct
        usort($specs, fn ($a, $b) => $a['when']->getTimestamp() <=> $b['when']->getTimestamp());

        foreach ($specs as $spec) {
            $transactionId = $post($spec);

            // A paid QR transaction also creates its qr_payments record
            if ($transactionId && ! empty($spec['qr'])) {
                $qrPayments[] = [
                    'code' => Str::random(64), 'payer_account_id' => $spec['sender'], 'amount' => $spec['amount'],
                    'note' => 'QR payment', 'status' => 'paid',
                    'expires_at' => $spec['when']->copy()->addMinutes(10), 'receiver_account_id' => $spec['receiver'],
                    'transaction_id' => $transactionId, 'paid_at' => $spec['when'],
                    'created_at' => $spec['when']->copy()->subMinutes(2), 'updated_at' => $spec['when'],
                ];
            }
        }

        /*
        |--------------------------------------------------------------------------
        | 8. SAVE EVERYTHING ELSE + FINAL BALANCES
        |--------------------------------------------------------------------------
        */
        $flush('transaction_entries', $entries);
        $flush('beneficiaries', $beneficiaries);
        $flush('cards', $cards);
        $flush('qr_payments', $qrPayments);
        $flush('user_notifications', $notifications);
        $flush('support_messages', $supportMessages);

        // Write the final balance of every account
        foreach ($balances as $accountId => $balance) {
            DB::table('accounts')->where('id', $accountId)->update(['balance' => $balance]);
        }

        // Lock the money for active QR codes
        foreach ($locks as $accountId => $amount) {
            DB::table('accounts')->where('id', $accountId)->update(['locked_balance' => $amount]);
        }

        $this->command->info("CloudVault Bank seeded: {$userCount} users, " . DB::table('transactions')->count() . ' transactions.');
        $this->command->info('Login: usman.adams@example.com (or account 0123456789) / password, PIN 1234');
    }
}
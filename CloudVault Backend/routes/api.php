<?php

use App\Http\Controllers\Auth\FaceLoginController;
use App\Http\Controllers\Auth\FingerprintLoginController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\User\Home\RecentTransactionsController;
use App\Http\Controllers\User\Home\SummaryController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Auth\LogoutController;
use App\Http\Controllers\User\Security\BiometricStatusController;
use App\Http\Controllers\User\Security\FingerprintController;
use App\Http\Controllers\User\Security\BiometricTransactionController;
use App\Http\Controllers\User\Security\PinStatusController;
use App\Http\Controllers\User\Security\PinController;
use App\Http\Controllers\User\Security\PasswordController;
use App\Http\Controllers\User\Profile\ProfileController;
use App\Http\Controllers\User\Profile\ProfilePhotoController;
use App\Http\Controllers\User\Card\CardController;
use App\Http\Controllers\User\Card\CardDetailsController;
use App\Http\Controllers\User\Card\CardFreezeController;
use App\Http\Controllers\User\Card\CardLimitsController;
use App\Http\Controllers\User\Card\CardSettingsController;
use App\Http\Controllers\User\Card\CardRemoveController;
use App\Http\Controllers\User\Airtime\AirtimeOptionsController;
use App\Http\Controllers\User\Airtime\AirtimePurchaseController;
use App\Http\Controllers\User\Notification\NotificationController;
use App\Http\Controllers\User\Transaction\TransactionReceiptController;
use App\Http\Controllers\User\Push\PushTokenController;
use App\Http\Controllers\User\Savings\SavingsHistoryController;
use App\Http\Controllers\User\Savings\SavingsIndexController;
use App\Http\Controllers\User\Savings\SavingsShowController;
use App\Http\Controllers\User\Savings\SavingsStatusController;
use App\Http\Controllers\User\Savings\SavingsStoreController;
use App\Http\Controllers\User\Savings\SavingsWithdrawController;
use App\Http\Controllers\User\Transfer\QrController;
use App\Http\Controllers\User\Transfer\TransferController;
use App\Http\Controllers\User\Transaction\TransactionHistoryController;
use App\Http\Controllers\User\Transfer\BeneficiaryController;
use App\Http\Controllers\User\Support\SupportChatController;


Route::prefix('auth')->group(function () {
    // Email or account number + password
    Route::post('login', [LoginController::class, 'login'])->middleware('throttle:6,1');

    //logout 
    Route::post('logout', [LogoutController::class, 'logout'])->middleware(['auth:sanctum', 'abilities:access']);

    // Biometric token only
    Route::middleware(['auth:sanctum', 'abilities:biometric-login', 'throttle:10,1'])->group(function () {
        Route::post('fingerprint-login', [FingerprintLoginController::class, 'login']);
        Route::post('face-login', [FaceLoginController::class, 'login']);
    });
});


Route::middleware(['auth:sanctum', 'abilities:access'])->prefix('user')->group(function () {

    // Home Route
    Route::prefix('home')->group(function () {
        Route::get('summary', SummaryController::class);
        Route::get('recent-transactions', RecentTransactionsController::class);
    });


    // Security Route
    Route::prefix('security')->group(function () {
        Route::get('biometrics', BiometricStatusController::class);
        Route::post('fingerprint/enable', [FingerprintController::class, 'enable']);
        Route::post('fingerprint/disable', [FingerprintController::class, 'disable']);
        Route::post('biometric-transactions', [BiometricTransactionController::class, 'update']);
        Route::get('pin', PinStatusController::class);
        Route::post('pin', [PinController::class, 'store'])->middleware('throttle:6,1');
        Route::post('pin/reset', [PinController::class, 'reset'])->middleware('throttle:6,1');
        Route::post('password', [PasswordController::class, 'update'])->middleware('throttle:5,1');
    });

    //  Profile Route
    Route::prefix('profile')->group(function () {
        Route::get('/', ProfileController::class);
        Route::post('photo', [ProfilePhotoController::class, 'store'])->middleware('throttle:10,1');
        Route::delete('photo', [ProfilePhotoController::class, 'destroy']);
    });

    // Cards Route
    Route::prefix('cards')->group(function () {
        Route::get('/', [CardController::class, 'index']);
        Route::get('eligibility', [CardController::class, 'eligibility']);
        Route::post('/', [CardController::class, 'store'])->middleware('throttle:6,1');
        Route::post('{card}/details', CardDetailsController::class)->middleware('throttle:10,1');
        Route::post('{card}/freeze', CardFreezeController::class);
        Route::post('{card}/limits', CardLimitsController::class);
        Route::post('{card}/settings', CardSettingsController::class);
        Route::delete('{card}', CardRemoveController::class)->middleware('throttle:10,1');
    });


    // Airtime Route
    Route::prefix('airtime')->group(function () {
        Route::get('options', AirtimeOptionsController::class);
        Route::post('purchase', AirtimePurchaseController::class)->middleware('throttle:10,1');
    });

    // Notifications Route
    Route::prefix('notifications')->group(function () {
        Route::get('/', [NotificationController::class, 'index']);
        Route::post('read-all', [NotificationController::class, 'readAll']);
        Route::post('{notification}/read', [NotificationController::class, 'read']);
        Route::delete('{notification}', [NotificationController::class, 'destroy']);
    });

    // Savings Route
    Route::prefix('savings')->group(function () {
        Route::get('/', SavingsIndexController::class);
        Route::get('history', SavingsHistoryController::class);
        Route::post('/', SavingsStoreController::class)->middleware('throttle:10,1');
        Route::get('{plan}', SavingsShowController::class)->whereNumber('plan');
        Route::post('{plan}/withdraw', SavingsWithdrawController::class)->middleware('throttle:10,1');
        Route::post('{plan}/pause', [SavingsStatusController::class, 'pause']);
        Route::post('{plan}/resume', [SavingsStatusController::class, 'resume']);
        Route::post('{plan}/cancel', [SavingsStatusController::class, 'cancel'])->middleware('throttle:10,1');
    });
 
    Route::prefix('transfer')->group(function () {
        Route::get('options', [TransferController::class, 'options']);
        Route::post('lookup', [TransferController::class, 'lookup'])->middleware('throttle:30,1');
        Route::post('/', [TransferController::class, 'store'])->middleware('throttle:10,1');
            Route::get('beneficiaries', [BeneficiaryController::class, 'index']);
    Route::delete('beneficiaries/{beneficiary}', [BeneficiaryController::class, 'destroy']);
    });

    Route::prefix('qr')->group(function () {
        Route::post('generate', [QrController::class, 'generate'])->middleware('throttle:10,1');
        Route::post('resolve', [QrController::class, 'resolve'])->middleware('throttle:30,1');
        Route::post('claim', [QrController::class, 'claim'])->middleware('throttle:10,1');
        Route::get('{code}', [QrController::class, 'show']);
        Route::post('{code}/refresh', [QrController::class, 'refresh'])->middleware('throttle:10,1');
        Route::post('{code}/cancel', [QrController::class, 'cancel'])->middleware('throttle:10,1');
    });

    // All this uses the user prefix 
    Route::get('transactions/{transaction}/receipt', TransactionReceiptController::class);
    Route::get('transaction-history', TransactionHistoryController::class);
    Route::post('push-token', [PushTokenController::class, 'store']);
    Route::delete('push-token', [PushTokenController::class, 'destroy']);
    Route::get('/support/messages', [SupportChatController::class, 'index']);
    Route::post('/support/messages', [SupportChatController::class, 'store'])->middleware('throttle:20,1');


    
}); 

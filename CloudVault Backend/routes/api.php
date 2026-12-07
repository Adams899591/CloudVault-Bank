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

// // Every other screen's API goes here (normal token only)
// Route::middleware(['auth:sanctum', 'abilities:access'])->group(function () {
//     // Route::get('/home', ...);
// });


Route::middleware(['auth:sanctum', 'abilities:access'])->prefix('user')->group(function () {

    // Home
    Route::prefix('home')->group(function () {
        Route::get('summary', SummaryController::class);
        Route::get('recent-transactions', RecentTransactionsController::class);
    });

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

    Route::prefix('profile')->group(function () {
        Route::get('/', ProfileController::class);
        Route::post('photo', [ProfilePhotoController::class, 'store'])->middleware('throttle:10,1');
        Route::delete('photo', [ProfilePhotoController::class, 'destroy']);
    });
}); 

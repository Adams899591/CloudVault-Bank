//Note: =========>   run this update(something can still be cahage on it) on laravel terminal so the user can see the push notification imedaitely

// 1. start up laravel thinker =======>       php artisan tinker       php artisan schedule:work
// 2.     \App\Models\SavingsPlan::where('title', 'Rent')->where('status', 'active')->update(['next_run_at' => now()]);  
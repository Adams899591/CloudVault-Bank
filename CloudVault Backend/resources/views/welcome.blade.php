<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="ie=edge">
    <title>CloudVault Bank — Modern Digital Banking</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
     {{-- Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass --}}
</head>
<body class="bg-slate-950 text-slate-100 antialiased">

    {{-- Navbar --}}
    <header class="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur sticky top-0 z-50">
        <div class="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <a href="/" class="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white">
                <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950 font-black">
                    CV
                </span>
                CloudVault Bank
            </a>

            <nav class="hidden items-center gap-8 text-sm text-slate-300 md:flex">
                <a href="#features" class="transition hover:text-white">Features</a>
                <a href="#security" class="transition hover:text-white">Security</a>
                <a href="#stats" class="transition hover:text-white">Overview</a>
            </nav>

            <div class="flex items-center gap-3">
                <a href="" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white">
                    Log in
                </a>
                <a href="/register" class="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400">
                    Get Started
                </a>
            </div>
        </div>
    </header>

    {{-- Hero --}}
    <main>
        <section class="mx-auto max-w-6xl px-6 py-20 text-center md:py-28">
            <div class="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-medium text-emerald-300">
                Digital Banking &bull; Multi-Card &bull; QR Payments
            </div>

            <h1 class="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl">
                Smart Banking Built for <span class="text-emerald-400">Speed &amp; Security</span>
            </h1>

            <p class="mx-auto mt-6 max-w-2xl text-base text-slate-400 sm:text-lg">
                Manage accounts, track live balances, pay instantly via QR codes, and control your virtual cards from one unified platform.
            </p>

            <div class="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <a href="/register" class="w-full rounded-xl bg-emerald-500 px-7 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 sm:w-auto">
                    Create Free Account
                </a>
                <a href="/login" class="w-full rounded-xl border border-slate-700 bg-slate-900 px-7 py-3.5 text-sm font-semibold text-white transition hover:border-slate-500 sm:w-auto">
                    Sign In to Dashboard
                </a>
            </div>
        </section>

        {{-- Stats --}}
        <section id="stats" class="border-y border-slate-800/80 bg-slate-900/50">
            <div class="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-6 py-12 md:grid-cols-4">
                <div class="rounded-xl border border-slate-800 bg-slate-950/60 p-5 text-center">
                    <p class="text-2xl font-bold text-white md:text-3xl">{{ $totalUsers ?? '12,480+' }}</p>
                    <p class="mt-1 text-xs font-medium uppercase tracking-wider text-slate-400">Total Users</p>
                </div>
                <div class="rounded-xl border border-slate-800 bg-slate-950/60 p-5 text-center">
                    <p class="text-2xl font-bold text-emerald-400 md:text-3xl">99.9%</p>
                    <p class="mt-1 text-xs font-medium uppercase tracking-wider text-slate-400">Uptime</p>
                </div>
                <div class="rounded-xl border border-slate-800 bg-slate-950/60 p-5 text-center">
                    <p class="text-2xl font-bold text-white md:text-3xl">Instant</p>
                    <p class="mt-1 text-xs font-medium uppercase tracking-wider text-slate-400">QR Transfers</p>
                </div>
                <div class="rounded-xl border border-slate-800 bg-slate-950/60 p-5 text-center">
                    <p class="text-2xl font-bold text-white md:text-3xl">256-bit</p>
                    <p class="mt-1 text-xs font-medium uppercase tracking-wider text-slate-400">Encryption</p>
                </div>
            </div>
        </section>

        {{-- Features --}}
        <section id="features" class="mx-auto max-w-6xl px-6 py-20">
            <div class="mb-12 text-center">
                <h2 class="text-3xl font-bold text-white">Everything you need in one vault</h2>
                <p class="mt-3 text-slate-400">Built for everyday transactions on web and mobile.</p>
            </div>

            <div class="grid gap-6 md:grid-cols-3">
                <div class="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                    <h3 class="text-lg font-semibold text-white">Multi-Card Management</h3>
                    <p class="mt-2 text-sm text-slate-400">
                        Issue, freeze, or manage multiple virtual cards directly from your dashboard with full spending visibility.
                    </p>
                </div>

                <div class="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                    <h3 class="text-lg font-semibold text-white">QR-Code Payments</h3>
                    <p class="mt-2 text-sm text-slate-400">
                        Send and receive transfers in seconds by scanning a secure QR code—no manual account entry required.
                    </p>
                </div>

                <div id="security" class="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                    <h3 class="text-lg font-semibold text-white">Biometric &amp; Token Security</h3>
                    <p class="mt-2 text-sm text-slate-400">
                        Protected sessions, secure storage, and encrypted transactions keep your account safe on every device.
                    </p>
                </div>
            </div>
        </section>
    </main>

    {{-- Footer --}}
    <footer class="border-t border-slate-800/80 bg-slate-950">
        <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-slate-500 sm:flex-row">
            <p>&copy; {{ date('Y') }} CloudVault Bank. All rights reserved.</p>
            <div class="flex gap-6">
                <a href="#" class="transition hover:text-slate-300">Privacy</a>
                <a href="#" class="transition hover:text-slate-300">Terms</a>
                <a href="#" class="transition hover:text-slate-300">Support</a>
            </div>
        </div>
    </footer>

</body>
</html>

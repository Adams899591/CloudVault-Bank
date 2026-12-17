<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class PushNotifier
{
    private const URL = 'https://exp.host/--/api/v2/push/send';

    /**
     * Sends one push to the user's phone. It never throws: a failed push must
     * not break a purchase or a deposit.
     */
    public static function send(User $user, string $title, string $body, array $data = []): void
    {
        $token = $user->push_token;

        if (! $token || ! str_starts_with($token, 'ExponentPushToken')) {
            return;
        }

        try {
            $response = Http::timeout(8)
                ->acceptJson()
                ->asJson()
                ->post(self::URL, [
                    'to' => $token,
                    'title' => $title,
                    'body' => $body,
                    'data' => $data,
                    'sound' => 'default',
                    'channelId' => 'default',
                    'priority' => 'high',
                ]);

            $result = $response->json('data');

            // the app was deleted or the token is old: forget it
            if (($result['status'] ?? null) === 'error'
                && ($result['details']['error'] ?? null) === 'DeviceNotRegistered') {
                $user->forceFill(['push_token' => null])->save();
            } elseif (($result['status'] ?? null) === 'error') {
                Log::warning('Push failed', ['user' => $user->id, 'result' => $result]);
            }
        } catch (\Throwable $e) {
            Log::warning('Push error: '.$e->getMessage(), ['user' => $user->id]);
        }
    }
}
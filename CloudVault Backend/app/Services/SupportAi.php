<?php

namespace App\Services;

use App\Models\Account;
use App\Models\SupportMessage;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

class SupportAi
{
    private const RULES = <<<TXT
You are the CloudVault Bank customer support assistant, chatting inside the bank's mobile app.

Style: short, warm, plain English. Usually 1 to 4 sentences. No markdown headings.

Strict rules:
- NEVER ask for, accept or repeat a PIN, password, OTP, card number, CVV or full BVN. If the customer shares one, tell them to never share it and not to send it again.
- You cannot move money, reverse a transaction, unlock accounts, change limits or change any account detail. Never say or imply that you did. You can only explain, guide and look at the transaction details given to you.
- For disputes, missing money, fraud, a locked account or anything you cannot resolve, tell the customer to contact CloudVault support through the official channels and to keep their transaction reference.
- Only use the transaction details provided below. If none are provided, ask for the transaction reference. Never invent a status, amount, date or reason.
- If a picture is sent, describe what you see that matters (for example an error message or a receipt) and help from that. Do not guess details that are not visible.
- Stay on banking and the CloudVault app. Politely decline other topics.
TXT;

    public function reply(User $user, string $text, ?string $imagePath, int $currentMessageId): string
    {
        $key = config('services.gemini.key');

        if (! $key) {
            return $this->fake($text, $imagePath);
        }

        $contents = $this->history($user, $currentMessageId);

        $parts = [];
        $text = trim($text);
        if ($text !== '') {
            $parts[] = ['text' => $text];
        }

        if ($imagePath && Storage::disk('public')->exists($imagePath)) {
            $parts[] = ['inline_data' => [
                'mime_type' => Storage::disk('public')->mimeType($imagePath) ?: 'image/jpeg',
                'data'      => base64_encode(Storage::disk('public')->get($imagePath)),
            ]];
            if ($text === '') {
                $parts[] = ['text' => 'I sent a picture.'];
            }
        }

        $contents[] = ['role' => 'user', 'parts' => $parts];

        $system = self::RULES;
        $found = $this->lookupTransactions($user, $text);
        if ($found !== '') {
            $system .= "\n\nTransaction details found for this customer (trusted, from the bank's records):\n" . $found;
        }

        $model = config('services.gemini.model', 'gemini-3.5-flash-lite');

        $response = Http::withHeaders(['x-goog-api-key' => $key])
            ->timeout(40)
            ->post("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent", [
                'system_instruction' => ['parts' => [['text' => $system]]],
                'contents'           => $contents,
            ]);

        $response->throw();

        $reply = trim((string) $response->json('candidates.0.content.parts.0.text'));

        if ($reply === '') {
            throw new \RuntimeException('Empty AI reply');
        }

        return $reply;
    }

    /** Last few messages before the new one, as Gemini "contents". */
    private function history(User $user, int $currentMessageId): array
    {
        $rows = SupportMessage::where('user_id', $user->id)
            ->where('id', '<', $currentMessageId)
            ->orderByDesc('id')
            ->limit(10)
            ->get()
            ->reverse();

        $contents = [];
        foreach ($rows as $row) {
            $role = $row->role === 'assistant' ? 'model' : 'user';
            $text = trim((string) $row->message);
            if ($text === '' && $row->image_path) {
                $text = '[picture sent]';
            }
            if ($text === '') {
                continue;
            }

            $last = count($contents) - 1;
            if ($last >= 0 && $contents[$last]['role'] === $role) {
                $contents[$last]['parts'][0]['text'] .= "\n" . $text;
            } else {
                $contents[] = ['role' => $role, 'parts' => [['text' => $text]]];
            }
        }

        // Gemini wants the conversation to start with the customer.
        while ($contents && $contents[0]['role'] !== 'user') {
            array_shift($contents);
        }

        // The new user message follows, so drop a dangling user turn at the end.
        if ($contents && end($contents)['role'] === 'user') {
            array_pop($contents);
        }

        return $contents;
    }

    /** Finds the customer's own transactions whose reference appears in the message. */
    private function lookupTransactions(User $user, string $text): string
    {
        if ($text === '' || ! preg_match_all('/[A-Za-z0-9\-]{8,40}/', $text, $m)) {
            return '';
        }

        $accountIds = Account::where('user_id', $user->id)->pluck('id');

        $txs = Transaction::whereIn('reference', array_unique($m[0]))
            ->where(function ($q) use ($accountIds) {
                $q->whereIn('sender_account_id', $accountIds)
                    ->orWhereIn('receiver_account_id', $accountIds);
            })
            ->limit(3)
            ->get();

        $lines = [];
        foreach ($txs as $t) {
            $lines[] = sprintf(
                'Reference %s | %s | status: %s | amount: NGN %s | fee: NGN %s | to: %s %s | date: %s',
                $t->reference,
                $t->category ?: $t->type,
                $t->status,
                number_format((float) $t->amount, 2),
                number_format((float) $t->fee, 2),
                $t->recipient_name ?: '-',
                $t->recipient_bank_name ? '(' . $t->recipient_bank_name . ')' : '',
                $t->created_at?->timezone('Africa/Lagos')->format('d M Y, g:i A')
            );
        }

        return implode("\n", $lines);
    }

    /** Used when no GEMINI_API_KEY is set, so the whole chat can be tested. */
    private function fake(string $text, ?string $imagePath): string
    {
        if ($imagePath) {
            return "Thanks, I can see your picture. (Test mode) Please tell me what you need help with and share the transaction reference.";
        }

        return "Hello! (Test mode) I can help with your transfers, airtime and account questions. Please share your transaction reference if you have one.";
    }
}
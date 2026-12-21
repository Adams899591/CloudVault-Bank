<?php

namespace App\Http\Controllers\User\Support;

use App\Http\Controllers\Controller;
use App\Models\SupportMessage;
use App\Services\SupportAi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class SupportChatController extends Controller
{
    /** GET /user/support/messages?before=ID  (newest 30, oldest first) */
    public function index(Request $request)
    {
        $query = SupportMessage::where('user_id', $request->user()->id);

        if ($request->filled('before')) {
            $query->where('id', '<', (int) $request->query('before'));
        }

        $rows = $query->orderByDesc('id')->limit(31)->get();
        $hasMore = $rows->count() > 30;

        $messages = $rows->take(30)->reverse()->values()->map->toApi();

        return response()->json([
            'messages' => $messages,
            'has_more' => $hasMore,
        ]);
    }

    /** POST /user/support/messages  (multipart: message?, image?) */
    public function store(Request $request, SupportAi $ai)
    {
        $data = $request->validate([
            'message' => ['nullable', 'string', 'max:2000'],
            'image'   => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $text = trim((string) ($data['message'] ?? ''));

        if ($text === '' && ! $request->hasFile('image')) {
            return response()->json(['message' => 'Type a message or attach a picture.'], 422);
        }

        $user = $request->user();

        $path = $request->hasFile('image')
            ? $request->file('image')->store('support/' . $user->id, 'public')
            : null;

        $userMessage = SupportMessage::create([
            'user_id'    => $user->id,
            'role'       => 'user',
            'message'    => $text !== '' ? $text : null,
            'image_path' => $path,
        ]);

        try {
            $reply = $ai->reply($user, $text, $path, $userMessage->id);
        } catch (\Throwable $e) {
            Log::error('Support AI failed: ' . $e->getMessage());
            $reply = "Sorry, I'm having trouble replying right now. Please try again in a moment.";
        }

        $assistant = SupportMessage::create([
            'user_id' => $user->id,
            'role'    => 'assistant',
            'message' => $reply,
        ]);

        return response()->json([
            'user'      => $userMessage->toApi(),
            'assistant' => $assistant->toApi(),
        ]);
    }
}

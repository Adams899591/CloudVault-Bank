<?php

namespace App\Http\Controllers\User\Notification;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $page = $user->userNotifications()->latest('id')->paginate(20);

        return response()->json([
            'notifications' => $page->getCollection()->map->toApi()->values(),
            'unread_count' => $user->userNotifications()->where('is_read', false)->count(),
            'next_page' => $page->hasMorePages() ? $page->currentPage() + 1 : null,
        ]);
    }

    public function read(Request $request, int $notification): JsonResponse
    {
        $request->user()->userNotifications()->findOrFail($notification)->update(['is_read' => true]);

        return response()->json(['ok' => true]);
    }

    public function readAll(Request $request): JsonResponse
    {
        $request->user()->userNotifications()->where('is_read', false)->update(['is_read' => true]);

        return response()->json(['ok' => true]);
    }


    /** Deletes the notification for good. Only the owner can delete it. */
    public function destroy(Request $request, int $notification): JsonResponse
    {
        $request->user()->userNotifications()->findOrFail($notification)->delete();

        return response()->json(['ok' => true]);
    }
}
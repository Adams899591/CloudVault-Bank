<?php

namespace App\Http\Controllers\User\Transaction;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Transaction;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class TransactionHistoryController extends Controller
{
    /** The kinds of transaction that have a receipt screen. */
    private const CATEGORIES = ['transfer', 'qr_transfer', 'airtime', 'data'];

    private const PER_PAGE = 20;

    public function __invoke(Request $request): JsonResponse
    {
        $data = $request->validate([
            'filter' => ['nullable', 'in:all,credit,debit,transfer,bills'],
            'q' => ['nullable', 'string', 'max:60'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        // every account the user owns (the transaction itself has no user_id)
        $ids = Account::where('user_id', $request->user()->id)->pluck('id');

        $filter = $data['filter'] ?? 'all';
        $search = trim((string) ($data['q'] ?? ''));

        $query = $this->base($ids);

        match ($filter) {
            'credit' => $query->whereIn('receiver_account_id', $ids),
            'debit' => $query->whereIn('sender_account_id', $ids),
            'transfer' => $query->whereIn('category', ['transfer', 'qr_transfer']),
            'bills' => $query->whereIn('category', ['airtime', 'data']),
            default => null,
        };

        if ($search !== '') {
            $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search).'%';

            $query->where(function (Builder $q) use ($like) {
                $q->where('recipient_name', 'like', $like)
                    ->orWhere('description', 'like', $like)
                    ->orWhere('reference', 'like', $like)
                    ->orWhere('phone_number', 'like', $like)
                    ->orWhere('recipient_account_number', 'like', $like)
                    ->orWhereHas('senderAccount', fn (Builder $a) => $a->where('account_name', 'like', $like));
            });
        }

        $page = $query
            ->with(['senderAccount', 'mobileNetwork', 'dataPlan'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->simplePaginate(self::PER_PAGE);

        return response()->json([
            'data' => $page->getCollection()->map(fn (Transaction $t) => $this->row($t, $ids))->values(),
            'has_more' => $page->hasMorePages(),
            'totals' => $page->currentPage() === 1 ? $this->totals($ids) : null,
        ]);
    }

    /** All the user's transactions that have a receipt. */
    private function base(Collection $ids): Builder
    {
        return Transaction::query()
            ->whereIn('category', self::CATEGORIES)
            ->where(fn (Builder $q) => $q->whereIn('sender_account_id', $ids)->orWhereIn('receiver_account_id', $ids));
    }

    /** Money in and out this month (completed only). The filter and search do not change it. */
    private function totals(Collection $ids): array
    {
        $lagos = now('Africa/Lagos');
        $from = $lagos->copy()->startOfMonth()->setTimezone(config('app.timezone'));

        $base = $this->base($ids)->where('status', 'completed')->where('created_at', '>=', $from);

        $in = (clone $base)->whereIn('receiver_account_id', $ids)->sum('amount');

        $out = (clone $base)->whereIn('sender_account_id', $ids);
        $outTotal = (clone $out)->sum('amount') + (clone $out)->sum('fee');

        return [
            'label' => $lagos->format('F Y'),
            'inflow' => round((float) $in, 2),
            'outflow' => round((float) $outTotal, 2),
        ];
    }

    /** One line of the list. */
    private function row(Transaction $t, Collection $ids): array
    {
        $debit = $ids->contains($t->sender_account_id);
        $amount = (float) $t->amount;
        $fee = (float) $t->fee;
        $narration = $t->meta['narration'] ?? null;
        $phone = preg_replace('/^(\d{4})(\d{3})(\d{4})$/', '$1 $2 $3', (string) $t->phone_number);
        $network = $t->mobileNetwork?->name;

        if ($t->category === 'airtime') {
            $label = 'Airtime';
            $title = trim(($network ?? '').' Airtime');
            $subtitle = $phone;
        } elseif ($t->category === 'data') {
            $label = 'Data';
            $title = trim(($network ?? '').' '.($t->dataPlan?->label() ?? 'Data'));
            $subtitle = $phone;
        } else {
            $label = $t->category === 'qr_transfer' ? 'QR Transfer' : 'Transfer';
            $title = $debit ? $t->recipient_name : strtoupper((string) $t->senderAccount?->account_name);
            $subtitle = $narration ?: ($debit ? $t->recipient_bank_name : 'Money received');
        }

        return [
            'id' => $t->id,
            'reference' => $t->reference,
            'direction' => $debit ? 'debit' : 'credit',
            'category' => $t->category,
            'label' => $label,
            'title' => $title,
            'subtitle' => $subtitle,
            'amount' => $debit ? round($amount + $fee, 2) : $amount,
            'status' => $t->status,
            'created_at' => $t->created_at?->toIso8601String(),
        ];
    }
}

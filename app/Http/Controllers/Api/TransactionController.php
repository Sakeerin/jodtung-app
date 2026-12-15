<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTransactionRequest;
use App\Http\Requests\UpdateTransactionRequest;
use App\Models\Group;
use App\Models\Transaction;
use App\Services\TransactionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TransactionController extends Controller
{
    public function __construct(
        private TransactionService $transactionService
    ) {}

    /**
     * List transactions with filters.
     */
    public function index(Request $request): JsonResponse
    {
        $resolved = $this->resolveAuthorizedGroup($request);
        if ($resolved instanceof JsonResponse) {
            return $resolved;
        }

        $user = $request->user();

        $filters = $request->only([
            'period', 'type', 'category_id',
            'start_date', 'end_date', 'per_page',
        ]);

        if ($resolved === null) {
            $transactions = $this->transactionService->getFilteredTransactions($user, $filters);

            return response()->json($transactions);
        }

        $transactions = $this->getGroupFilteredTransactions($resolved, $filters);

        return response()->json($transactions);
    }

    /**
     * Create a new transaction.
     */
    public function store(StoreTransactionRequest $request): JsonResponse
    {
        $resolved = $this->resolveAuthorizedGroup($request);
        if ($resolved instanceof JsonResponse) {
            return $resolved;
        }

        $user = $request->user();
        $data = $request->validated();
        $data['source'] = 'web';
        $data['group_id'] = $resolved?->id;

        $result = $this->transactionService->create($user, $data);

        return response()->json([
            'message' => 'บันทึกรายการสำเร็จ',
            'transaction' => $result['transaction'],
            'todayBalance' => $result['todayBalance'],
        ], 201);
    }

    /**
     * Get a single transaction.
     */
    public function show(Request $request, Transaction $transaction): JsonResponse
    {
        // Ensure the user owns this transaction
        if ($transaction->user_id !== $request->user()->id) {
            return response()->json(['error' => 'ไม่มีสิทธิ์เข้าถึง'], 403);
        }

        $transaction->load('category');

        return response()->json($transaction);
    }

    /**
     * Update a transaction.
     */
    public function update(UpdateTransactionRequest $request, Transaction $transaction): JsonResponse
    {
        // Ensure the user owns this transaction
        if ($transaction->user_id !== $request->user()->id) {
            return response()->json(['error' => 'ไม่มีสิทธิ์เข้าถึง'], 403);
        }

        $updated = $this->transactionService->update($transaction, $request->validated());

        return response()->json([
            'message' => 'แก้ไขรายการสำเร็จ',
            'transaction' => $updated,
        ]);
    }

    /**
     * Delete a transaction.
     */
    public function destroy(Request $request, Transaction $transaction): JsonResponse
    {
        // Ensure the user owns this transaction
        if ($transaction->user_id !== $request->user()->id) {
            return response()->json(['error' => 'ไม่มีสิทธิ์เข้าถึง'], 403);
        }

        $this->transactionService->delete($transaction);

        return response()->json([
            'message' => 'ลบรายการสำเร็จ',
        ]);
    }

    /**
     * Resolve optional group_id only if the authenticated user is a member.
     */
    private function resolveAuthorizedGroup(Request $request): Group|JsonResponse|null
    {
        if (!$request->filled('group_id')) {
            return null;
        }

        $groupId = $request->integer('group_id');
        $group = $request->user()
            ->groups()
            ->where('groups.id', $groupId)
            ->where('groups.is_active', true)
            ->first();

        if (!$group) {
            return response()->json([
                'success' => false,
                'message' => 'คุณไม่มีสิทธิ์เข้าถึงกลุ่มนี้',
            ], 403);
        }

        return $group;
    }

    /**
     * Query paginated transactions scoped to an authorized group.
     */
    private function getGroupFilteredTransactions(Group $group, array $filters)
    {
        $query = Transaction::where('group_id', $group->id)
            ->with('category');

        if (!empty($filters['period'])) {
            $dateRange = match ($filters['period']) {
                'summary_today' => [today()->startOfDay(), today()->endOfDay()],
                'summary_week' => [now()->startOfWeek(), now()->endOfWeek()],
                'summary_month' => [now()->startOfMonth(), now()->endOfMonth()],
                default => null,
            };
            if ($dateRange) {
                $query->whereBetween('transaction_date', $dateRange);
            }
        }

        if (!empty($filters['type'])) {
            $query->where('type', $filters['type']);
        }

        if (!empty($filters['category_id'])) {
            $query->where('category_id', $filters['category_id']);
        }

        if (!empty($filters['start_date'])) {
            $query->whereDate('transaction_date', '>=', $filters['start_date']);
        }
        if (!empty($filters['end_date'])) {
            $query->whereDate('transaction_date', '<=', $filters['end_date']);
        }

        return $query->orderBy('transaction_date', 'desc')
            ->orderBy('created_at', 'desc')
            ->paginate(min((int) ($filters['per_page'] ?? 20), 100));
    }
}

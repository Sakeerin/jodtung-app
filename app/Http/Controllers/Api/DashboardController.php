<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Group;
use App\Services\TransactionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(
        private TransactionService $transactionService
    ) {}

    /**
     * Get dashboard summary (income/expense/balance).
     */
    public function summary(Request $request): JsonResponse
    {
        $resolved = $this->resolveAuthorizedGroup($request);
        if ($resolved instanceof JsonResponse) {
            return $resolved;
        }

        $user = $request->user();
        $period = $request->get('period', 'summary_month');

        $summary = $this->transactionService->getSummary($user, $period, $resolved?->id);

        return response()->json($summary);
    }

    /**
     * Get chart data (category breakdown for donut chart).
     */
    public function chart(Request $request): JsonResponse
    {
        $resolved = $this->resolveAuthorizedGroup($request);
        if ($resolved instanceof JsonResponse) {
            return $resolved;
        }

        $user = $request->user();
        $period = $request->get('period', 'summary_month');

        $stats = $this->transactionService->getStatsByCategory($user, $period, $resolved?->id);

        return response()->json($stats);
    }

    /**
     * Get recent transactions.
     */
    public function recent(Request $request): JsonResponse
    {
        $resolved = $this->resolveAuthorizedGroup($request);
        if ($resolved instanceof JsonResponse) {
            return $resolved;
        }

        $user = $request->user();
        $limit = $request->integer('limit', 10);

        $transactions = $this->transactionService->getRecent($user, $resolved?->id, min($limit, 50));

        return response()->json($transactions);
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
}

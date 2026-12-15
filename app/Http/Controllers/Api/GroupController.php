<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GroupController extends Controller
{
    /**
     * List active LINE groups that the authenticated user belongs to.
     */
    public function index(Request $request): JsonResponse
    {
        $groups = $request->user()
            ->groups()
            ->where('groups.is_active', true)
            ->orderBy('groups.name')
            ->get(['groups.id', 'groups.name', 'groups.line_group_id'])
            ->map(fn ($group) => [
                'id' => $group->id,
                'name' => $group->name,
                'line_group_id' => $group->line_group_id,
            ]);

        return response()->json([
            'success' => true,
            'data' => $groups,
        ]);
    }
}

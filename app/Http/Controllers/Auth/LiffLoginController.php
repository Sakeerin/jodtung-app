<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\LineConnection;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class LiffLoginController extends Controller
{
    /**
     * Authenticate or register a user via LINE LIFF ID token.
     */
    public function login(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'id_token' => ['required', 'string'],
        ], [
            'id_token.required' => 'กรุณาระบุ LINE ID Token',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'ข้อมูลไม่ถูกต้อง',
                'errors' => $validator->errors(),
            ], 422);
        }

        $channelId = config('services.line.login_channel_id');

        if (empty($channelId)) {
            return response()->json([
                'success' => false,
                'message' => 'ระบบ LINE Login (LIFF) ยังไม่ได้ตั้งค่า',
            ], 503);
        }

        $response = Http::asForm()
            ->timeout(10)
            ->post('https://api.line.me/oauth2/v2.1/verify', [
                'id_token' => $request->input('id_token'),
                'client_id' => $channelId,
            ]);

        $payload = $response->json();
        $lineUserId = is_array($payload) ? ($payload['sub'] ?? null) : null;

        if ($response->failed() || empty($lineUserId)) {
            return response()->json([
                'success' => false,
                'message' => 'ไม่สามารถยืนยันตัวตนจาก LINE ได้ กรุณาลองใหม่',
            ], 401);
        }

        $displayName = $payload['name'] ?? null;
        $picture = $payload['picture'] ?? null;

        $user = DB::transaction(function () use ($lineUserId, $displayName, $picture) {
            $connection = LineConnection::where('line_user_id', $lineUserId)
                ->where('is_connected', true)
                ->first();

            $user = $connection?->user ?? User::where('line_user_id', $lineUserId)->first();

            if ($user) {
                $updates = [];
                if (!empty($picture) && empty($user->avatar_url)) {
                    $updates['avatar_url'] = $picture;
                }
                if (!empty($displayName) && empty($user->name)) {
                    $updates['name'] = $displayName;
                }
                if (!empty($updates)) {
                    $user->update($updates);
                }

                if (!$connection) {
                    $this->ensureLineConnection($user, $lineUserId);
                }

                return $user;
            }

            $user = User::create([
                'name' => $displayName ?: 'ผู้ใช้ LINE',
                'email' => 'line_' . substr(hash('sha256', $lineUserId), 0, 16) . '@line.jodtung.local',
                'line_user_id' => $lineUserId,
                'avatar_url' => $picture,
                'password' => Str::random(32),
            ]);

            $this->ensureLineConnection($user, $lineUserId);

            return $user;
        });

        $token = $user->createToken('liff-login')->plainTextToken;

        return response()->json([
            'success' => true,
            'data' => [
                'token' => $token,
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'avatar_url' => $user->avatar_url,
                    'has_line_connection' => true,
                ],
            ],
        ]);
    }

    /**
     * Create or update the user's LINE connection record.
     */
    private function ensureLineConnection(User $user, string $lineUserId): void
    {
        $connection = LineConnection::firstOrNew(['line_user_id' => $lineUserId]);
        $connection->user_id = $user->id;
        $connection->is_connected = true;
        $connection->connected_at = now();

        if (empty($connection->connection_code)) {
            $connection->connection_code = LineConnection::generateCode();
        }

        $connection->save();
    }
}

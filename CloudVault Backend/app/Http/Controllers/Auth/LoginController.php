<?php
namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AuthPayload;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class LoginController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'identifier' => ['required', 'string', 'max:255'],
            'password'   => ['required', 'string'],
        ]);

        $user = $this->findUser(trim($data['identifier']));

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Incorrect email, account number or password.'], 401);
        }

        if ($user->status !== 'active') {
            return response()->json(['message' => 'This account is not active. Please contact support.'], 403);
        }

        // withBiometric = true: also hand the phone its biometric token
        // return response()->json(AuthPayload::make($user, true));
        return response()->json(AuthPayload::make($user));
    }

    // Email, or account number (looked up in the accounts table)
    private function findUser(string $identifier): ?User
    {
        if (filter_var($identifier, FILTER_VALIDATE_EMAIL)) {
            return User::where('email', $identifier)->first();
        }

        $userId = DB::table('accounts')->where('account_number', $identifier)->value('user_id');

        return $userId ? User::find($userId) : null;
    }
}
<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\JwtService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

// Inscription (US03), connexion (US04) et vérification du token.
class AuthController extends Controller
{
    public function __construct(private JwtService $jwt)
    {
    }

    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:8', 'max:72'],
        ]);

        $email = $this->normalize($data['email']);

        if (User::where('email', $email)->exists()) {
            return response()->json(['message' => 'Cet email est déjà utilisé'], 409);
        }

        $user = User::create([
            'email' => $email,
            'password' => Hash::make($data['password']),
        ]);

        return $this->authResponse($user->email, 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $this->normalize($data['email']))->first();

        // Même message que l'email existe ou non, pour ne pas révéler les comptes
        if ($user === null || ! Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Email ou mot de passe incorrect'], 401);
        }

        return $this->authResponse($user->email, 200);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['email' => $request->attributes->get('auth_email')]);
    }

    private function authResponse(string $email, int $status): JsonResponse
    {
        $token = $this->jwt->generate($email);

        return response()
            ->json(['token' => $token, 'email' => $email], $status)
            // Cookie HttpOnly : le script de la page ne peut pas le lire
            ->cookie('datashare_token', $token, 60 * 24, '/', null, false, true, false, 'Lax');
    }

    private function normalize(string $email): string
    {
        return strtolower(trim($email));
    }
}
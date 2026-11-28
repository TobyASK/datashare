<?php

namespace App\Http\Middleware;

use App\Services\JwtService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// Vérifie le token JWT envoyé dans "Authorization: Bearer" ou dans le cookie datashare_token.
class AuthenticateJwt
{
    public function __construct(private JwtService $jwt)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->bearerToken() ?? $request->cookie('datashare_token');
        $email = $token !== null ? $this->jwt->validate($token) : null;

        if ($email === null) {
            return response()->json(['message' => 'Non authentifié'], 401);
        }

        $request->attributes->set('auth_email', $email);

        return $next($request);
    }
}
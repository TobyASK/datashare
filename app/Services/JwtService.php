<?php

namespace App\Services;

use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use RuntimeException;
use Throwable;

// Crée et vérifie les tokens JWT signés en HS256.
class JwtService
{
    private string $secret;

    private int $ttlMinutes;

    public function __construct()
    {
        $this->secret = (string) config('jwt.secret');
        $this->ttlMinutes = (int) config('jwt.ttl_minutes');

        if (strlen($this->secret) < 32) {
            throw new RuntimeException('JWT_SECRET doit faire au moins 32 caractères.');
        }
    }

    public function generate(string $email): string
    {
        $now = time();

        return JWT::encode([
            'sub' => $email,
            'iat' => $now,
            'exp' => $now + $this->ttlMinutes * 60,
        ], $this->secret, 'HS256');
    }

    // Renvoie l'email contenu dans le token, ou null si le token est falsifié, expiré ou mal formé.
    public function validate(string $token): ?string
    {
        try {
            $payload = JWT::decode($token, new Key($this->secret, 'HS256'));

            return isset($payload->sub) ? (string) $payload->sub : null;
        } catch (Throwable) {
            return null;
        }
    }
}
<?php

namespace App\Http\Controllers;

use App\Models\StoredFile;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

// Liens publics (US02) : accessibles sans compte, protégés par le jeton du lien.
class ShareController extends Controller
{
    public function info(string $token): JsonResponse
    {
        $file = $this->findValid($token);

        if ($file instanceof JsonResponse) {
            return $file;
        }

        return response()->json([
            'originalName' => $file->original_name,
            'sizeBytes' => $file->size_bytes,
            'contentType' => $file->content_type,
            'expiresAt' => $file->expires_at->toIso8601String(),
        ]);
    }

    public function download(string $token): Response|JsonResponse
    {
        $file = $this->findValid($token);

        if ($file instanceof JsonResponse) {
            return $file;
        }

        // Téléchargement forcé : le navigateur enregistre le fichier au lieu de l'afficher
        return Storage::disk('uploads')->download(
            $file->stored_name,
            $file->original_name,
            ['Content-Type' => $file->content_type ?? 'application/octet-stream'],
        );
    }

    // Renvoie le fichier, ou une réponse d'erreur si le lien est inconnu (404) ou expiré (410)
    private function findValid(string $token): StoredFile|JsonResponse
    {
        $file = StoredFile::where('share_token', $token)->first();

        if ($file === null) {
            return response()->json(['message' => 'Lien invalide'], 404);
        }

        if ($file->isExpired()) {
            return response()->json(['message' => 'Ce lien a expiré'], 410);
        }

        return $file;
    }
}
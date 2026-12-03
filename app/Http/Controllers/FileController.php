<?php

namespace App\Http\Controllers;

use App\Models\StoredFile;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

// Envoi (US01), historique (US05) et suppression (US06) : réservés aux utilisateurs connectés.
class FileController extends Controller
{
    // Extensions refusées pour limiter les fichiers exécutables
    private const FORBIDDEN_EXTENSIONS = ['exe', 'bat', 'cmd', 'com', 'scr', 'msi', 'ps1', 'sh', 'vbs', 'js', 'jar'];

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'file' => ['required', 'file', 'max:1048576'],
            'expirationDays' => ['nullable', 'integer', 'between:1,7'],
        ]);

        $upload = $request->file('file');

        if ($upload->getSize() === 0) {
            return response()->json(['message' => 'Le fichier est vide'], 422);
        }

        $name = $this->cleanName($upload->getClientOriginalName());
        if (in_array(strtolower(pathinfo($name, PATHINFO_EXTENSION)), self::FORBIDDEN_EXTENSIONS, true)) {
            return response()->json(['message' => 'Type de fichier interdit'], 422);
        }

        $storedName = (string) Str::uuid();
        Storage::disk('uploads')->putFileAs('', $upload, $storedName);

        $file = StoredFile::create([
            'owner_id' => $this->owner($request)->id,
            'original_name' => $name,
            'stored_name' => $storedName,
            'size_bytes' => $upload->getSize(),
            'content_type' => $upload->getMimeType(),
            'share_token' => $this->newShareToken(),
            'expires_at' => now()->addDays((int) ($data['expirationDays'] ?? 7)),
        ]);

        return response()->json(self::present($file), 201);
    }

    public function index(Request $request): JsonResponse
    {
        // Par défaut seuls les fichiers valides sont renvoyés ; ?expired=1 ajoute les expirés pas encore purgés
        $files = StoredFile::where('owner_id', $this->owner($request)->id)
            ->when(! $request->boolean('expired'), fn ($query) => $query->where('expires_at', '>', now()))
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (StoredFile $file) => self::present($file))
            ->values();

        return response()->json($files);
    }

    public function destroy(Request $request, int $id): Response|JsonResponse
    {
        // Un fichier qui n'appartient pas à l'utilisateur renvoie 404, pour ne pas révéler son existence
        $file = StoredFile::where('id', $id)
            ->where('owner_id', $this->owner($request)->id)
            ->first();

        if ($file === null) {
            return response()->json(['message' => 'Fichier introuvable'], 404);
        }

        Storage::disk('uploads')->delete($file->stored_name);
        $file->delete();

        return response()->noContent();
    }

    public static function present(StoredFile $file): array
    {
        return [
            'id' => $file->id,
            'originalName' => $file->original_name,
            'sizeBytes' => $file->size_bytes,
            'contentType' => $file->content_type,
            'createdAt' => $file->created_at->toIso8601String(),
            'expiresAt' => $file->expires_at->toIso8601String(),
            'expired' => $file->isExpired(),
            'shareToken' => $file->share_token,
        ];
    }

    private function owner(Request $request): User
    {
        return User::where('email', $request->attributes->get('auth_email'))->firstOrFail();
    }

    // Garde uniquement le nom du fichier, sans dossiers (ex. "../../etc/x" devient "x")
    private function cleanName(string $original): string
    {
        // Les points et espaces de fin sont retirés : sans cela "virus.exe." passe le filtre,
        // et Windows l'enregistre ensuite sous le nom "virus.exe"
        $name = rtrim(trim(basename(str_replace('\\', '/', $original))), ' .');

        if ($name === '') {
            return 'fichier';
        }

        return mb_substr($name, 0, 255);
    }

    // 32 octets aléatoires, encodés en base64 URL-safe : 43 caractères
    private function newShareToken(): string
    {
        return rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
    }
}
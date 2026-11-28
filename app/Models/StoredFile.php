<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// Fichier envoyé. Le nom d'origine sert à l'affichage ; le fichier sur le disque porte un UUID.
class StoredFile extends Model
{
    protected $table = 'files';

    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    protected $fillable = [
        'owner_id', 'original_name', 'stored_name', 'size_bytes',
        'content_type', 'share_token', 'expires_at',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
        'created_at' => 'datetime',
    ];

    public function isExpired(): bool
    {
        return $this->expires_at->lte(now());
    }
}
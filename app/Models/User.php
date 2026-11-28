<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// Compte utilisateur. Correspond à la table users (migration 0001_01_01_000000).
class User extends Model
{
    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    protected $fillable = ['email', 'password'];

    // Le hash du mot de passe ne sort jamais dans une réponse JSON
    protected $hidden = ['password'];
}
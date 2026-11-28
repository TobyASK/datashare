<?php

// Configuration des tokens JWT. La clé vient du fichier .env (jamais écrite dans le code).
return [
    'secret' => env('JWT_SECRET'),
    'ttl_minutes' => (int) env('JWT_TTL_MINUTES', 1440),
];
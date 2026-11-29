<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Log;
use Tests\TestCase;

class LogTest extends TestCase
{
    public function test_chaque_appel_est_journalise_sans_le_jeton_du_lien(): void
    {
        $this->artisan('migrate:fresh');
        Log::shouldReceive('channel')->once()->with('metrics')->andReturnSelf();
        Log::shouldReceive('info')->once()->withArgs(function (string $message, array $contexte): bool {
            return $message === 'api_request'
                && $contexte['route'] === '/api/share/{token}'
                && $contexte['status'] === 404
                && $contexte['duration_ms'] >= 0
                && ! str_contains(json_encode($contexte), 'jeton-secret');
        });

        $this->getJson('/api/share/jeton-secret')->assertNotFound();
    }
}

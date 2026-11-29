<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

// Écrit une ligne JSON par appel à l'API, dans storage/logs/metrics.log.
// Le modèle de la route est journalisé, pas l'adresse réelle : le jeton d'un lien ne sort pas.
class LogApiRequest
{
    public function handle(Request $request, Closure $next): Response
    {
        $start = hrtime(true);
        $response = $next($request);

        Log::channel('metrics')->info('api_request', [
            'method' => $request->method(),
            'route' => '/'.$request->route()?->uri(),
            'status' => $response->getStatusCode(),
            'duration_ms' => round((hrtime(true) - $start) / 1e6, 1),
            'request_bytes' => (int) $request->headers->get('Content-Length', 0),
            'response_bytes' => (int) ($response->headers->get('Content-Length') ?? strlen((string) $response->getContent())),
        ]);

        return $response;
    }
}

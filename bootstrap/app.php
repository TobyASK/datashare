<?php

use App\Http\Middleware\AuthenticateJwt;
use App\Http\Middleware\LogApiRequest;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

// Application API : toutes les routes sont sous /api et répondent en JSON.
return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias(['jwt' => AuthenticateJwt::class]);
        $middleware->appendToGroup('api', LogApiRequest::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Erreurs toujours en JSON, y compris les erreurs de validation (422)
        $exceptions->shouldRenderJsonWhen(fn (Request $request) => true);
    })->create();
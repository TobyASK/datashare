<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\FileController;
use App\Http\Controllers\ShareController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

// Route de contrôle : répond ok si l'application et la base répondent.
Route::get('/health', function () {
    DB::select('select 1');

    return response()->json(['status' => 'ok']);
});

Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);
Route::get('/auth/me', [AuthController::class, 'me'])->middleware('jwt');

Route::middleware('jwt')->group(function () {
    Route::post('/files', [FileController::class, 'store']);
    Route::get('/files', [FileController::class, 'index']);
    Route::delete('/files/{id}', [FileController::class, 'destroy']);
});

Route::get('/share/{token}', [ShareController::class, 'info']);
Route::get('/share/{token}/download', [ShareController::class, 'download']);
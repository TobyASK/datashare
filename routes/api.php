<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

// Route de contrôle : répond ok si l'application et la base répondent.
Route::get('/health', function () {
    DB::select('select 1');

    return response()->json(['status' => 'ok']);
});

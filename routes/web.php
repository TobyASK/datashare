<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

// Page de contrôle : indique si l'application et la base de données répondent.
Route::get('/', function () {
    try {
        DB::select('select 1');
        $status = 'serveur opérationnel';
    } catch (Throwable $e) {
        $status = 'base de données injoignable';
    }

    return view('home', ['status' => $status]);
});

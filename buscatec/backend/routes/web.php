<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\WebAuthController;


Route::get('/', function () {
    return view('welcome');
});

// INICIAR SESIÓN WEB
Route::post('/login', [WebAuthController::class, 'login'])
    ->middleware('throttle:5,1');

// CONSULTAR USUARIO AUTENTICADO
Route::get('/me', [WebAuthController::class, 'me'])
    ->middleware('auth');

// CERRAR SESIÓN WEB
Route::post('/logout', [WebAuthController::class, 'logout'])
    ->middleware('auth');
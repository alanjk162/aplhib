<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ObjetoController;
use App\Http\Controllers\Api\SolicitudController;

// ==========================================
// RUTAS PÚBLICAS
// ==========================================

Route::post('/register', [AuthController::class, 'register']);

Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:5,1');

Route::get('/objetos', [ObjetoController::class, 'index']);

Route::get('/objetos/{objeto}', [ObjetoController::class, 'show']);

// ==========================================
// RUTAS PROTEGIDAS
// ==========================================

Route::middleware('auth:sanctum')->group(function () {

    // AUTENTICACIÓN

    Route::get('/me', [AuthController::class, 'me']);

    Route::post('/logout', [AuthController::class, 'logout']);

    // OBJETOS

    Route::post('/objetos', [ObjetoController::class, 'store']);

    Route::put('/objetos/{objeto}', [ObjetoController::class, 'update']);

    Route::delete('/objetos/{objeto}', [ObjetoController::class, 'destroy']);

    Route::delete('/solicitudes/{solicitud}', [
    SolicitudController::class,
    'destroy'
]);

    // PUBLICACIONES PROPIAS

    Route::get('/mis-publicaciones', [
        ObjetoController::class, 'misPublicaciones'
    ]);

    // SOLICITUDES

    Route::get('/solicitudes', [
        SolicitudController::class, 'index'
    ]);

    // Consultar respuestas recibidas
    Route::get('/solicitudes/recibidas', [
        SolicitudController::class, 'recibidas'
    ]);

    // Enviar solicitud
    Route::post('/solicitudes', [
        SolicitudController::class, 'store'
    ]);

    // Aprobar o rechazar solicitud
    Route::put('/solicitudes/{solicitud}/revisar', [
        SolicitudController::class, 'revisar'
    ]);

    // Confirmar entrega
    Route::put('/solicitudes/{solicitud}/entregar', [
        SolicitudController::class, 'entregar'
    ]);

});
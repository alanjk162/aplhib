<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ObjetoController;
use App\Http\Controllers\Api\SolicitudController;

// ==========================================
// RUTAS PÚBLICAS
// ==========================================

// Registrar usuario
Route::post('/register', [AuthController::class, 'register']);

// Iniciar sesión
Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:5,1');

// Consultar todos los objetos
Route::get('/objetos', [ObjetoController::class, 'index']);

// Consultar un objeto específico
Route::get('/objetos/{objeto}', [ObjetoController::class, 'show']);


// ==========================================
// RUTAS PROTEGIDAS
// ==========================================

Route::middleware('auth:sanctum')->group(function () {

    // Información del usuario autenticado
    Route::get('/me', [AuthController::class, 'me']);

    // Cerrar sesión
    Route::post('/logout', [AuthController::class, 'logout']);

    // Publicar un objeto
    Route::post('/objetos', [ObjetoController::class, 'store']);

    // Editar objetos
    Route::put('/objetos/{objeto}', [ObjetoController::class, 'update']);

    // Eliminar un objeto
    Route::delete('/objetos/{objeto}', [ObjetoController::class, 'destroy']);

    // Consultar solicitudes
Route::get('/solicitudes', [SolicitudController::class, 'index']);

// Enviar una solicitud
Route::post('/solicitudes', [SolicitudController::class, 'store']);

// Aprobar o rechazar una solicitud
Route::put('/solicitudes/{solicitud}/revisar', [
    SolicitudController::class, 'revisar'
]);

// Confirmar entrega
Route::put('/solicitudes/{solicitud}/entregar', [
    SolicitudController::class, 'entregar'
]);

});
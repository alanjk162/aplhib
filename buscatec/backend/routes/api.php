<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ObjetoController;
use App\Http\Controllers\Api\SolicitudController;
use App\Http\Controllers\Api\ChatController;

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

    Route::get(
    '/publicaciones/pendientes',
    [ObjetoController::class, 'pendientes']
);

Route::put(
    '/publicaciones/{objeto}/revisar',
    [ObjetoController::class, 'revisarPublicacion']
);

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

    // CHAT PRIVADO

Route::get(
    '/chat/usuarios',
    [ChatController::class, 'usuarios']
);

Route::post(
    '/chat/conversaciones',
    [ChatController::class, 'iniciar']
);

Route::get(
    '/chat/conversaciones',
    [ChatController::class, 'index']
);

Route::get(
    '/chat/no-leidos',
    [ChatController::class, 'noLeidos']
);

Route::get(
    '/chat/conversaciones/{conversacion}/mensajes',
    [ChatController::class, 'mensajes']
);

Route::post(
    '/chat/conversaciones/{conversacion}/mensajes',
    [ChatController::class, 'enviar']
)->middleware('throttle:30,1');

Route::put(
    '/chat/conversaciones/{conversacion}/leidos',
    [ChatController::class, 'marcarLeidos']
);

});
<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class WebAuthController extends Controller
{
    // INICIAR SESIÓN
    public function login(Request $request)
    {
        $datos = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        // Comprobar correo y contraseña
        if (!Auth::attemptWhen(
    $datos,
    fn ($usuario) => in_array(
        $usuario->role,
        ['verificador', 'admin'],
        true
    )
)) {
    throw ValidationException::withMessages([
        'email' => [
            'Credenciales incorrectas o acceso no autorizado.'
        ],
    ]);
}

        // Regenerar la sesión para mayor seguridad
        $request->session()->regenerate();

        // Obtener usuario autenticado
        $usuario = $request->user();

        return response()->json([
            'message' => 'Inicio de sesión exitoso',
            'user' => [
                'id' => $usuario->id,
                'name' => $usuario->name,
                'email' => $usuario->email,
                'role' => $usuario->role,
            ],
        ]);
    }

    // CONSULTAR SESIÓN ACTUAL
    public function me(Request $request)
    {
        $usuario = $request->user();

        if (!$usuario) {
            return response()->json([
                'message' => 'No autenticado',
            ], 401);
        }

        return response()->json([
            'user' => [
                'id' => $usuario->id,
                'name' => $usuario->name,
                'email' => $usuario->email,
                'role' => $usuario->role,
            ],
        ]);
    }

    // CERRAR SESIÓN
    public function logout(Request $request)
    {
        Auth::logout();

        // Invalidar sesión anterior
        $request->session()->invalidate();

        // Regenerar protección CSRF
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Sesión cerrada correctamente',
        ]);
    }
}
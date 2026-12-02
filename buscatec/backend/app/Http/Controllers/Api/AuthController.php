<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    // Registrar un nuevo usuario
    public function register(Request $request)
    {
        $datos = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $usuario = User::create([
    'name' => $datos['name'],
    'email' => $datos['email'],
    'password' => Hash::make($datos['password']),
]);

$usuario->refresh();

        $token = $usuario->createToken('buscatec-mobile')->plainTextToken;

        return response()->json([
            'message' => 'Usuario registrado correctamente',
            'user' => $usuario,
            'token' => $token,
        ], 201);
    }

    public function login(Request $request)
{
    $datos = $request->validate([
        'email' => 'required|email',
        'password' => 'required|string',
    ]);

    $usuario = User::where('email', $datos['email'])->first();

    // Comprobar las credenciales
    if (
        !$usuario ||
        !Hash::check($datos['password'], $usuario->password)
    ) {
        throw ValidationException::withMessages([
            'email' => ['Correo o contraseña incorrectos.'],
        ]);
    }

    // Solo permitir usuarios normales
    if ($usuario->role !== 'usuario') {
        return response()->json([
            'message' => 'Esta aplicación es exclusiva para estudiantes.'
        ], 403);
    }

    // Generar token de autenticación móvil
    $token = $usuario->createToken(
        'buscatec-mobile'
    )->plainTextToken;

    return response()->json([
        'message' => 'Inicio de sesión exitoso',
        'user' => $usuario,
        'token' => $token,
    ]);
}

    // Obtener usuario autenticado
    public function me(Request $request)
    {
        return response()->json([
            'user' => $request->user(),
        ]);
    }

    // Cerrar sesión
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Sesión cerrada correctamente',
        ]);
    }
}
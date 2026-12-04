<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Objeto;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ObjetoController extends Controller
{
    // Mostrar todos los objetos publicados
    public function index()
{
    return Objeto::with('usuario:id,name')
        ->where('estado_aprobacion', 'Aprobada')
        ->latest()
        ->get();
}

    // Publicar un objeto perdido o encontrado
    public function store(Request $request)
    {
        $datos = $request->validate([
            'nombre' => 'required|string|max:150',
            'categoria' => 'required|in:Electrónicos,Escolares,Accesorios',
            'descripcion' => 'required|string|max:2000',
            'ubicacion' => 'required|string|max:255',
            'tipo' => 'required|in:Perdido,Encontrado',
            'fecha_suceso' => 'nullable|date',
            'imagen' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',

            // Validar coordenadas GPS
            'latitud' => 'nullable|numeric|between:-90,90|required_with:longitud,precision_gps',
            'longitud' => 'nullable|numeric|between:-180,180|required_with:latitud,precision_gps',
            'precision_gps' => 'nullable|numeric|min:0|max:100000',
        ]);

        // Evitar números de publicación duplicados
        $bloqueo = DB::selectOne(
            'SELECT GET_LOCK(?, 10) AS adquirido',
            ['buscatec_numeracion_objetos']
        );

        if ((int) $bloqueo->adquirido !== 1) {
            return response()->json([
                'mensaje' => 'El servidor está ocupado. Inténtalo nuevamente.'
            ], 503);
        }

        $rutaImagen = null;

        try {

            // Guardar fotografía
            if ($request->hasFile('imagen')) {

                $rutaImagen = $request->file('imagen')
                    ->store('objetos', 'public');

                $datos['imagen'] = $rutaImagen;
            }

            $objeto = DB::transaction(function () use ($datos, $request) {

                // Obtener números ocupados
                $numeros = Objeto::whereNotNull('numero_publicacion')
                    ->orderBy('numero_publicacion')
                    ->pluck('numero_publicacion');

                $siguienteNumero = 1;

                foreach ($numeros as $numero) {

                    if ($numero > $siguienteNumero) {
                        break;
                    }

                    if ($numero == $siguienteNumero) {
                        $siguienteNumero++;
                    }
                }

                // Guardar publicación y coordenadas GPS
                return Objeto::create([
                    ...$datos,
                    'user_id' => $request->user()->id,
                    'numero_publicacion' => $siguienteNumero,
                    'estado' => 'Publicado',
                    'estado_aprobacion' => $request->user()->role === 'admin'
    ? 'Aprobada'
    : 'Pendiente',
                ]);

            });

        } catch (\Throwable $error) {

            // Evitar fotografías huérfanas si falla el registro
            if ($rutaImagen) {
                Storage::disk('public')->delete($rutaImagen);
            }

            throw $error;

        } finally {

            // Liberar bloqueo
            DB::select(
                'SELECT RELEASE_LOCK(?)',
                ['buscatec_numeracion_objetos']
            );
        }

        return response()->json([
            'mensaje' => 'Objeto publicado correctamente.',
            'objeto' => $objeto,
        ], 201);
    }

    // Ver detalles de un objeto
    public function show(Objeto $objeto)
{
    if ($objeto->estado_aprobacion !== 'Aprobada') {

        return response()->json([
            'mensaje' => 'Publicación no disponible.'
        ], 404);

    }

    return response()->json(
        $objeto->load('usuario:id,name')
    );
}

    // Eliminar una publicación
    public function destroy(Request $request, Objeto $objeto)
    {
        // Solo verificadores y administradores
        if (!in_array(
            $request->user()->role,
            ['verificador', 'admin'],
            true
        )) {
            return response()->json([
                'mensaje' => 'No tienes permisos para eliminar publicaciones.'
            ], 403);
        }

        $rutaImagen = null;

        $eliminado = DB::transaction(function () use (
            $objeto,
            &$rutaImagen
        ) {

            $objeto = Objeto::lockForUpdate()
                ->findOrFail($objeto->id);

            // Proteger el historial de solicitudes
            if ($objeto->solicitudes()->exists()) {
                return false;
            }

            $rutaImagen = $objeto->imagen;

            $objeto->delete();

            return true;
        });

        if (!$eliminado) {
            return response()->json([
                'mensaje' => 'No puedes eliminar un objeto que tiene solicitudes asociadas.'
            ], 409);
        }

        // Eliminar fotografía
        if ($rutaImagen) {
            Storage::disk('public')->delete($rutaImagen);
        }

        return response()->json([
            'mensaje' => 'Objeto eliminado correctamente.'
        ]);
    }

    // Editar una publicación
    public function update(Request $request, Objeto $objeto)
    {
        // Solo verificadores y administradores
        if (!in_array(
            $request->user()->role,
            ['verificador', 'admin'],
            true
        )) {
            return response()->json([
                'mensaje' => 'No tienes permisos para editar publicaciones.'
            ], 403);
        }

        // Validar datos de edición
        $datos = $request->validate([
            'nombre' => 'required|string|max:150',
            'categoria' => 'required|in:Electrónicos,Escolares,Accesorios',
            'descripcion' => 'required|string|max:2000',
            'ubicacion' => 'required|string|max:255',
            'tipo' => 'required|in:Perdido,Encontrado',
            'imagen' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
        ]);

        $imagenAnterior = null;
        $imagenNueva = null;

        try {

            $objeto = DB::transaction(function () use (
                $request,
                $objeto,
                $datos,
                &$imagenAnterior,
                &$imagenNueva
            ) {

                $objeto = Objeto::lockForUpdate()
                    ->findOrFail($objeto->id);

                // Evitar cambios en objetos entregados
                if ($objeto->estado === 'Entregado') {
                    abort(409, 'No puedes editar un objeto entregado.');
                }

                // No cambiar el tipo si existen solicitudes
                if (
                    $objeto->tipo !== $datos['tipo'] &&
                    $objeto->solicitudes()->exists()
                ) {
                    abort(409, 'No puedes cambiar el tipo de una publicación con solicitudes.');
                }

                $imagenAnterior = $objeto->imagen;

                // Reemplazar fotografía
                if ($request->hasFile('imagen')) {

                    $imagenNueva = $request->file('imagen')
                        ->store('objetos', 'public');

                    $datos['imagen'] = $imagenNueva;

                } else {

                    unset($datos['imagen']);

                }

                // Invalidar coordenadas si cambia la ubicación
                if ($objeto->ubicacion !== $datos['ubicacion']) {

                    $datos['latitud'] = null;
                    $datos['longitud'] = null;
                    $datos['precision_gps'] = null;
                }

                $objeto->update($datos);

                return $objeto;

            });

        } catch (\Throwable $error) {

            if ($imagenNueva) {
                Storage::disk('public')->delete($imagenNueva);
            }

            throw $error;
        }

        // Eliminar fotografía anterior
        if ($imagenNueva && $imagenAnterior) {
            Storage::disk('public')->delete($imagenAnterior);
        }

        return response()->json([
            'mensaje' => 'Objeto actualizado correctamente.',
            'objeto' => $objeto
        ]);
    }
    // Consultar las publicaciones propias del estudiante
public function misPublicaciones(Request $request)
{
    $usuario = $request->user();

    if ($usuario->role !== 'usuario') {
        abort(403);
    }

    $objetos = Objeto::where('user_id', $usuario->id)
        ->withCount([
            'solicitudes',

            'solicitudes as solicitudes_pendientes_count' => function ($consulta) {
                $consulta->where('estado', 'Pendiente');
            },

            'solicitudes as solicitudes_aprobadas_count' => function ($consulta) {
                $consulta->where('estado', 'Aprobada');
            },
        ])
        ->latest()
        ->get();

    return response()->json($objetos);
}

public function pendientes(Request $request)
{
    if ($request->user()->role !== 'admin') {

        return response()->json([
            'mensaje' => 'Acceso no autorizado.'
        ], 403);

    }

    return Objeto::with('usuario:id,name,email')
        ->where('estado_aprobacion', 'Pendiente')
        ->latest()
        ->get();
}

public function revisarPublicacion(
    Request $request,
    Objeto $objeto
) {
    $usuario = $request->user();

    if ($usuario->role !== 'admin') {

        return response()->json([
            'mensaje' => 'Solo el administrador puede revisar publicaciones.'
        ], 403);

    }

    $datos = $request->validate([

        'estado_aprobacion' => 'required|in:Aprobada,Rechazada',

        'motivo_rechazo' => 'nullable|required_if:estado_aprobacion,Rechazada|string|max:2000',

    ]);

    return DB::transaction(function () use (
        $datos,
        $usuario,
        $objeto
    ) {

        $objeto = Objeto::lockForUpdate()
            ->findOrFail($objeto->id);

        if ($objeto->estado_aprobacion !== 'Pendiente') {

            return response()->json([
                'mensaje' => 'Esta publicación ya fue revisada.'
            ], 422);

        }

        $objeto->update([

            'estado_aprobacion' => $datos['estado_aprobacion'],

            'motivo_rechazo' =>
                $datos['estado_aprobacion'] === 'Rechazada'
                ? $datos['motivo_rechazo']
                : null,

            'revisado_por' => $usuario->id,

            'fecha_aprobacion' =>
                $datos['estado_aprobacion'] === 'Aprobada'
                ? now()
                : null,

        ]);

        return response()->json([

            'mensaje' => $datos['estado_aprobacion'] === 'Aprobada'
                ? 'Publicación aprobada correctamente.'
                : 'Publicación rechazada correctamente.',

            'objeto' => $objeto,

        ]);

    });
}
}
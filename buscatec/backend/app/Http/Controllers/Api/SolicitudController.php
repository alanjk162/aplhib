<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Solicitud;
use App\Models\Objeto;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SolicitudController extends Controller
{
    // CONSULTAR SOLICITUDES
    public function index(Request $request)
    {
        $usuario = $request->user();

        $consulta = Solicitud::with([
            'objeto',
            'usuario:id,name',
            'verificador:id,name'
        ]);

        // Los usuarios normales solo ven sus solicitudes
        if ($usuario->role === 'usuario') {
            $consulta->where('user_id', $usuario->id);
        } elseif (!in_array($usuario->role, ['verificador', 'admin'], true)) {
            abort(403);
        }

        return response()->json(
            $consulta->latest()->get()
        );
    }

 // CREAR UNA SOLICITUD
public function store(Request $request)
{
    $usuario = $request->user();

    // Verificar permisos
    if ($usuario->role !== 'usuario') {
        return response()->json([
            'mensaje' => 'Solo los usuarios normales pueden enviar solicitudes.'
        ], 403);
    }

    // VALIDAR DATOS
    $datos = $request->validate([
        'objeto_id' => 'required|exists:objetos,id',

        'descripcion' => 'required|string|min:10|max:2000',

        'situacion_hallazgo' => 'nullable|in:En posesion,Localizado,Entregado a seguridad',

        'ubicacion_hallazgo' => 'nullable|string|max:255',

        'latitud' => 'nullable|numeric|between:-90,90|required_with:longitud,precision_gps',

        'longitud' => 'nullable|numeric|between:-180,180|required_with:latitud,precision_gps',

        'precision_gps' => 'nullable|numeric|min:0|max:100000',
    ]);

    return DB::transaction(function () use ($datos, $usuario) {

        $objeto = Objeto::lockForUpdate()
            ->findOrFail($datos['objeto_id']);

        // Impedir solicitudes sobre publicaciones propias
        if ((int) $objeto->user_id === (int) $usuario->id) {

            return response()->json([
                'mensaje' => 'No puedes solicitar tu propia publicación.'
            ], 422);

        }

        // Impedir solicitudes de objetos entregados
        if ($objeto->estado === 'Entregado') {

            return response()->json([
                'mensaje' => 'Este objeto ya fue entregado.'
            ], 422);

        }

        // Impedir solicitudes duplicadas
        $existe = Solicitud::where('objeto_id', $objeto->id)
            ->where('user_id', $usuario->id)
            ->whereIn('estado', ['Pendiente', 'Aprobada'])
            ->exists();

        if ($existe) {

            return response()->json([
                'mensaje' => 'Ya tienes una solicitud activa para este objeto.'
            ], 422);

        }

        // Determinar si es hallazgo o reclamación
        $esHallazgo = $objeto->tipo === 'Perdido';

        $tipo = $esHallazgo
            ? 'Avistamiento'
            : 'Reclamacion';

        // Validar información adicional del hallazgo
        if ($esHallazgo) {

            if (empty($datos['situacion_hallazgo'])) {

                return response()->json([
                    'mensaje' => 'Indica qué ocurrió con el objeto.'
                ], 422);

            }

            if (empty(trim($datos['ubicacion_hallazgo'] ?? ''))) {

                return response()->json([
                    'mensaje' => 'Indica dónde encontraste el objeto.'
                ], 422);

            }

        }

        // Guardar solicitud en MariaDB
        $solicitud = Solicitud::create([

            'objeto_id' => $objeto->id,

            'user_id' => $usuario->id,

            'tipo' => $tipo,

            'descripcion' => $datos['descripcion'],

            'situacion_hallazgo' => $esHallazgo
                ? $datos['situacion_hallazgo']
                : null,

            'ubicacion_hallazgo' => $esHallazgo
                ? $datos['ubicacion_hallazgo']
                : null,

            'latitud' => $esHallazgo
                ? ($datos['latitud'] ?? null)
                : null,

            'longitud' => $esHallazgo
                ? ($datos['longitud'] ?? null)
                : null,

            'precision_gps' => $esHallazgo
                ? ($datos['precision_gps'] ?? null)
                : null,

            'estado' => 'Pendiente',

        ]);

        return response()->json([

            'mensaje' => $esHallazgo
                ? 'Hallazgo reportado correctamente.'
                : 'Solicitud de propiedad enviada correctamente.',

            'solicitud' => $solicitud,

        ], 201);

    });
}

    // APROBAR O RECHAZAR SOLICITUDES
    public function revisar(
        Request $request,
        Solicitud $solicitud
    ) {
        $usuario = $request->user();

        if (!in_array($usuario->role, ['verificador', 'admin'], true)) {
            return response()->json([
                'mensaje' => 'No tienes permisos para revisar solicitudes.'
            ], 403);
        }

        $datos = $request->validate([
            'estado' => 'required|in:Aprobada,Rechazada',
            'observaciones' => 'nullable|string|max:2000',
        ]);

        return DB::transaction(function () use ($solicitud, $usuario, $datos) {

            $objeto = Objeto::lockForUpdate()
                ->findOrFail($solicitud->objeto_id);
                if ($objeto->estado_aprobacion !== 'Aprobada') {

    return response()->json([
        'mensaje' => 'Esta publicación todavía no está disponible.'
    ], 422);

}

            $solicitud = Solicitud::lockForUpdate()
                ->findOrFail($solicitud->id);

            if ($solicitud->estado !== 'Pendiente') {
                return response()->json([
                    'mensaje' => 'Esta solicitud ya fue revisada.'
                ], 422);
            }

            if ($objeto->estado === 'Entregado') {
                return response()->json([
                    'mensaje' => 'El objeto ya fue entregado.'
                ], 422);
            }

            if ($datos['estado'] === 'Aprobada') {

                $existeAprobada = Solicitud::where('objeto_id', $objeto->id)
                    ->where('estado', 'Aprobada')
                    ->exists();

                if ($existeAprobada) {
                    return response()->json([
                        'mensaje' => 'Este objeto ya tiene una solicitud aprobada.'
                    ], 422);
                }

                $objeto->update([
                    'estado' => 'En revisión',
                ]);
            }

            $solicitud->update([
                'estado' => $datos['estado'],
                'observaciones' => $datos['observaciones'] ?? null,
                'verificador_id' => $usuario->id,
                'fecha_revision' => now(),
            ]);

            return response()->json([
                'mensaje' => 'Solicitud revisada correctamente.',
                'solicitud' => $solicitud,
            ]);
        });
    }

    public function entregar(
    Request $request,
    Solicitud $solicitud
) {
    $usuario = $request->user();

    // Verificar permisos
    if (!in_array(
        $usuario->role,
        ['verificador', 'admin'],
        true
    )) {
        return response()->json([
            'mensaje' => 'No tienes permisos para confirmar entregas.'
        ], 403);
    }

    $datos = $request->validate([
        'propiedad_verificada' => 'required|accepted',
        'entrega_confirmada' => 'required|accepted',
        'observaciones_entrega' => 'required|string|min:10|max:2000',
    ]);

    return DB::transaction(function () use (
        $solicitud,
        $usuario,
        $datos
    ) {

        $objeto = Objeto::lockForUpdate()
            ->findOrFail($solicitud->objeto_id);

        $solicitud = Solicitud::lockForUpdate()
            ->findOrFail($solicitud->id);

        // Comprobar estados
        if (
            $solicitud->estado !== 'Aprobada' ||
            $objeto->estado === 'Entregado'
        ) {
            return response()->json([
                'mensaje' => 'No se puede completar esta entrega.'
            ], 422);
        }

        // Determinar quién recibe el objeto
        if ($objeto->tipo === 'Perdido') {

            // El propietario es quien reportó la pérdida,
            // una vez verificada su propiedad
            $receptorId = $objeto->user_id;

        } else {

            // El propietario es quien realizó la reclamación,
            // una vez verificada su propiedad
            $receptorId = $solicitud->user_id;

        }

        // Registrar la entrega
        $solicitud->update([

            'estado' => 'Completada',

            'fecha_entrega' => now(),

            'receptor_id' => $receptorId,

            'responsable_entrega_id' => $usuario->id,

            'observaciones_entrega' =>
                $datos['observaciones_entrega'],

        ]);

        // Actualizar el estado del objeto
        $objeto->update([
            'estado' => 'Entregado',
        ]);

        // Cerrar otras solicitudes pendientes
        Solicitud::where('objeto_id', $objeto->id)
            ->where('id', '!=', $solicitud->id)
            ->where('estado', 'Pendiente')
            ->update([

                'estado' => 'Rechazada',

                'observaciones' =>
                    'El objeto ya fue entregado a su propietario.',

                'verificador_id' => $usuario->id,

                'fecha_revision' => now(),

            ]);

        return response()->json([

            'mensaje' => 'Objeto entregado correctamente.',

            'solicitud' => $solicitud->load([
                'receptor:id,name',
                'responsableEntrega:id,name',
            ]),

        ]);

    });
}

public function destroy(
    Request $request,
    Solicitud $solicitud
) {
    // Solo administradores y verificadores
    if (!in_array(
        $request->user()->role,
        ['verificador', 'admin'],
        true
    )) {
        return response()->json([
            'mensaje' => 'No tienes permisos para eliminar solicitudes.'
        ], 403);
    }

    return DB::transaction(function () use ($solicitud) {

        $solicitud = Solicitud::lockForUpdate()
            ->findOrFail($solicitud->id);

        // Solo eliminar solicitudes rechazadas
        if ($solicitud->estado !== 'Rechazada') {
            return response()->json([
                'mensaje' => 'Solo puedes eliminar solicitudes rechazadas.'
            ], 422);
        }

        $solicitud->delete();

        return response()->json([
            'mensaje' => 'Solicitud eliminada correctamente.'
        ]);

    });
}
}
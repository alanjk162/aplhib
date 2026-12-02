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

        if ($usuario->role !== 'usuario') {
            return response()->json([
                'mensaje' => 'Solo los usuarios normales pueden enviar solicitudes.'
            ], 403);
        }

        $datos = $request->validate([
            'objeto_id' => 'required|exists:objetos,id',
            'descripcion' => 'required|string|min:10|max:2000',
        ]);

        return DB::transaction(function () use ($datos, $usuario) {

            $objeto = Objeto::lockForUpdate()
                ->findOrFail($datos['objeto_id']);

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

            // Determinar automáticamente el tipo de solicitud
            $tipo = $objeto->tipo === 'Encontrado'
                ? 'Reclamacion'
                : 'Avistamiento';

            $solicitud = Solicitud::create([
                'objeto_id' => $objeto->id,
                'user_id' => $usuario->id,
                'tipo' => $tipo,
                'descripcion' => $datos['descripcion'],
                'estado' => 'Pendiente',
            ]);

            return response()->json([
                'mensaje' => 'Solicitud enviada correctamente.',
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

    // CONFIRMAR LA ENTREGA DEL OBJETO
    public function entregar(
        Request $request,
        Solicitud $solicitud
    ) {
        if (!in_array($request->user()->role, ['verificador', 'admin'], true)) {
            return response()->json([
                'mensaje' => 'No tienes permisos para confirmar entregas.'
            ], 403);
        }

        return DB::transaction(function () use ($solicitud) {

            $objeto = Objeto::lockForUpdate()
                ->findOrFail($solicitud->objeto_id);

            $solicitud = Solicitud::lockForUpdate()
                ->findOrFail($solicitud->id);

            if (
                $solicitud->estado !== 'Aprobada' ||
                $objeto->estado === 'Entregado'
            ) {
                return response()->json([
                    'mensaje' => 'No se puede completar esta entrega.'
                ], 422);
            }

            // Completar solicitud
            $solicitud->update([
                'estado' => 'Completada',
            ]);

            // Marcar objeto como entregado
            $objeto->update([
                'estado' => 'Entregado',
            ]);

            // Rechazar otras solicitudes pendientes
            Solicitud::where('objeto_id', $objeto->id)
                ->where('estado', 'Pendiente')
                ->update([
                    'estado' => 'Rechazada',
                    'observaciones' => 'El objeto ya fue entregado.',
                ]);

            return response()->json([
                'mensaje' => 'Entrega confirmada correctamente.',
            ]);
        });
    }
}
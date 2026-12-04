<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Conversacion;
use App\Models\MensajeChat;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ChatController extends Controller
{
    // BUSCAR USUARIOS

    public function usuarios(Request $request)
    {
        $usuario = $request->user();

        $datos = $request->validate([
            'buscar' => 'nullable|string|max:100',
        ]);

        $buscar = trim($datos['buscar'] ?? '');

        return User::select('id', 'name', 'role')
            ->where('id', '!=', $usuario->id)
            ->when($buscar !== '', function ($query) use ($buscar) {

                $query->where(
                    'name',
                    'like',
                    '%' . $buscar . '%'
                );

            })
            ->orderBy('name')
            ->limit(50)
            ->get();
    }

    // INICIAR CONVERSACION

    public function iniciar(Request $request)
    {
        $usuario = $request->user();

        $datos = $request->validate([
            'usuario_id' => 'required|integer|exists:users,id',
        ]);

        $destinatario = (int) $datos['usuario_id'];

        if ((int) $usuario->id === $destinatario) {

            return response()->json([
                'mensaje' => 'No puedes iniciar un chat contigo mismo.'
            ], 422);

        }

        $uno = min($usuario->id, $destinatario);
        $dos = max($usuario->id, $destinatario);

        $conversacion = Conversacion::firstOrCreate([
            'usuario_uno_id' => $uno,
            'usuario_dos_id' => $dos,
        ]);

        return response()->json(
            $conversacion->load([
                'usuarioUno:id,name,role',
                'usuarioDos:id,name,role'
            ])
        );
    }

    // LISTAR MIS CONVERSACIONES

    public function index(Request $request)
    {
        $id = $request->user()->id;

        return Conversacion::where(function ($query) use ($id) {

                $query->where('usuario_uno_id', $id)
                    ->orWhere('usuario_dos_id', $id);

            })
            ->with([
                'usuarioUno:id,name,role',
                'usuarioDos:id,name,role',
                'ultimoMensaje'
            ])
            ->withCount([
                'mensajes as no_leidos' => function ($query) use ($id) {

                    $query->where('remitente_id', '!=', $id)
                        ->whereNull('leido_en');

                }
            ])
            ->orderByDesc('updated_at')
            ->get();
    }

    // VERIFICAR ACCESO A UNA CONVERSACION

    private function verificarAcceso(
        Request $request,
        Conversacion $conversacion
    ): void {

        $id = (int) $request->user()->id;

        abort_unless(

            $id === (int) $conversacion->usuario_uno_id ||
            $id === (int) $conversacion->usuario_dos_id,

            403,
            'No tienes acceso a esta conversación.'

        );
    }

    // CONSULTAR MENSAJES

    public function mensajes(
        Request $request,
        Conversacion $conversacion
    ) {

        $this->verificarAcceso(
            $request,
            $conversacion
        );

        $mensajes = $conversacion->mensajes()
            ->with('remitente:id,name,role')
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->reverse()
            ->values();

        return response()->json($mensajes);
    }

    // ENVIAR MENSAJE

    public function enviar(
        Request $request,
        Conversacion $conversacion
    ) {

        $this->verificarAcceso(
            $request,
            $conversacion
        );

        $datos = $request->validate([
            'mensaje' => 'required|string|max:3000',
        ]);

        $texto = trim($datos['mensaje']);

        if ($texto === '') {

            return response()->json([
                'mensaje' => 'Escribe un mensaje.'
            ], 422);

        }

        return DB::transaction(function () use (
            $request,
            $conversacion,
            $texto
        ) {

            $mensaje = MensajeChat::create([

                'conversacion_id' => $conversacion->id,

                'remitente_id' => $request->user()->id,

                'mensaje' => $texto,

            ]);

            $conversacion->touch();

            return response()->json(
                $mensaje->load('remitente:id,name,role'),
                201
            );

        });
    }

    // MARCAR MENSAJES COMO LEIDOS

    public function marcarLeidos(
        Request $request,
        Conversacion $conversacion
    ) {

        $this->verificarAcceso(
            $request,
            $conversacion
        );

        $datos = $request->validate([
            'hasta_id' => 'required|integer|min:1',
        ]);

        $conversacion->mensajes()

            ->where('remitente_id', '!=', $request->user()->id)

            ->where('id', '<=', $datos['hasta_id'])

            ->whereNull('leido_en')

            ->update([
                'leido_en' => now()
            ]);

        return response()->json([
            'mensaje' => 'Mensajes marcados como leídos.'
        ]);
    }

    // CONTADOR GENERAL DE MENSAJES NO LEIDOS

    public function noLeidos(Request $request)
    {
        $id = $request->user()->id;

        $total = MensajeChat::whereHas(
            'conversacion',
            function ($query) use ($id) {

                $query->where(function ($q) use ($id) {

                    $q->where('usuario_uno_id', $id)
                        ->orWhere('usuario_dos_id', $id);

                });
            }
        )
        ->where('remitente_id', '!=', $id)
        ->whereNull('leido_en')
        ->count();

        return response()->json([
            'total' => $total
        ]);
    }
}
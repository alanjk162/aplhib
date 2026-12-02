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
        $objetos = Objeto::with('usuario:id,name')
            ->latest()
            ->get();

        return response()->json($objetos);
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
    ]);

    // Guardar fotografía
    if ($request->hasFile('imagen')) {
        $ruta = $request->file('imagen')
            ->store('objetos', 'public');

        $datos['imagen'] = $ruta;
    }

    // Evitar que dos usuarios reciban el mismo número
$bloqueo = DB::selectOne(
    'SELECT GET_LOCK(?, 10) AS adquirido',
    ['buscatec_numeracion_objetos']
);

if ((int) $bloqueo->adquirido !== 1) {
    return response()->json([
        'mensaje' => 'El servidor está ocupado. Inténtalo nuevamente.'
    ], 503);
}

try {
    $objeto = DB::transaction(function () use ($datos, $request) {

        // Obtener los números que ya están ocupados
        $numeros = Objeto::whereNotNull('numero_publicacion')
            ->orderBy('numero_publicacion')
            ->pluck('numero_publicacion');

        // Buscar el menor número libre
        $siguienteNumero = 1;

        foreach ($numeros as $numero) {
            if ($numero > $siguienteNumero) {
                break;
            }

            if ($numero == $siguienteNumero) {
                $siguienteNumero++;
            }
        }

        // Guardar la nueva publicación
        return Objeto::create([
            ...$datos,
            'user_id' => $request->user()->id,
            'numero_publicacion' => $siguienteNumero,
            'estado' => 'Publicado',
        ]);
    });
} finally {
    // Liberar el bloqueo después de guardar
    DB::select(
        'SELECT RELEASE_LOCK(?)',
        ['buscatec_numeracion_objetos']
    );
}

    return response()->json([
        'mensaje' => 'Objeto publicado correctamente',
        'objeto' => $objeto,
    ], 201);
}

    // Ver los detalles de un objeto
    public function show(Objeto $objeto)
    {
        return response()->json(
            $objeto->load('usuario:id,name')
        );
    }

public function destroy(Request $request, Objeto $objeto)
{
    // Comprobar que el usuario sea el propietario
    // Solo verificadores y administradores pueden eliminar objetos
if (!in_array($request->user()->role, ['verificador', 'admin'], true)) {
    return response()->json([
        'mensaje' => 'No tienes permisos para eliminar publicaciones.'
    ], 403);
}

    // Obtener la ruta de la fotografía
    $rutaImagen = $objeto->imagen;

    // Eliminar el objeto
    $objeto->delete();

    // Eliminar la fotografía
    if ($rutaImagen) {
        Storage::disk('public')->delete($rutaImagen);
    }

    // Reiniciar el ID si la tabla está vacía
    if (Objeto::count() === 0) {
        DB::statement('ALTER TABLE objetos AUTO_INCREMENT = 1');
    }

    return response()->json([
        'mensaje' => 'Objeto eliminado correctamente.'
    ]);
}

// Editar una publicación
public function update(Request $request, Objeto $objeto)
{
    // Solo verificadores y administradores
    if (!in_array($request->user()->role, ['verificador', 'admin'], true)) {
        return response()->json([
            'mensaje' => 'No tienes permisos para editar publicaciones.'
        ], 403);
    }

    // Validar los datos
    $datos = $request->validate([
        'nombre' => 'required|string|max:150',
        'categoria' => 'required|in:Electrónicos,Escolares,Accesorios',
        'descripcion' => 'required|string|max:2000',
        'ubicacion' => 'required|string|max:255',
        'tipo' => 'required|in:Perdido,Encontrado',
        'imagen' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
    ]);

    $imagenAnterior = $objeto->imagen;

    // Reemplazar fotografía si se seleccionó una nueva
    if ($request->hasFile('imagen')) {
        $datos['imagen'] = $request->file('imagen')
            ->store('objetos', 'public');
    } else {
        unset($datos['imagen']);
    }

    // Actualizar la publicación
    $objeto->update($datos);

    // Eliminar la fotografía anterior si fue reemplazada
    if ($request->hasFile('imagen') && $imagenAnterior) {
        Storage::disk('public')->delete($imagenAnterior);
    }

    return response()->json([
        'mensaje' => 'Objeto actualizado correctamente.',
        'objeto' => $objeto
    ]);
}
}
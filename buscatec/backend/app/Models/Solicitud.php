<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Solicitud extends Model
{
    protected $table = 'solicitudes';

    protected $fillable = [
    'objeto_id',
    'user_id',
    'tipo',
    'descripcion',
    'evidencia',
    'estado',
    'verificador_id',
    'observaciones',
    'fecha_revision',
    'situacion_hallazgo',
    'ubicacion_hallazgo',
    'receptor_id',
'responsable_entrega_id',
'observaciones_entrega','receptor_id',
'responsable_entrega_id',
'observaciones_entrega',
    'latitud',
    'longitud',
    'precision_gps',
    'fecha_entrega',
];

    protected $casts = [
    'fecha_revision' => 'datetime',
    'fecha_entrega' => 'datetime',
    'latitud' => 'float',
    'longitud' => 'float',
    'precision_gps' => 'float',
];

    // Objeto relacionado
    public function objeto(): BelongsTo
    {
        return $this->belongsTo(Objeto::class, 'objeto_id');
    }

    // Estudiante que realiza la solicitud
    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    // Verificador responsable
    public function verificador(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verificador_id');
    }

// Persona que recibió el objeto
public function receptor(): BelongsTo
{
    return $this->belongsTo(
        User::class,
        'receptor_id'
    );
}

// Verificador que confirmó la entrega
public function responsableEntrega(): BelongsTo
{
    return $this->belongsTo(
        User::class,
        'responsable_entrega_id'
    );
}    
}
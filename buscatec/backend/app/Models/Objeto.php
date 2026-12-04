<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Objeto extends Model
{
    protected $table = 'objetos';

    protected $fillable = [
    'user_id',
    'numero_publicacion',
    'nombre',
    'categoria',
    'descripcion',
    'ubicacion',
    'tipo',
    'estado',
    'imagen',
    'fecha_suceso',
    'estado_aprobacion',
'motivo_rechazo',
'revisado_por',
'fecha_aprobacion',
    'latitud',
'longitud',
'precision_gps',
];

    protected $casts = [
        'fecha_suceso' => 'date',
    ];

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

// Solicitudes relacionadas con el objeto
public function solicitudes(): HasMany
{
    return $this->hasMany(Solicitud::class, 'objeto_id');
}
    
}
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
    ];

    protected $casts = [
        'fecha_revision' => 'datetime',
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
}
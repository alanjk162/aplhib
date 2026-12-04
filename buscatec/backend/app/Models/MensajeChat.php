<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MensajeChat extends Model
{
    protected $table = 'mensajes_chat';

    protected $fillable = [
        'conversacion_id',
        'remitente_id',
        'mensaje',
        'leido_en',
    ];

    protected $casts = [
        'leido_en' => 'datetime',
    ];

    public function conversacion()
    {
        return $this->belongsTo(
            Conversacion::class,
            'conversacion_id'
        );
    }

    public function remitente()
    {
        return $this->belongsTo(
            User::class,
            'remitente_id'
        );
    }
}
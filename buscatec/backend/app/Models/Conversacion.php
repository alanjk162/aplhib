<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Conversacion extends Model
{
    protected $table = 'conversaciones';

    protected $fillable = [
        'usuario_uno_id',
        'usuario_dos_id',
    ];

    public function usuarioUno()
    {
        return $this->belongsTo(
            User::class,
            'usuario_uno_id'
        );
    }

    public function usuarioDos()
    {
        return $this->belongsTo(
            User::class,
            'usuario_dos_id'
        );
    }

    public function mensajes()
    {
        return $this->hasMany(
            MensajeChat::class,
            'conversacion_id'
        );
    }

    public function ultimoMensaje()
    {
        return $this->hasOne(
            MensajeChat::class,
            'conversacion_id'
        )->latestOfMany();
    }
}
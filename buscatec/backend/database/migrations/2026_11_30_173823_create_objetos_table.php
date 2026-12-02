<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('objetos', function (Blueprint $table) {
            $table->id();

            // Usuario que publicó el objeto
            $table->foreignId('user_id')
                  ->constrained('users')
                  ->cascadeOnDelete();

            // Información del objeto
            $table->string('nombre', 150);

            $table->enum('categoria', [
                'Electrónicos',
                'Escolares',
                'Accesorios'
            ]);

            $table->text('descripcion');

            $table->string('ubicacion', 255);

            // Perdido o encontrado
            $table->enum('tipo', [
                'Perdido',
                'Encontrado'
            ]);

            // Estado de la publicación
            $table->enum('estado', [
                'Publicado',
                'En revisión',
                'Entregado'
            ])->default('Publicado');

            // Fotografía opcional
            $table->string('imagen')->nullable();

            // Fecha aproximada del suceso
            $table->date('fecha_suceso')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('objetos');
    }
};
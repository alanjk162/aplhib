<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('solicitudes', function (Blueprint $table) {

            $table->id();

            // Objeto relacionado
            $table->foreignId('objeto_id')
                  ->constrained('objetos')
                  ->restrictOnDelete();

            // Estudiante que realiza la solicitud
            $table->foreignId('user_id')
                  ->constrained('users')
                  ->restrictOnDelete();

            // Tipo de solicitud
            $table->enum('tipo', [
                'Reclamacion',
                'Avistamiento'
            ]);

            // Información para comprobar la solicitud
            $table->text('descripcion');

            // Evidencia fotográfica opcional
            $table->string('evidencia')->nullable();

            // Estado de la solicitud
            $table->enum('estado', [
                'Pendiente',
                'Aprobada',
                'Rechazada',
                'Completada'
            ])->default('Pendiente');

            // Verificador responsable
            $table->foreignId('verificador_id')
                  ->nullable()
                  ->constrained('users')
                  ->nullOnDelete();

            // Observaciones del verificador
            $table->text('observaciones')->nullable();

            $table->timestamp('fecha_revision')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('solicitudes');
    }
};
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('solicitudes', function (Blueprint $table) {

            $table->enum('situacion_hallazgo', [
                'En posesion',
                'Localizado',
                'Entregado a seguridad'
            ])->nullable();

            $table->string('ubicacion_hallazgo', 255)
                  ->nullable();

            $table->decimal('latitud', 10, 7)
                  ->nullable();

            $table->decimal('longitud', 10, 7)
                  ->nullable();

            $table->decimal('precision_gps', 10, 2)
                  ->nullable();

            $table->timestamp('fecha_entrega')
                  ->nullable();

        });
    }

    public function down(): void
    {
        Schema::table('solicitudes', function (Blueprint $table) {

            $table->dropColumn([
                'situacion_hallazgo',
                'ubicacion_hallazgo',
                'latitud',
                'longitud',
                'precision_gps',
                'fecha_entrega'
            ]);

        });
    }
};
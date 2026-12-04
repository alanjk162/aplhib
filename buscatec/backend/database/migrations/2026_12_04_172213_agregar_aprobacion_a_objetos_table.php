<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('objetos', function (Blueprint $table) {

            $table->enum('estado_aprobacion', [
                'Pendiente',
                'Aprobada',
                'Rechazada'
            ])->default('Pendiente');

            $table->text('motivo_rechazo')->nullable();

            $table->foreignId('revisado_por')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('fecha_aprobacion')
                ->nullable();
        });

        DB::table('objetos')->update([
            'estado_aprobacion' => 'Aprobada'
        ]);
    }

    public function down(): void
    {
        Schema::table('objetos', function (Blueprint $table) {

            $table->dropConstrainedForeignId('revisado_por');

            $table->dropColumn([
                'estado_aprobacion',
                'motivo_rechazo',
                'fecha_aprobacion'
            ]);
        });
    }
};
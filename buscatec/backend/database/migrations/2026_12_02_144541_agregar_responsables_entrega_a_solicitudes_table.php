<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('solicitudes', function (Blueprint $table) {

            $table->foreignId('receptor_id')
                ->nullable()
                ->constrained('users')
                ->restrictOnDelete();

            $table->foreignId('responsable_entrega_id')
                ->nullable()
                ->constrained('users')
                ->restrictOnDelete();

            $table->text('observaciones_entrega')
                ->nullable();

        });
    }

    public function down(): void
    {
        Schema::table('solicitudes', function (Blueprint $table) {

            $table->dropConstrainedForeignId('receptor_id');

            $table->dropConstrainedForeignId('responsable_entrega_id');

            $table->dropColumn('observaciones_entrega');

        });
    }
};
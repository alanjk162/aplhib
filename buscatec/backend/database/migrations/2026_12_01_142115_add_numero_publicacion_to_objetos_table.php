<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Agregar el número visible de publicación
        Schema::table('objetos', function (Blueprint $table) {
            $table->unsignedInteger('numero_publicacion')
                ->nullable()
                ->unique();
        });

        // Numerar también los objetos que ya existen
        $numero = 1;

        foreach (
            DB::table('objetos')
                ->orderBy('id')
                ->get(['id']) as $objeto
        ) {
            DB::table('objetos')
                ->where('id', $objeto->id)
                ->update([
                    'numero_publicacion' => $numero
                ]);

            $numero++;
        }
    }

    public function down(): void
    {
        Schema::table('objetos', function (Blueprint $table) {
            $table->dropUnique(['numero_publicacion']);
            $table->dropColumn('numero_publicacion');
        });
    }
};
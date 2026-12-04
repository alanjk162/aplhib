<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('conversaciones', function (Blueprint $table) {

            $table->id();

            $table->foreignId('usuario_uno_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->foreignId('usuario_dos_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->unique([
                'usuario_uno_id',
                'usuario_dos_id'
            ]);

            $table->timestamps();

        });
    }

    public function down(): void
    {
        Schema::dropIfExists('conversaciones');
    }
};
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mensajes_chat', function (Blueprint $table) {

            $table->id();

            $table->foreignId('conversacion_id')
                ->constrained('conversaciones')
                ->cascadeOnDelete();

            $table->foreignId('remitente_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->text('mensaje');

            $table->timestamp('leido_en')
                ->nullable();

            $table->timestamps();

            $table->index([
                'conversacion_id',
                'leido_en'
            ]);

        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mensajes_chat');
    }
};
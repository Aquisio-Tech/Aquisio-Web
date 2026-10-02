<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('configuracao_sistema', function (Blueprint $table): void {
            $table->id();
            $table->string('chave', 100)->unique();
            $table->json('valor');
            $table->string('descricao', 255)->nullable();
            $table->dateTime('atualizado_em')->useCurrent()->useCurrentOnUpdate();
            $table->unsignedBigInteger('atualizado_por')->nullable();
            $table->foreign('atualizado_por')->references('id')->on('usuario')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('configuracao_sistema');
    }
};

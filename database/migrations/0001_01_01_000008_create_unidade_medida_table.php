<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('unidade_medida', function (Blueprint $table) {
            $table->id();
            $table->string('sigla', 10);
            $table->string('descricao', 100);
            $table->string('tipo', 30);
            $table->boolean('status')->default(true);
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique('sigla', 'uk_unidade_medida_sigla');
            $table->index('tipo', 'idx_unidade_medida_tipo');
            $table->index('status', 'idx_unidade_medida_status');
            $table->index('deletado_em', 'idx_unidade_medida_deletado_em');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('unidade_medida');
    }
};

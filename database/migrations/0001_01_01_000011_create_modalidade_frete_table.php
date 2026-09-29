<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('modalidade_frete', function (Blueprint $table) {
            $table->id();
            $table->string('codigo', 20);
            $table->string('descricao', 100);
            $table->boolean('status')->default(true);
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique('codigo', 'uk_modalidade_frete_codigo');
            $table->unique('descricao', 'uk_modalidade_frete_descricao');
            $table->index('status', 'idx_modalidade_frete_status');
            $table->index('deletado_em', 'idx_modalidade_frete_deletado_em');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('modalidade_frete');
    }
};

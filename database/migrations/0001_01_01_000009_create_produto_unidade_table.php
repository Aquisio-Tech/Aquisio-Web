<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('produto_unidade', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('produto_id');
            $table->unsignedBigInteger('unidade_medida_id');
            $table->decimal('fator_conversao', 15, 6)->default(1);
            $table->decimal('largura', 15, 4)->nullable();
            $table->decimal('comprimento', 15, 4)->nullable();
            $table->decimal('profundidade', 15, 4)->nullable();
            $table->decimal('peso_liquido', 15, 4)->nullable();
            $table->decimal('peso_bruto', 15, 4)->nullable();
            $table->unsignedBigInteger('unidade_dimensao_id')->nullable();
            $table->unsignedBigInteger('unidade_peso_id')->nullable();
            $table->boolean('principal')->default(false);
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique(['produto_id', 'unidade_medida_id'], 'uk_produto_unidade');
            $table->index('produto_id', 'idx_produto_unidade_produto');
            $table->index('unidade_medida_id', 'idx_produto_unidade_unidade');
            $table->index('unidade_dimensao_id', 'idx_produto_unidade_dimensao');
            $table->index('unidade_peso_id', 'idx_produto_unidade_peso');
            $table->index('deletado_em', 'idx_produto_unidade_deletado_em');

            $table->foreign('produto_id', 'fk_produto_unidade_produto')
                ->references('id')->on('produto')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('unidade_medida_id', 'fk_produto_unidade_unidade')
                ->references('id')->on('unidade_medida')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('unidade_dimensao_id', 'fk_produto_unidade_dimensao')
                ->references('id')->on('unidade_medida')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('unidade_peso_id', 'fk_produto_unidade_peso')
                ->references('id')->on('unidade_medida')
                ->onDelete('restrict')->onUpdate('restrict');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('produto_unidade');
    }
};

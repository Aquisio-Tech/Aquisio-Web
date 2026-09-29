<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('produto_fiscal', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('produto_id');
            $table->char('cfop_codigo', 4)->nullable();
            $table->char('cst_codigo', 3)->nullable();
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->index('produto_id', 'idx_produto_fiscal_produto');
            $table->index('cfop_codigo', 'idx_produto_fiscal_cfop');
            $table->index('cst_codigo', 'idx_produto_fiscal_cst');
            $table->index('deletado_em', 'idx_produto_fiscal_deletado_em');

            $table->foreign('produto_id', 'fk_produto_fiscal_produto')
                ->references('id')->on('produto')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('cfop_codigo', 'fk_produto_fiscal_cfop')
                ->references('codigo')->on('cfop')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('cst_codigo', 'fk_produto_fiscal_cst')
                ->references('codigo')->on('cst')
                ->onDelete('restrict')->onUpdate('restrict');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('produto_fiscal');
    }
};

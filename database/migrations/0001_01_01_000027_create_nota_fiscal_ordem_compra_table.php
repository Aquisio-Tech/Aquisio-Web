<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('nota_fiscal_ordem_compra', function (Blueprint $table) {
            $table->unsignedBigInteger('nota_fiscal_id');
            $table->unsignedBigInteger('ordem_compra_id');
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));

            $table->primary(['nota_fiscal_id', 'ordem_compra_id']);
            $table->index('ordem_compra_id', 'idx_nf_oc_ordem');

            $table->foreign('nota_fiscal_id', 'fk_nf_oc_nota_fiscal')
                ->references('id')->on('nota_fiscal')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('ordem_compra_id', 'fk_nf_oc_ordem_compra')
                ->references('id')->on('ordem_compra')
                ->onDelete('restrict')->onUpdate('restrict');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('nota_fiscal_ordem_compra');
    }
};

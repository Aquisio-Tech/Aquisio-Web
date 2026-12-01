<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Permite Ordem de Compra manual sem vínculo artificial a uma solicitação
        Schema::table('ordem_compra', function (Blueprint $table): void {
            $table->dropForeign('fk_ordem_compra_solicitacao');
        });

        Schema::table('ordem_compra', function (Blueprint $table): void {
            $table->unsignedBigInteger('solicitacao_produto_id')->nullable()->change();
            $table->foreign('solicitacao_produto_id', 'fk_ordem_compra_solicitacao')
                ->references('id')->on('solicitacao_produto')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        // 2. Permite consolidar múltiplas cotações do mesmo fornecedor em uma única OC
        if (! Schema::hasTable('ordem_compra_cotacao')) {
            Schema::create('ordem_compra_cotacao', function (Blueprint $table): void {
                $table->id();
                $table->unsignedBigInteger('ordem_compra_id');
                $table->unsignedBigInteger('cotacao_id');
                $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));

                $table->unique(['ordem_compra_id', 'cotacao_id'], 'uk_ordem_compra_cotacao');
                $table->index('cotacao_id', 'idx_ordem_compra_cotacao_cotacao');

                $table->foreign('ordem_compra_id', 'fk_occ_ordem_compra')
                    ->references('id')->on('ordem_compra')
                    ->onDelete('cascade')->onUpdate('restrict');
                $table->foreign('cotacao_id', 'fk_occ_cotacao')
                    ->references('id')->on('cotacao')
                    ->onDelete('restrict')->onUpdate('restrict');
            });

            // Backfill das ordens já existentes que possuem cotacao_id
            $existentes = DB::table('ordem_compra')
                ->whereNotNull('cotacao_id')
                ->whereNull('deletado_em')
                ->select('id', 'cotacao_id')
                ->get();

            foreach ($existentes as $row) {
                DB::table('ordem_compra_cotacao')->insertOrIgnore([
                    'ordem_compra_id' => $row->id,
                    'cotacao_id' => $row->cotacao_id,
                    'criado_em' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('ordem_compra_cotacao');
    }
};

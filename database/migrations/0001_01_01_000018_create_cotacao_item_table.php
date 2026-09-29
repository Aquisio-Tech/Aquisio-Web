<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cotacao_item', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('cotacao_id');
            $table->unsignedBigInteger('solicitacao_produto_item_id');
            $table->unsignedBigInteger('produto_id');
            $table->decimal('quantidade_solicitada', 15, 6);
            $table->unsignedBigInteger('condicao_pagamento_sugerida_id')->nullable();
            $table->unsignedInteger('prazo_entrega_sugerido')->nullable();
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique(['cotacao_id', 'solicitacao_produto_item_id'], 'uk_cotacao_item_solicitacao_item');
            $table->index('cotacao_id', 'idx_cotacao_item_cotacao');
            $table->index('solicitacao_produto_item_id', 'idx_cotacao_item_solicitacao_item');
            $table->index('produto_id', 'idx_cotacao_item_produto');
            $table->index('condicao_pagamento_sugerida_id', 'idx_cotacao_item_condicao_pagamento');
            $table->index('deletado_em', 'idx_cotacao_item_deletado_em');

            $table->foreign('condicao_pagamento_sugerida_id', 'fk_cotacao_item_condicao_pagamento')
                ->references('id')->on('condicao_pagamento')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('cotacao_id', 'fk_cotacao_item_cotacao')
                ->references('id')->on('cotacao')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('produto_id', 'fk_cotacao_item_produto')
                ->references('id')->on('produto')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('solicitacao_produto_item_id', 'fk_cotacao_item_solicitacao_item')
                ->references('id')->on('solicitacao_produto_item')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        DB::statement('ALTER TABLE `cotacao_item` ADD CONSTRAINT `chk_cotacao_item_prazo` CHECK (((`prazo_entrega_sugerido` is null) or (`prazo_entrega_sugerido` >= 0)))');
        DB::statement('ALTER TABLE `cotacao_item` ADD CONSTRAINT `chk_cotacao_item_quantidade` CHECK ((`quantidade_solicitada` > 0))');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE `cotacao_item` DROP CONSTRAINT `chk_cotacao_item_prazo`');
        DB::statement('ALTER TABLE `cotacao_item` DROP CONSTRAINT `chk_cotacao_item_quantidade`');
        Schema::dropIfExists('cotacao_item');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ordem_compra_item', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('ordem_compra_id');
            $table->unsignedBigInteger('produto_id');
            $table->decimal('quantidade', 15, 6);
            $table->decimal('preco_unitario', 18, 4);
            $table->unsignedBigInteger('condicao_pagamento_confirmada_id')->nullable();
            $table->unsignedInteger('prazo_entrega')->nullable();
            $table->string('status', 30)->default('pendente');
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->index('ordem_compra_id', 'idx_ordem_compra_item_ordem');
            $table->index('produto_id', 'idx_ordem_compra_item_produto');
            $table->index('condicao_pagamento_confirmada_id', 'idx_ordem_compra_item_condicao_pagamento');
            $table->index('status', 'idx_ordem_compra_item_status');
            $table->index('deletado_em', 'idx_ordem_compra_item_deletado_em');

            $table->foreign('condicao_pagamento_confirmada_id', 'fk_ordem_compra_item_condicao_pagamento')
                ->references('id')->on('condicao_pagamento')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('ordem_compra_id', 'fk_ordem_compra_item_ordem')
                ->references('id')->on('ordem_compra')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('produto_id', 'fk_ordem_compra_item_produto')
                ->references('id')->on('produto')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        DB::statement('ALTER TABLE `ordem_compra_item` ADD CONSTRAINT `chk_ordem_compra_item_prazo` CHECK (((`prazo_entrega` is null) or (`prazo_entrega` >= 0)))');
        DB::statement('ALTER TABLE `ordem_compra_item` ADD CONSTRAINT `chk_ordem_compra_item_preco` CHECK ((`preco_unitario` >= 0))');
        DB::statement('ALTER TABLE `ordem_compra_item` ADD CONSTRAINT `chk_ordem_compra_item_quantidade` CHECK ((`quantidade` > 0))');
        DB::statement("ALTER TABLE `ordem_compra_item` ADD CONSTRAINT `chk_ordem_compra_item_status` CHECK ((`status` in ('pendente','parcial','atendido','cancelado')))");
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE `ordem_compra_item` DROP CONSTRAINT `chk_ordem_compra_item_prazo`');
        DB::statement('ALTER TABLE `ordem_compra_item` DROP CONSTRAINT `chk_ordem_compra_item_preco`');
        DB::statement('ALTER TABLE `ordem_compra_item` DROP CONSTRAINT `chk_ordem_compra_item_quantidade`');
        DB::statement('ALTER TABLE `ordem_compra_item` DROP CONSTRAINT `chk_ordem_compra_item_status`');
        Schema::dropIfExists('ordem_compra_item');
    }
};

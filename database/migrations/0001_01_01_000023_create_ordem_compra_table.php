<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ordem_compra', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('numero');
            $table->unsignedBigInteger('cotacao_id')->nullable();
            $table->unsignedBigInteger('solicitacao_produto_id');
            $table->unsignedBigInteger('fornecedor_id');
            $table->unsignedBigInteger('comprador_responsavel_id');
            $table->unsignedBigInteger('aprovador_id')->nullable();
            $table->unsignedBigInteger('condicao_pagamento_id');
            $table->unsignedBigInteger('modalidade_frete_id')->nullable();
            $table->unsignedBigInteger('transportadora_id')->nullable();
            $table->unsignedInteger('prazo_entrega')->nullable();
            $table->decimal('valor_total', 18, 2)->default(0);
            $table->string('status', 30)->default('aberto');
            $table->dateTime('data_emissao')->nullable();
            $table->dateTime('data_autorizacao')->nullable();
            $table->dateTime('data_envio')->nullable();
            $table->boolean('aceite_fornecedor')->default(false);
            $table->dateTime('data_aceite_fornecedor')->nullable();
            $table->text('observacao')->nullable();
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique('numero', 'uk_ordem_compra_numero');
            $table->index('cotacao_id', 'idx_ordem_compra_cotacao');
            $table->index('solicitacao_produto_id', 'idx_ordem_compra_solicitacao');
            $table->index('fornecedor_id', 'idx_ordem_compra_fornecedor');
            $table->index('comprador_responsavel_id', 'idx_ordem_compra_comprador');
            $table->index('aprovador_id', 'idx_ordem_compra_aprovador');
            $table->index('condicao_pagamento_id', 'idx_ordem_compra_condicao_pagamento');
            $table->index('modalidade_frete_id', 'idx_ordem_compra_modalidade_frete');
            $table->index('transportadora_id', 'idx_ordem_compra_transportadora');
            $table->index('status', 'idx_ordem_compra_status');
            $table->index('deletado_em', 'idx_ordem_compra_deletado_em');

            $table->foreign('aprovador_id', 'fk_ordem_compra_aprovador')
                ->references('id')->on('usuario')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('comprador_responsavel_id', 'fk_ordem_compra_comprador')
                ->references('id')->on('usuario')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('condicao_pagamento_id', 'fk_ordem_compra_condicao_pagamento')
                ->references('id')->on('condicao_pagamento')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('cotacao_id', 'fk_ordem_compra_cotacao')
                ->references('id')->on('cotacao')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('fornecedor_id', 'fk_ordem_compra_fornecedor')
                ->references('id')->on('fornecedor')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('modalidade_frete_id', 'fk_ordem_compra_modalidade_frete')
                ->references('id')->on('modalidade_frete')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('solicitacao_produto_id', 'fk_ordem_compra_solicitacao')
                ->references('id')->on('solicitacao_produto')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('transportadora_id', 'fk_ordem_compra_transportadora')
                ->references('id')->on('transportadora')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        DB::statement('ALTER TABLE `ordem_compra` ADD CONSTRAINT `chk_ordem_compra_prazo` CHECK (((`prazo_entrega` is null) or (`prazo_entrega` >= 0)))');
        DB::statement("ALTER TABLE `ordem_compra` ADD CONSTRAINT `chk_ordem_compra_status` CHECK ((`status` in ('aberto','autorizado','enviado','parcialmente_atendido','concluido','cancelado')))");
        DB::statement('ALTER TABLE `ordem_compra` ADD CONSTRAINT `chk_ordem_compra_valor_total` CHECK ((`valor_total` >= 0))');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE `ordem_compra` DROP CONSTRAINT `chk_ordem_compra_prazo`');
        DB::statement('ALTER TABLE `ordem_compra` DROP CONSTRAINT `chk_ordem_compra_status`');
        DB::statement('ALTER TABLE `ordem_compra` DROP CONSTRAINT `chk_ordem_compra_valor_total`');
        Schema::dropIfExists('ordem_compra');
    }
};

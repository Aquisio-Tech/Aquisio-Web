<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cotacao_proposta_historico', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('cotacao_fornecedor_id');
            $table->unsignedBigInteger('cotacao_item_id');
            $table->unsignedInteger('numero_envio');
            $table->string('modelo_ofertado', 255)->nullable();
            $table->decimal('quantidade_disponivel', 15, 6)->default(0);
            $table->boolean('disponivel')->default(false);
            $table->decimal('preco_unitario', 18, 4)->nullable();
            $table->decimal('valor_impostos', 18, 2)->default(0);
            $table->decimal('taxas_adicionais', 18, 2)->default(0);
            $table->unsignedBigInteger('condicao_pagamento_ofertada_id')->nullable();
            $table->unsignedInteger('prazo_entrega')->nullable();
            $table->string('garantia', 255)->nullable();
            $table->text('observacao')->nullable();
            $table->boolean('vencedora')->default(false);
            $table->dateTime('data_arquivamento')->default(DB::raw('CURRENT_TIMESTAMP'));

            $table->unique(['cotacao_fornecedor_id', 'cotacao_item_id', 'numero_envio'], 'uk_cotacao_proposta_historico_envio');
            $table->index('cotacao_fornecedor_id', 'idx_cotacao_proposta_historico_convite');
            $table->index('cotacao_item_id', 'idx_cotacao_proposta_historico_item');
            $table->index('condicao_pagamento_ofertada_id', 'idx_cotacao_proposta_historico_condicao_pagamento');
            $table->index('data_arquivamento', 'idx_cotacao_proposta_historico_data');

            $table->foreign('condicao_pagamento_ofertada_id', 'fk_cotacao_proposta_historico_condicao_pagamento')
                ->references('id')->on('condicao_pagamento')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('cotacao_fornecedor_id', 'fk_cotacao_proposta_historico_convite')
                ->references('id')->on('cotacao_fornecedor')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('cotacao_item_id', 'fk_cotacao_proposta_historico_item')
                ->references('id')->on('cotacao_item')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        DB::statement('ALTER TABLE `cotacao_proposta_historico` ADD CONSTRAINT `chk_cotacao_proposta_historico_envio` CHECK ((`numero_envio` > 0))');
        DB::statement('ALTER TABLE `cotacao_proposta_historico` ADD CONSTRAINT `chk_cotacao_proposta_historico_impostos` CHECK ((`valor_impostos` >= 0))');
        DB::statement('ALTER TABLE `cotacao_proposta_historico` ADD CONSTRAINT `chk_cotacao_proposta_historico_preco` CHECK (((`preco_unitario` is null) or (`preco_unitario` >= 0)))');
        DB::statement('ALTER TABLE `cotacao_proposta_historico` ADD CONSTRAINT `chk_cotacao_proposta_historico_quantidade` CHECK ((`quantidade_disponivel` >= 0))');
        DB::statement('ALTER TABLE `cotacao_proposta_historico` ADD CONSTRAINT `chk_cotacao_proposta_historico_taxas` CHECK ((`taxas_adicionais` >= 0))');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE `cotacao_proposta_historico` DROP CONSTRAINT `chk_cotacao_proposta_historico_envio`');
        DB::statement('ALTER TABLE `cotacao_proposta_historico` DROP CONSTRAINT `chk_cotacao_proposta_historico_impostos`');
        DB::statement('ALTER TABLE `cotacao_proposta_historico` DROP CONSTRAINT `chk_cotacao_proposta_historico_preco`');
        DB::statement('ALTER TABLE `cotacao_proposta_historico` DROP CONSTRAINT `chk_cotacao_proposta_historico_quantidade`');
        DB::statement('ALTER TABLE `cotacao_proposta_historico` DROP CONSTRAINT `chk_cotacao_proposta_historico_taxas`');
        Schema::dropIfExists('cotacao_proposta_historico');
    }
};

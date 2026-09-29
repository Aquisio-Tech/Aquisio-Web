<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cotacao_fornecedor', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('cotacao_id');
            $table->unsignedBigInteger('fornecedor_id');
            $table->dateTime('token_expira_em')->nullable();
            $table->string('status_convite', 30)->default('pendente');
            $table->dateTime('data_envio')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('data_visualizacao')->nullable();
            $table->dateTime('data_resposta')->nullable();
            $table->unsignedBigInteger('transportadora_id')->nullable();
            $table->unsignedBigInteger('modalidade_frete_id')->nullable();
            $table->date('validade_proposta')->nullable();
            $table->unsignedInteger('numero_envios')->default(0);
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique(['cotacao_id', 'fornecedor_id'], 'uk_cotacao_fornecedor');
            $table->index('cotacao_id', 'idx_cotacao_fornecedor_cotacao');
            $table->index('fornecedor_id', 'idx_cotacao_fornecedor_fornecedor');
            $table->index('status_convite', 'idx_cotacao_fornecedor_status');
            $table->index('transportadora_id', 'idx_cotacao_fornecedor_transportadora');
            $table->index('modalidade_frete_id', 'idx_cotacao_fornecedor_modalidade_frete');
            $table->index('deletado_em', 'idx_cotacao_fornecedor_deletado_em');

            $table->foreign('cotacao_id', 'fk_cotacao_fornecedor_cotacao')
                ->references('id')->on('cotacao')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('fornecedor_id', 'fk_cotacao_fornecedor_fornecedor')
                ->references('id')->on('fornecedor')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('modalidade_frete_id', 'fk_cotacao_fornecedor_modalidade_frete')
                ->references('id')->on('modalidade_frete')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('transportadora_id', 'fk_cotacao_fornecedor_transportadora')
                ->references('id')->on('transportadora')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        // BINARY(32) exato (igual ao DDL original): ->binary() do Laravel gera VARBINARY no MySQL
        DB::statement('ALTER TABLE `cotacao_fornecedor` ADD COLUMN `token_acesso_hash` BINARY(32) NOT NULL AFTER `fornecedor_id`');
        DB::statement('ALTER TABLE `cotacao_fornecedor` ADD UNIQUE KEY `uk_cotacao_fornecedor_token` (`token_acesso_hash`)');

        DB::statement("ALTER TABLE `cotacao_fornecedor` ADD CONSTRAINT `chk_cotacao_fornecedor_status` CHECK ((`status_convite` in ('pendente','visualizado','respondido','recusado')))");
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE `cotacao_fornecedor` DROP CONSTRAINT `chk_cotacao_fornecedor_status`');
        Schema::dropIfExists('cotacao_fornecedor');
    }
};

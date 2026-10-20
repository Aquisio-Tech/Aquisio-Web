<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('nota_fiscal', function (Blueprint $table) {
            $table->id();
            $table->char('chave_acesso', 44);
            $table->string('serie', 10);
            $table->unsignedBigInteger('numero');
            $table->unsignedBigInteger('fornecedor_id');
            $table->unsignedBigInteger('usuario_responsavel_id');
            $table->dateTime('data_emissao');
            $table->dateTime('data_entrada')->nullable();
            $table->unsignedBigInteger('modalidade_frete_id')->nullable();
            $table->unsignedBigInteger('transportadora_id')->nullable();
            $table->decimal('peso', 15, 4)->nullable();
            $table->string('natureza_operacao', 255)->nullable();
            $table->decimal('valor_produtos', 18, 2)->default(0);
            $table->decimal('valor_desconto', 18, 2)->default(0);
            $table->decimal('valor_impostos', 18, 2)->default(0);
            $table->decimal('taxas_adicionais', 18, 2)->default(0);
            $table->decimal('valor_total', 18, 2)->default(0);
            $table->text('observacao')->nullable();
            $table->string('status', 30)->default('nao_lancada');
            $table->mediumText('xml_conteudo');
            // Reservado como NULL; a migration de backfill promove para BINARY(32) NOT NULL.
            $table->binary('xml_hash_sha256')->nullable();
            $table->unsignedBigInteger('xml_tamanho_bytes');
            $table->string('protocolo_autorizacao', 50)->nullable();
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique('chave_acesso', 'uk_nota_fiscal_chave_acesso');
            $table->unique(['fornecedor_id', 'serie', 'numero'], 'uk_nota_fiscal_fornecedor_numero');
            $table->index('fornecedor_id', 'idx_nota_fiscal_fornecedor');
            $table->index('usuario_responsavel_id', 'idx_nota_fiscal_usuario');
            $table->index('modalidade_frete_id', 'idx_nota_fiscal_modalidade_frete');
            $table->index('transportadora_id', 'idx_nota_fiscal_transportadora');
            $table->index('status', 'idx_nota_fiscal_status');
            $table->index('data_emissao', 'idx_nota_fiscal_data_emissao');
            $table->index('deletado_em', 'idx_nota_fiscal_deletado_em');

            $table->foreign('fornecedor_id', 'fk_nota_fiscal_fornecedor')
                ->references('id')->on('fornecedor')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('modalidade_frete_id', 'fk_nota_fiscal_modalidade_frete')
                ->references('id')->on('modalidade_frete')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('transportadora_id', 'fk_nota_fiscal_transportadora')
                ->references('id')->on('transportadora')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('usuario_responsavel_id', 'fk_nota_fiscal_usuario')
                ->references('id')->on('usuario')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        // BINARY(32) exato (igual ao DDL original): ->binary() do Laravel gera VARBINARY no MySQL.
        // Criado como NULL aqui por seguranca (ALTER NOT NULL trava com dados);
        // a migration 2026_10_01_010518 faz backfill e promove para NOT NULL.
        try {
            DB::statement("ALTER TABLE `nota_fiscal` ADD CONSTRAINT `chk_nota_fiscal_chave` CHECK ((regexp_like(`chave_acesso`, '^[0-9]{44}$')))");
            DB::statement('ALTER TABLE `nota_fiscal` ADD CONSTRAINT `chk_nota_fiscal_peso` CHECK (((`peso` is null) or (`peso` >= 0)))');
            DB::statement("ALTER TABLE `nota_fiscal` ADD CONSTRAINT `chk_nota_fiscal_status` CHECK ((`status` in ('nao_lancada','lancada','cancelada')))");
            DB::statement('ALTER TABLE `nota_fiscal` ADD CONSTRAINT `chk_nota_fiscal_valores` CHECK (((`valor_produtos` >= 0) and (`valor_desconto` >= 0) and (`valor_impostos` >= 0) and (`taxas_adicionais` >= 0) and (`valor_total` >= 0)))');
            DB::statement('ALTER TABLE `nota_fiscal` ADD CONSTRAINT `chk_nota_fiscal_xml_tamanho` CHECK ((`xml_tamanho_bytes` > 0))');
        } catch (Throwable) {
        }
    }

    public function down(): void
    {
        try {
            DB::statement('ALTER TABLE `nota_fiscal` DROP CHECK `chk_nota_fiscal_chave`');
            DB::statement('ALTER TABLE `nota_fiscal` DROP CHECK `chk_nota_fiscal_peso`');
            DB::statement('ALTER TABLE `nota_fiscal` DROP CHECK `chk_nota_fiscal_status`');
            DB::statement('ALTER TABLE `nota_fiscal` DROP CHECK `chk_nota_fiscal_valores`');
            DB::statement('ALTER TABLE `nota_fiscal` DROP CHECK `chk_nota_fiscal_xml_tamanho`');
        } catch (Throwable) {
        }
        Schema::dropIfExists('nota_fiscal');
    }
};

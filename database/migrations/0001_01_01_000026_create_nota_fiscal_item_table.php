<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('nota_fiscal_item', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('nota_fiscal_id');
            $table->unsignedBigInteger('produto_id')->nullable();
            $table->string('descricao', 500);
            $table->decimal('quantidade', 15, 6);
            $table->unsignedBigInteger('unidade_id')->nullable();
            $table->decimal('preco_unitario', 18, 4);
            $table->decimal('subtotal', 18, 2);
            $table->char('ncm', 8)->nullable();
            $table->char('cfop', 4)->nullable();
            $table->char('cst', 3)->nullable();
            $table->unsignedBigInteger('ordem_compra_item_id')->nullable();
            $table->unsignedInteger('numero_item_xml');
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique(['nota_fiscal_id', 'numero_item_xml'], 'uk_nf_item_numero_xml');
            $table->index('nota_fiscal_id', 'idx_nf_item_nota');
            $table->index('produto_id', 'idx_nf_item_produto');
            $table->index('unidade_id', 'idx_nf_item_unidade');
            $table->index('ordem_compra_item_id', 'idx_nf_item_ordem_item');
            $table->index('deletado_em', 'idx_nf_item_deletado_em');

            $table->foreign('nota_fiscal_id', 'fk_nf_item_nota_fiscal')
                ->references('id')->on('nota_fiscal')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('ordem_compra_item_id', 'fk_nf_item_ordem_item')
                ->references('id')->on('ordem_compra_item')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('produto_id', 'fk_nf_item_produto')
                ->references('id')->on('produto')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('unidade_id', 'fk_nf_item_unidade')
                ->references('id')->on('unidade_medida')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        try {
            DB::statement("ALTER TABLE `nota_fiscal_item` ADD CONSTRAINT `chk_nf_item_cfop` CHECK (((`cfop` is null) or (regexp_like(`cfop`, '^[0-9]{4}$'))))");
            DB::statement("ALTER TABLE `nota_fiscal_item` ADD CONSTRAINT `chk_nf_item_cst` CHECK (((`cst` is null) or (regexp_like(`cst`, '^[0-9]{3}$'))))");
            DB::statement("ALTER TABLE `nota_fiscal_item` ADD CONSTRAINT `chk_nf_item_ncm` CHECK (((`ncm` is null) or (regexp_like(`ncm`, '^[0-9]{8}$'))))");
            DB::statement('ALTER TABLE `nota_fiscal_item` ADD CONSTRAINT `chk_nf_item_numero_xml` CHECK ((`numero_item_xml` > 0))');
            DB::statement('ALTER TABLE `nota_fiscal_item` ADD CONSTRAINT `chk_nf_item_preco` CHECK ((`preco_unitario` >= 0))');
            DB::statement('ALTER TABLE `nota_fiscal_item` ADD CONSTRAINT `chk_nf_item_quantidade` CHECK ((`quantidade` > 0))');
            DB::statement('ALTER TABLE `nota_fiscal_item` ADD CONSTRAINT `chk_nf_item_subtotal` CHECK ((`subtotal` >= 0))');
        } catch (Throwable) {
        }
    }

    public function down(): void
    {
        try {
            DB::statement('ALTER TABLE `nota_fiscal_item` DROP CHECK `chk_nf_item_cfop`');
            DB::statement('ALTER TABLE `nota_fiscal_item` DROP CHECK `chk_nf_item_cst`');
            DB::statement('ALTER TABLE `nota_fiscal_item` DROP CHECK `chk_nf_item_ncm`');
            DB::statement('ALTER TABLE `nota_fiscal_item` DROP CHECK `chk_nf_item_numero_xml`');
            DB::statement('ALTER TABLE `nota_fiscal_item` DROP CHECK `chk_nf_item_preco`');
            DB::statement('ALTER TABLE `nota_fiscal_item` DROP CHECK `chk_nf_item_quantidade`');
            DB::statement('ALTER TABLE `nota_fiscal_item` DROP CHECK `chk_nf_item_subtotal`');
        } catch (Throwable) {
        }
        Schema::dropIfExists('nota_fiscal_item');
    }
};

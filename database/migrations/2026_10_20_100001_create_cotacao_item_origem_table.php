<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cotacao_item', function (Blueprint $table) {
            $table->unsignedBigInteger('solicitacao_produto_item_id')->nullable()->change();
        });

        Schema::create('cotacao_item_origem', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('cotacao_item_id');
            $table->unsignedBigInteger('solicitacao_produto_item_id');
            $table->decimal('quantidade_aplicada', 15, 6);
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));

            $table->unique(['cotacao_item_id', 'solicitacao_produto_item_id'], 'uk_cotacao_item_origem');
            $table->index('solicitacao_produto_item_id', 'idx_cotacao_item_origem_solicitacao_item');

            $table->foreign('cotacao_item_id', 'fk_cotacao_item_origem_cotacao_item')
                ->references('id')->on('cotacao_item')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('solicitacao_produto_item_id', 'fk_cotacao_item_origem_solicitacao_item')
                ->references('id')->on('solicitacao_produto_item')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        DB::statement('INSERT INTO `cotacao_item_origem` (`cotacao_item_id`, `solicitacao_produto_item_id`, `quantidade_aplicada`) SELECT `id`, `solicitacao_produto_item_id`, `quantidade_solicitada` FROM `cotacao_item` WHERE `solicitacao_produto_item_id` IS NOT NULL');
        DB::statement('ALTER TABLE `cotacao_item_origem` ADD CONSTRAINT `chk_cotacao_item_origem_quantidade` CHECK (`quantidade_aplicada` > 0)');
    }

    public function down(): void
    {
        if (DB::table('cotacao_item')->whereNull('solicitacao_produto_item_id')->exists()) {
            throw new RuntimeException('Rollback blocked: cotacao_item rows without a legacy solicitacao_produto_item_id cannot be represented by the original schema. Remove or migrate those rows before retrying.');
        }

        DB::statement('ALTER TABLE `cotacao_item_origem` DROP CHECK `chk_cotacao_item_origem_quantidade`');
        Schema::dropIfExists('cotacao_item_origem');

        Schema::table('cotacao_item', function (Blueprint $table) {
            $table->unsignedBigInteger('solicitacao_produto_item_id')->nullable(false)->change();
        });
    }
};

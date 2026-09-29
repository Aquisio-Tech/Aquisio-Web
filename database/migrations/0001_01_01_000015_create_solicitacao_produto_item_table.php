<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('solicitacao_produto_item', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('solicitacao_produto_id');
            $table->unsignedBigInteger('produto_id');
            $table->decimal('quantidade', 15, 6);
            $table->text('observacao')->nullable();
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->index('solicitacao_produto_id', 'idx_solicitacao_produto_item_solicitacao');
            $table->index('produto_id', 'idx_solicitacao_produto_item_produto');
            $table->index('deletado_em', 'idx_solicitacao_produto_item_deletado_em');

            $table->foreign('solicitacao_produto_id', 'fk_solicitacao_produto_item_solicitacao')
                ->references('id')->on('solicitacao_produto')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('produto_id', 'fk_solicitacao_produto_item_produto')
                ->references('id')->on('produto')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        DB::statement('ALTER TABLE `solicitacao_produto_item` ADD CONSTRAINT `chk_solicitacao_produto_item_quantidade` CHECK ((`quantidade` > 0))');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE `solicitacao_produto_item` DROP CONSTRAINT `chk_solicitacao_produto_item_quantidade`');
        Schema::dropIfExists('solicitacao_produto_item');
    }
};

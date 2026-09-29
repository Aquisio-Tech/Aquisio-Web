<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cotacao', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('numero');
            $table->unsignedBigInteger('solicitacao_produto_id');
            $table->unsignedBigInteger('comprador_responsavel_id');
            $table->dateTime('data_abertura')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('data_encerramento')->nullable();
            $table->string('status', 30)->default('aberto');
            $table->text('observacao')->nullable();
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique('numero', 'uk_cotacao_numero');
            $table->index('solicitacao_produto_id', 'idx_cotacao_solicitacao');
            $table->index('comprador_responsavel_id', 'idx_cotacao_comprador');
            $table->index('status', 'idx_cotacao_status');
            $table->index('data_abertura', 'idx_cotacao_data_abertura');
            $table->index('deletado_em', 'idx_cotacao_deletado_em');

            $table->foreign('comprador_responsavel_id', 'fk_cotacao_comprador')
                ->references('id')->on('usuario')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('solicitacao_produto_id', 'fk_cotacao_solicitacao')
                ->references('id')->on('solicitacao_produto')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        DB::statement('ALTER TABLE `cotacao` ADD CONSTRAINT `chk_cotacao_datas` CHECK (((`data_encerramento` is null) or (`data_encerramento` >= `data_abertura`)))');
        DB::statement("ALTER TABLE `cotacao` ADD CONSTRAINT `chk_cotacao_status` CHECK ((`status` in ('aberto','fechado','concluido','cancelado')))");
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE `cotacao` DROP CONSTRAINT `chk_cotacao_datas`');
        DB::statement('ALTER TABLE `cotacao` DROP CONSTRAINT `chk_cotacao_status`');
        Schema::dropIfExists('cotacao');
    }
};

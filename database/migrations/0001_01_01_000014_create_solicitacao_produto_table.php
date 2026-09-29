<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('solicitacao_produto', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('numero');
            $table->unsignedBigInteger('departamento_solicitante_id');
            $table->unsignedBigInteger('usuario_solicitante_id');
            $table->unsignedBigInteger('gerente_responsavel_id')->nullable();
            $table->text('justificativa');
            $table->string('status', 30)->default('aberto');
            $table->dateTime('data_autorizacao')->nullable();
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique('numero', 'uk_solicitacao_produto_numero');
            $table->index('departamento_solicitante_id', 'idx_solicitacao_produto_departamento');
            $table->index('usuario_solicitante_id', 'idx_solicitacao_produto_usuario');
            $table->index('gerente_responsavel_id', 'idx_solicitacao_produto_gerente');
            $table->index('status', 'idx_solicitacao_produto_status');
            $table->index('deletado_em', 'idx_solicitacao_produto_deletado_em');

            $table->foreign('departamento_solicitante_id', 'fk_solicitacao_produto_departamento')
                ->references('id')->on('departamento')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('usuario_solicitante_id', 'fk_solicitacao_produto_usuario')
                ->references('id')->on('usuario')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('gerente_responsavel_id', 'fk_solicitacao_produto_gerente')
                ->references('id')->on('usuario')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        DB::statement("ALTER TABLE `solicitacao_produto` ADD CONSTRAINT `chk_solicitacao_produto_status` CHECK ((`status` in ('aberto','autorizado','em_cotacao','concluido','cancelado')))");
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE `solicitacao_produto` DROP CONSTRAINT `chk_solicitacao_produto_status`');
        Schema::dropIfExists('solicitacao_produto');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notificacao', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('usuario_destinatario_id');
            $table->string('assunto', 255);
            $table->text('mensagem');
            $table->string('categoria', 30);
            $table->boolean('lida')->default(false);
            $table->dateTime('data_leitura')->nullable();
            $table->dateTime('data')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->index('usuario_destinatario_id', 'idx_notificacao_usuario');
            $table->index('lida', 'idx_notificacao_lida');
            $table->index('categoria', 'idx_notificacao_categoria');
            $table->index('data', 'idx_notificacao_data');
            $table->index('deletado_em', 'idx_notificacao_deletado_em');

            $table->foreign('usuario_destinatario_id', 'fk_notificacao_usuario')
                ->references('id')->on('usuario')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        DB::statement("ALTER TABLE `notificacao` ADD CONSTRAINT `chk_notificacao_categoria` CHECK ((`categoria` in ('solicitacao','cotacao','ordem','nota','alerta','sistema')))");
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE `notificacao` DROP CONSTRAINT `chk_notificacao_categoria`');
        Schema::dropIfExists('notificacao');
    }
};

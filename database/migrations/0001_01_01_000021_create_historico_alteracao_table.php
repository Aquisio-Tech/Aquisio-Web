<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('historico_alteracao', function (Blueprint $table) {
            $table->id();
            $table->string('entidade', 100);
            $table->unsignedBigInteger('entidade_id');
            $table->unsignedBigInteger('usuario_responsavel_id');
            $table->string('evento', 30);
            $table->string('campo_alterado', 100)->nullable();
            $table->longText('valor_anterior')->nullable();
            $table->longText('valor_atual')->nullable();
            $table->json('detalhes')->nullable();
            $table->dateTime('data_hora')->default(DB::raw('CURRENT_TIMESTAMP'));

            $table->index(['entidade', 'entidade_id'], 'idx_historico_entidade');
            $table->index('usuario_responsavel_id', 'idx_historico_usuario');
            $table->index('evento', 'idx_historico_evento');
            $table->index('data_hora', 'idx_historico_data_hora');

            $table->foreign('usuario_responsavel_id', 'fk_historico_usuario')
                ->references('id')->on('usuario')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        DB::statement("ALTER TABLE `historico_alteracao` ADD CONSTRAINT `chk_historico_evento` CHECK ((`evento` in ('criacao','edicao','inativacao','reativacao','exclusao')))");
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE `historico_alteracao` DROP CONSTRAINT `chk_historico_evento`');
        Schema::dropIfExists('historico_alteracao');
    }
};

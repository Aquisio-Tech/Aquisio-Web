<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cotacao', function (Blueprint $table) {
            $table->unsignedBigInteger('solicitacao_produto_id')->nullable()->change();
        });

        Schema::create('cotacao_solicitacao_produto', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('cotacao_id');
            $table->unsignedBigInteger('solicitacao_produto_id');
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));

            $table->unique(['cotacao_id', 'solicitacao_produto_id'], 'uk_cotacao_solicitacao_produto');
            $table->index('solicitacao_produto_id', 'idx_cotacao_solicitacao_produto_solicitacao');

            $table->foreign('cotacao_id', 'fk_cotacao_solicitacao_produto_cotacao')
                ->references('id')->on('cotacao')
                ->onDelete('restrict')->onUpdate('restrict');
            $table->foreign('solicitacao_produto_id', 'fk_cotacao_solicitacao_produto_solicitacao')
                ->references('id')->on('solicitacao_produto')
                ->onDelete('restrict')->onUpdate('restrict');
        });

        DB::statement('INSERT INTO `cotacao_solicitacao_produto` (`cotacao_id`, `solicitacao_produto_id`) SELECT `id`, `solicitacao_produto_id` FROM `cotacao` WHERE `solicitacao_produto_id` IS NOT NULL');
    }

    public function down(): void
    {
        if (DB::table('cotacao')->whereNull('solicitacao_produto_id')->exists()) {
            throw new RuntimeException('Rollback blocked: cotacao rows without a legacy solicitacao_produto_id cannot be represented by the original schema. Remove or migrate those rows before retrying.');
        }

        Schema::dropIfExists('cotacao_solicitacao_produto');

        Schema::table('cotacao', function (Blueprint $table) {
            $table->unsignedBigInteger('solicitacao_produto_id')->nullable(false)->change();
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('produto', function (Blueprint $table) {
            $table->id();
            $table->string('codigo', 50);
            $table->string('nome', 150);
            $table->text('descricao')->nullable();
            $table->unsignedBigInteger('categoria_id');
            $table->char('ncm', 8)->nullable();
            $table->boolean('status')->default(true);
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique('codigo', 'uk_produto_codigo');
            $table->index('categoria_id', 'idx_produto_categoria');
            $table->index('ncm', 'idx_produto_ncm');
            $table->index('status', 'idx_produto_status');
            $table->index('deletado_em', 'idx_produto_deletado_em');

            $table->foreign('categoria_id', 'fk_produto_categoria')
                ->references('id')->on('categoria')
                ->onDelete('restrict')->onUpdate('restrict');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('produto');
    }
};

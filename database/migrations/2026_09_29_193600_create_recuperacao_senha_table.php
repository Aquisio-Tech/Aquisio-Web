<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('recuperacao_senha', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('usuario_id')->unique('uk_recuperacao_senha_usuario');
            $table->string('token', 64)->index('idx_recuperacao_senha_token');
            $table->dateTime('expira_em')->index('idx_recuperacao_senha_expira');
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));

            $table->foreign('usuario_id', 'fk_recuperacao_senha_usuario')
                ->references('id')->on('usuario')
                ->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('recuperacao_senha');
    }
};

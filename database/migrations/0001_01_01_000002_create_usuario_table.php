<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('usuario', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('departamento_id');
            $table->string('nome', 150);
            $table->string('email', 255);
            $table->string('senha', 255);
            $table->boolean('status')->default(true);
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique('email', 'uk_usuario_email');
            $table->index('departamento_id', 'idx_usuario_departamento');
            $table->index('status', 'idx_usuario_status');
            $table->index('deletado_em', 'idx_usuario_deletado_em');

            $table->foreign('departamento_id', 'fk_usuario_departamento')
                ->references('id')->on('departamento')
                ->onDelete('restrict')->onUpdate('restrict');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('usuario');
    }
};

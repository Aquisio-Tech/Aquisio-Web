<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categoria', function (Blueprint $table) {
            $table->id();
            $table->string('nome', 100);
            $table->boolean('status')->default(true);
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique('nome', 'uk_categoria_nome');
            $table->index('status', 'idx_categoria_status');
            $table->index('deletado_em', 'idx_categoria_deletado_em');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('categoria');
    }
};

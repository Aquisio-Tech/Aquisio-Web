<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cfop', function (Blueprint $table) {
            $table->char('codigo', 4)->primary();
            $table->string('descricao', 255);
            $table->string('natureza', 255)->nullable();
            $table->boolean('status')->default(true);
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->index('status', 'idx_cfop_status');
            $table->index('deletado_em', 'idx_cfop_deletado_em');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cfop');
    }
};

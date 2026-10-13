<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('unidade_medida', function (Blueprint $table): void {
            $table->dropUnique('uk_unidade_medida_sigla');
            $table->foreignId('empresa_id')->nullable()->after('id')->constrained('empresa')->restrictOnDelete();
            $table->unique(['empresa_id', 'sigla'], 'uk_unidade_medida_empresa_sigla');
        });
    }

    public function down(): void
    {
        Schema::table('unidade_medida', function (Blueprint $table): void {
            $table->dropUnique('uk_unidade_medida_empresa_sigla');
            $table->dropForeign(['empresa_id']);
            $table->dropColumn('empresa_id');
            $table->unique('sigla', 'uk_unidade_medida_sigla');
        });
    }
};

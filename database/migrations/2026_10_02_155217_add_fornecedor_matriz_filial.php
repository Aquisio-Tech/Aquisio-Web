<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * RF05 — vínculo opcional de filial com seu fornecedor matriz.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('fornecedor', function (Blueprint $table): void {
            $table->foreignId('fornecedor_matriz_id')->nullable()->after('nome_responsavel')
                ->constrained('fornecedor')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('fornecedor', function (Blueprint $table): void {
            $table->dropForeign(['fornecedor_matriz_id']);
            $table->dropColumn('fornecedor_matriz_id');
        });
    }
};

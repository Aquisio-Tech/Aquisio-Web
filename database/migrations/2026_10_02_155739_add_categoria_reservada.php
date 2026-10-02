<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * RF08/RF19 — adiciona coluna `reservada` à tabela categoria.
 * Categoria reservada "Transportadora" não pode ser usada em produtos
 * e filtra fornecedores na sugestão de cotação.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('categoria', function (Blueprint $table): void {
            // false = categoria normal; true = reservada (ex: Transportadora)
            $table->boolean('reservada')->default(false)->after('nome');
        });
    }

    public function down(): void
    {
        Schema::table('categoria', function (Blueprint $table): void {
            $table->dropColumn('reservada');
        });
    }
};

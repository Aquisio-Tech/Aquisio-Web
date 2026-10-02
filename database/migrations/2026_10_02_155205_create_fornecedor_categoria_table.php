<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * RF05/RF08 — pivot fornecedor ↔ categoria.
 * Um fornecedor pode ter múltiplas categorias; uma categoria reservada
 * "Transportadora" pode coexistir com outras categorias de mercadoria.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fornecedor_categoria', function (Blueprint $table): void {
            $table->unsignedBigInteger('fornecedor_id');
            $table->unsignedBigInteger('categoria_id');
            $table->primary(['fornecedor_id', 'categoria_id'], 'pk_fornecedor_categoria');
            $table->foreign('fornecedor_id', 'fk_fornecedor_categoria_fornecedor')
                ->references('id')->on('fornecedor')->cascadeOnDelete();
            $table->foreign('categoria_id', 'fk_fornecedor_categoria_categoria')
                ->references('id')->on('categoria')->restrictOnDelete();
            $table->index('categoria_id', 'idx_fornecedor_categoria_categoria');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fornecedor_categoria');
    }
};

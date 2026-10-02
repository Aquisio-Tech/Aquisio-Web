<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * RF06 — tabela de endereço polimórfica, reutilizável por fornecedor
 * e estabelecimento (e qualquer outro cadastro futuro).
 * Para estrangeiros: estado e cidade são texto livre, CEP opcional.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('endereco', function (Blueprint $table): void {
            $table->id();
            // Polimorfismo: endereçavel_type = FQCN do model, endereçavel_id = PK
            $table->string('endereçavel_type', 100);
            $table->unsignedBigInteger('endereçavel_id');
            $table->index(['endereçavel_type', 'endereçavel_id'], 'idx_endereco_morph');
            $table->string('pais', 50)->default('Brasil');
            // Para fornecedores estrangeiros, estado e cidade são texto livre
            $table->string('estado', 100)->nullable();
            $table->string('cidade', 100)->nullable();
            $table->string('cep', 9)->nullable();
            $table->string('logradouro', 255)->nullable();
            $table->string('numero', 20)->nullable();
            $table->string('complemento', 100)->nullable();
            $table->string('bairro', 100)->nullable();
            $table->dateTime('criado_em')->useCurrent();
            $table->dateTime('modificado_em')->useCurrent()->useCurrentOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('endereco');
    }
};

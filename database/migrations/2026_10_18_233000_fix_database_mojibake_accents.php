<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Departamentos
        $departamentos = [
            1 => 'Tecnologia da Informação',
            2 => 'Administração',
            6 => 'Operações',
        ];
        foreach ($departamentos as $id => $nome) {
            DB::table('departamento')->where('id', $id)->update(['nome' => $nome]);
        }

        // 2. Unidade de Medida
        $unidades = [
            6 => 'Metro cúbico',
            7 => 'Peça',
            9 => 'Serviço',
        ];
        foreach ($unidades as $id => $descricao) {
            DB::table('unidade_medida')->where('id', $id)->update(['descricao' => $descricao]);
        }

        // 3. Condição de Pagamento
        $condicoes = [
            1 => 'À Vista',
            12 => 'Cartão de Crédito',
            13 => 'Boleto Bancário 30d',
        ];
        foreach ($condicoes as $id => $descricao) {
            DB::table('condicao_pagamento')->where('id', $id)->update(['descricao' => $descricao]);
        }

        // 4. Solicitação Produto
        DB::table('solicitacao_produto')->where('id', 1)->update([
            'justificativa' => 'Aquisição de monitores e periféricos para modernização do setor de TI',
        ]);
        DB::table('solicitacao_produto')->where('id', 2)->update([
            'justificativa' => 'Reposição trimestral de material de escritório para o setor de compras',
        ]);

        // 5. Modalidade de Frete
        $fretes = [
            1 => 'CIF – Por conta do emitente',
            2 => 'FOB – Por conta do destinatário',
            4 => 'Transporte próprio por conta do emitente',
            5 => 'Transporte próprio por conta do destinatário',
        ];
        foreach ($fretes as $id => $descricao) {
            DB::table('modalidade_frete')->where('id', $id)->update(['descricao' => $descricao]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Safe no-op or revert to previous if necessary
    }
};

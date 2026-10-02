<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * RF17 — Condições de Pagamento.
 * Idempotente: usa updateOrInsert por código.
 */
class CondicaoPagamentoSeeder extends Seeder
{
    private const CONDICOES = [
        ['codigo' => 'AV',       'descricao' => 'À Vista',                'prazo_medio_dias' => 0],
        ['codigo' => '7D',       'descricao' => '7 dias',                 'prazo_medio_dias' => 7],
        ['codigo' => '14D',      'descricao' => '14 dias',                'prazo_medio_dias' => 14],
        ['codigo' => '21D',      'descricao' => '21 dias',                'prazo_medio_dias' => 21],
        ['codigo' => '28D',      'descricao' => '28 dias',                'prazo_medio_dias' => 28],
        ['codigo' => '30D',      'descricao' => '30 dias',                'prazo_medio_dias' => 30],
        ['codigo' => '45D',      'descricao' => '45 dias',                'prazo_medio_dias' => 45],
        ['codigo' => '60D',      'descricao' => '60 dias',                'prazo_medio_dias' => 60],
        ['codigo' => '90D',      'descricao' => '90 dias',                'prazo_medio_dias' => 90],
        ['codigo' => '30/60',    'descricao' => '30/60 dias',             'prazo_medio_dias' => 45],
        ['codigo' => '30/60/90', 'descricao' => '30/60/90 dias',         'prazo_medio_dias' => 60],
        ['codigo' => 'CC',       'descricao' => 'Cartão de Crédito',      'prazo_medio_dias' => 30],
        ['codigo' => 'BOLETO',   'descricao' => 'Boleto Bancário 30d',    'prazo_medio_dias' => 30],
    ];

    public function run(): void
    {
        foreach (self::CONDICOES as $condicao) {
            $where = ['empresa_id' => null, 'codigo' => $condicao['codigo']];
            $values = ['descricao' => $condicao['descricao'], 'dias_medio' => $condicao['prazo_medio_dias'],
                'status' => true, 'deletado_em' => null];
            DB::table('condicao_pagamento')->updateOrInsert($where, $values);
        }
    }
}

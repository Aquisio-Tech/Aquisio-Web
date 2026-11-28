<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * RF16 — Unidades de Medida.
 * Idempotente: usa firstOrCreate para não duplicar registros.
 */
class UnidadeMedidaSeeder extends Seeder
{
    private const UNIDADES = [
        ['codigo' => 'UM001', 'descricao' => 'Unidade',        'sigla' => 'UN', 'tipo' => 'quantidade'],
        ['codigo' => 'UM002', 'descricao' => 'Quilograma',     'sigla' => 'KG', 'tipo' => 'peso'],
        ['codigo' => 'UM003', 'descricao' => 'Litro',          'sigla' => 'L',  'tipo' => 'volume'],
        ['codigo' => 'UM004', 'descricao' => 'Metro',          'sigla' => 'M',  'tipo' => 'comprimento'],
        ['codigo' => 'UM005', 'descricao' => 'Metro quadrado', 'sigla' => 'M2', 'tipo' => 'area'],
        ['codigo' => 'UM006', 'descricao' => 'Metro cúbico',   'sigla' => 'M3', 'tipo' => 'volume'],
        ['codigo' => 'UM007', 'descricao' => 'Peça',           'sigla' => 'PC', 'tipo' => 'quantidade'],
        ['codigo' => 'UM008', 'descricao' => 'Caixa',          'sigla' => 'CX', 'tipo' => 'quantidade'],
        ['codigo' => 'UM009', 'descricao' => 'Serviço',        'sigla' => 'SV', 'tipo' => 'servico'],
    ];

    public function run(): void
    {
        foreach (self::UNIDADES as $unidade) {
            DB::table('unidade_medida')->updateOrInsert(
                ['sigla' => $unidade['sigla']],
                $unidade + ['empresa_id' => null, 'status' => true, 'deletado_em' => null]
            );
        }
    }
}

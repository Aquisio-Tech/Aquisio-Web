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
        ['descricao' => 'Unidade', 'sigla' => 'UN', 'tipo' => 'quantidade'],
        ['descricao' => 'Quilograma', 'sigla' => 'KG', 'tipo' => 'peso'],
        ['descricao' => 'Litro', 'sigla' => 'L', 'tipo' => 'volume'],
        ['descricao' => 'Metro', 'sigla' => 'M', 'tipo' => 'comprimento'],
        ['descricao' => 'Metro quadrado', 'sigla' => 'M2', 'tipo' => 'area'],
        ['descricao' => 'Metro cúbico', 'sigla' => 'M3', 'tipo' => 'volume'],
        ['descricao' => 'Peça', 'sigla' => 'PC', 'tipo' => 'quantidade'],
        ['descricao' => 'Caixa', 'sigla' => 'CX', 'tipo' => 'quantidade'],
        ['descricao' => 'Serviço', 'sigla' => 'SV', 'tipo' => 'servico'],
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

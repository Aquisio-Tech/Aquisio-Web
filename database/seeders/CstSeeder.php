<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * RF14 — CSTs de ICMS mais comuns para NF-e de entrada.
 * Idempotente: usa updateOrInsert por código.
 */
class CstSeeder extends Seeder
{
    /** @var array<int, array{codigo: string, descricao: string}> */
    private const CSTS = [
        // Tributado integralmente
        ['codigo' => '000', 'descricao' => 'Tributada integralmente'],
        ['codigo' => '010', 'descricao' => 'Tributada e com cobrança do ICMS por substituição tributária'],
        ['codigo' => '020', 'descricao' => 'Com redução de base de cálculo'],
        ['codigo' => '030', 'descricao' => 'Isenta ou não tributada e com cobrança do ICMS por ST'],
        ['codigo' => '040', 'descricao' => 'Isenta'],
        ['codigo' => '041', 'descricao' => 'Não tributada'],
        ['codigo' => '050', 'descricao' => 'Suspensão'],
        ['codigo' => '060', 'descricao' => 'ICMS cobrado anteriormente por ST'],
        ['codigo' => '070', 'descricao' => 'Com redução de BC e cobrança do ICMS por ST'],
        ['codigo' => '090', 'descricao' => 'Outros'],
        // Simples Nacional
        ['codigo' => '101', 'descricao' => 'SN – Tributada pelo Simples com permissão de crédito'],
        ['codigo' => '102', 'descricao' => 'SN – Tributada sem permissão de crédito'],
        ['codigo' => '103', 'descricao' => 'SN – Isenção do ICMS para faixa de receita bruta'],
        ['codigo' => '201', 'descricao' => 'SN – Tributada e com cobrança do ICMS por ST'],
        ['codigo' => '300', 'descricao' => 'SN – Imune'],
        ['codigo' => '400', 'descricao' => 'SN – Não tributada'],
        ['codigo' => '500', 'descricao' => 'SN – ICMS cobrado anteriormente por ST ou por antecipação'],
        ['codigo' => '900', 'descricao' => 'SN – Outros'],
    ];

    public function run(): void
    {
        foreach (self::CSTS as $cst) {
            DB::table('cst')->updateOrInsert(
                ['codigo' => $cst['codigo']],
                array_merge($cst, [
                    'status' => true,
                    'criado_em' => now(),
                    'modificado_em' => now(),
                ])
            );
        }
    }
}

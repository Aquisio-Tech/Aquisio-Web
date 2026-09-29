<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class BaselineMigrationSeeder extends Seeder
{
    public function run(): void
    {
        $baselines = [
            '0001_01_01_000001_create_departamento_table',
            '0001_01_01_000002_create_usuario_table',
            '0001_01_01_000003_create_categoria_table',
            '0001_01_01_000004_create_produto_table',
            '0001_01_01_000005_create_cfop_table',
            '0001_01_01_000006_create_cst_table',
            '0001_01_01_000007_create_produto_fiscal_table',
            '0001_01_01_000008_create_unidade_medida_table',
            '0001_01_01_000009_create_produto_unidade_table',
            '0001_01_01_000010_create_condicao_pagamento_table',
            '0001_01_01_000011_create_modalidade_frete_table',
            '0001_01_01_000012_create_transportadora_table',
            '0001_01_01_000013_create_fornecedor_table',
            '0001_01_01_000014_create_solicitacao_produto_table',
            '0001_01_01_000015_create_solicitacao_produto_item_table',
            '0001_01_01_000016_create_cotacao_table',
            '0001_01_01_000017_create_cotacao_fornecedor_table',
            '0001_01_01_000018_create_cotacao_item_table',
            '0001_01_01_000019_create_cotacao_proposta_table',
            '0001_01_01_000020_create_cotacao_proposta_historico_table',
            '0001_01_01_000021_create_historico_alteracao_table',
            '0001_01_01_000022_create_notificacao_table',
            '0001_01_01_000023_create_ordem_compra_table',
            '0001_01_01_000024_create_ordem_compra_item_table',
            '0001_01_01_000025_create_nota_fiscal_table',
            '0001_01_01_000026_create_nota_fiscal_item_table',
            '0001_01_01_000027_create_nota_fiscal_ordem_compra_table',
            '0001_01_01_000028_create_experimentos_table',
        ];

        foreach ($baselines as $migration) {
            DB::table('migrations')->updateOrInsert(
                ['migration' => $migration],
                ['batch' => 1]
            );
        }
    }
}

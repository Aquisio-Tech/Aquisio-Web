<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * RF14 — CFOPs mais comuns para entrada de NF-e (série 1xxx e 2xxx).
 * Idempotente: usa updateOrInsert por código.
 */
class CfopSeeder extends Seeder
{
    /** @var array<int, array{codigo: string, descricao: string, natureza: string}> */
    private const CFOPS = [
        // Compras para industrialização
        ['codigo' => '1101', 'descricao' => 'Compra p/ industrialização ou produção rural', 'natureza' => 'Entrada estadual'],
        ['codigo' => '2101', 'descricao' => 'Compra p/ industrialização ou produção rural', 'natureza' => 'Entrada interestadual'],
        // Compras para comercialização
        ['codigo' => '1102', 'descricao' => 'Compra p/ comercialização', 'natureza' => 'Entrada estadual'],
        ['codigo' => '2102', 'descricao' => 'Compra p/ comercialização', 'natureza' => 'Entrada interestadual'],
        // Compras para uso e consumo
        ['codigo' => '1556', 'descricao' => 'Compra de material p/ uso ou consumo', 'natureza' => 'Entrada estadual'],
        ['codigo' => '2556', 'descricao' => 'Compra de material p/ uso ou consumo', 'natureza' => 'Entrada interestadual'],
        // Compras de ativo imobilizado
        ['codigo' => '1551', 'descricao' => 'Compra de bem p/ o ativo imobilizado', 'natureza' => 'Entrada estadual'],
        ['codigo' => '2551', 'descricao' => 'Compra de bem p/ o ativo imobilizado', 'natureza' => 'Entrada interestadual'],
        // Serviços
        ['codigo' => '1933', 'descricao' => 'Aquisição de serviços de comunicação', 'natureza' => 'Entrada estadual'],
        ['codigo' => '1922', 'descricao' => 'Lançamento efetuado a título de simples faturamento', 'natureza' => 'Entrada estadual'],
        // Devolução / ajuste
        ['codigo' => '1201', 'descricao' => 'Devolução de venda de produção do estabelecimento', 'natureza' => 'Entrada estadual'],
        ['codigo' => '1202', 'descricao' => 'Devolução de venda de mercadoria adquirida ou recebida de terceiros', 'natureza' => 'Entrada estadual'],
    ];

    public function run(): void
    {
        foreach (self::CFOPS as $cfop) {
            DB::table('cfop')->updateOrInsert(
                ['codigo' => $cfop['codigo']],
                array_merge($cfop, [
                    'status' => true,
                    'criado_em' => now(),
                    'modificado_em' => now(),
                ])
            );
        }
    }
}

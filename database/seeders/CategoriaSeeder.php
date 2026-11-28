<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * RF08/RF19 — Categorias base + categoria reservada "Transportadora".
 * Idempotente: usa updateOrInsert por nome.
 */
class CategoriaSeeder extends Seeder
{
    /** @var array<int, array{codigo: string, nome: string, reservada: bool}> */
    private const CATEGORIAS = [
        // Categoria reservada (RF19) — não pode ser usada em produtos
        ['codigo' => 'CAT001', 'nome' => 'Transportadora',           'reservada' => true],
        // Categorias de mercadoria e serviço
        ['codigo' => 'CAT002', 'nome' => 'Material de Escritório',   'reservada' => false],
        ['codigo' => 'CAT003', 'nome' => 'Material de Limpeza',      'reservada' => false],
        ['codigo' => 'CAT004', 'nome' => 'Informática e Tecnologia', 'reservada' => false],
        ['codigo' => 'CAT005', 'nome' => 'Mobiliário e Decoração',   'reservada' => false],
        ['codigo' => 'CAT006', 'nome' => 'Equipamentos Industriais', 'reservada' => false],
        ['codigo' => 'CAT007', 'nome' => 'Serviços Gerais',          'reservada' => false],
        ['codigo' => 'CAT008', 'nome' => 'Manutenção e Reparo',      'reservada' => false],
        ['codigo' => 'CAT009', 'nome' => 'Alimentos e Bebidas',      'reservada' => false],
        ['codigo' => 'CAT010', 'nome' => 'Segurança e EPI',          'reservada' => false],
        ['codigo' => 'CAT011', 'nome' => 'Construção Civil',         'reservada' => false],
    ];

    public function run(): void
    {
        foreach (self::CATEGORIAS as $cat) {
            $where = ['empresa_id' => null, 'nome' => $cat['nome']];
            $values = $cat + ['empresa_id' => null, 'status' => true, 'deletado_em' => null];
            DB::table('categoria')->updateOrInsert($where, $values);
        }
    }
}

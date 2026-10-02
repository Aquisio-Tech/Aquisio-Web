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
    /** @var array<int, array{nome: string, reservada: bool}> */
    private const CATEGORIAS = [
        // Categoria reservada (RF19) — não pode ser usada em produtos
        ['nome' => 'Transportadora', 'reservada' => true],
        // Categorias de mercadoria e serviço
        ['nome' => 'Material de Escritório',      'reservada' => false],
        ['nome' => 'Material de Limpeza',         'reservada' => false],
        ['nome' => 'Informática e Tecnologia',    'reservada' => false],
        ['nome' => 'Mobiliário e Decoração',      'reservada' => false],
        ['nome' => 'Equipamentos Industriais',    'reservada' => false],
        ['nome' => 'Serviços Gerais',             'reservada' => false],
        ['nome' => 'Manutenção e Reparo',         'reservada' => false],
        ['nome' => 'Alimentos e Bebidas',         'reservada' => false],
        ['nome' => 'Segurança e EPI',             'reservada' => false],
        ['nome' => 'Construção Civil',            'reservada' => false],
    ];

    public function run(?int $empresaId = null): void
    {
        foreach (self::CATEGORIAS as $cat) {
            $where = ['nome' => $cat['nome']];
            if ($empresaId !== null) {
                $where['empresa_id'] = $empresaId;
            }

            $values = $cat + ['empresa_id' => $empresaId, 'status' => true, 'deletado_em' => null];
            DB::table('categoria')->updateOrInsert($where, $values);
        }
    }
}

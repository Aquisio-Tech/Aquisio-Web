<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * RF10/RF12/RF13/RF14 — Modalidades de Frete.
 * Idempotente: usa updateOrInsert por código.
 * Modalidades conforme ANTT/SEFAZ brasileiras.
 */
class ModalidadeFreteSeeder extends Seeder
{
    private const MODALIDADES = [
        ['codigo' => 'CIF',      'descricao' => 'CIF — Por conta do emitente'],
        ['codigo' => 'FOB',      'descricao' => 'FOB — Por conta do destinatário'],
        ['codigo' => 'TERCEIROS', 'descricao' => 'Por conta de terceiros'],
        ['codigo' => 'PROPRIO',  'descricao' => 'Transporte próprio por conta do emitente'],
        ['codigo' => 'PROPRIO-D', 'descricao' => 'Transporte próprio por conta do destinatário'],
        ['codigo' => 'SEM',      'descricao' => 'Sem frete'],
    ];

    public function run(): void
    {
        foreach (self::MODALIDADES as $modalidade) {
            $where = ['empresa_id' => null, 'codigo' => $modalidade['codigo']];
            $values = ['descricao' => $modalidade['descricao'], 'status' => true, 'deletado_em' => null];
            DB::table('modalidade_frete')->updateOrInsert($where, $values);
        }
    }
}

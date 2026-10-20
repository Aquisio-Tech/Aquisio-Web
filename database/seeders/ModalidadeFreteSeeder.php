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
        ['codigo' => '0', 'descricao' => '0 — CIF (Por conta do emitente/remetente)'],
        ['codigo' => '1', 'descricao' => '1 — FOB (Por conta do destinatário)'],
        ['codigo' => '2', 'descricao' => '2 — Por conta de terceiros'],
        ['codigo' => '3', 'descricao' => '3 — Transporte próprio por conta do remetente'],
        ['codigo' => '4', 'descricao' => '4 — Transporte próprio por conta do destinatário'],
        ['codigo' => '9', 'descricao' => '9 — Sem frete / Sem transporte'],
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

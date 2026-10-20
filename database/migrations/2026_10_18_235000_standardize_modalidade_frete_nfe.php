<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $modalidades = [
            1 => [
                'codigo' => '0',
                'descricao' => '0 - CIF (Frete por conta do Remetente)',
            ],
            2 => [
                'codigo' => '1',
                'descricao' => '1 - FOB (Frete por conta do Destinatário)',
            ],
            3 => [
                'codigo' => '2',
                'descricao' => '2 - Frete por conta de Terceiros',
            ],
            4 => [
                'codigo' => '3',
                'descricao' => '3 - Transporte próprio por conta do Remetente',
            ],
            5 => [
                'codigo' => '4',
                'descricao' => '4 - Transporte próprio por conta do Destinatário',
            ],
            6 => [
                'codigo' => '9',
                'descricao' => '9 - Sem transporte (Sem ocorrência de frete)',
            ],
        ];

        foreach ($modalidades as $id => $data) {
            DB::table('modalidade_frete')->where('id', $id)->update($data);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Safe revert if needed
    }
};

<?php

namespace Database\Seeders;

use App\Models\Empresa;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DepartamentoSeeder extends Seeder
{
    public function run(?int $empresaId = null): void
    {
        $empresa = $empresaId === null
            ? Empresa::query()->firstOrFail()
            : Empresa::query()->findOrFail($empresaId);
        $deps = [
            ['codigo' => 'TI',  'nome' => 'Tecnologia da Informação'],
            ['codigo' => 'ADM', 'nome' => 'Administração'],
            ['codigo' => 'COM', 'nome' => 'Compras'],
            ['codigo' => 'FIN', 'nome' => 'Financeiro'],
            ['codigo' => 'CTB', 'nome' => 'Contabilidade'],
            ['codigo' => 'OPE', 'nome' => 'Operações'],
            ['codigo' => 'RH',  'nome' => 'Recursos Humanos'],
        ];

        foreach ($deps as $d) {
            DB::table('departamento')->updateOrInsert(
                ['empresa_id' => $empresa->id, 'codigo' => $d['codigo']],
                ['empresa_id' => $empresa->id, 'nome' => $d['nome'], 'status' => 1]
            );
        }
    }
}

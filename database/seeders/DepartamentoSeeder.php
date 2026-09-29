<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DepartamentoSeeder extends Seeder
{
    public function run(): void
    {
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
                ['codigo' => $d['codigo']],
                ['nome' => $d['nome'], 'status' => 1]
            );
        }
    }
}

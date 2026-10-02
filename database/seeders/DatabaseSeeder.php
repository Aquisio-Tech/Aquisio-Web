<?php

namespace Database\Seeders;

use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Usuario;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $empresa = Empresa::firstOrCreate(
            ['cnpj' => '00000000000191'],
            ['razao_social' => 'SCOPI Tecnologia Ltda.', 'nome_fantasia' => 'SCOPI', 'status' => true]
        );
        $matriz = Estabelecimento::firstOrCreate(
            ['empresa_id' => $empresa->id, 'codigo' => 'MATRIZ'],
            ['nome' => 'Matriz', 'cnpj' => '00000000000191', 'matriz' => true, 'status' => true]
        );
        Estabelecimento::firstOrCreate(
            ['empresa_id' => $empresa->id, 'codigo' => 'FILIAL-01'],
            ['nome' => 'Filial 01', 'cnpj' => '00000000000272', 'matriz' => false, 'status' => true]
        );
        app(DepartamentoSeeder::class)->run($empresa->id);

        $dep = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'TI')->firstOrFail();

        Usuario::firstOrCreate(
            ['email' => 'admin@scopi.com'],
            [
                'matricula' => 'ADM001',
                'departamento_id' => $dep->id,
                'empresa_id' => $empresa->id,
                'nome' => 'Administrador SCOPI',
                'senha' => Hash::make('Admin@123456'),
                'contato' => '(11) 99999-9999',
                'perfil' => 'administrador',
                'status' => true,
                'tentativas_falhas' => 0,
            ]
        );
        $admin = Usuario::where('email', 'admin@scopi.com')->firstOrFail();
        $admin->estabelecimentos()->syncWithoutDetaching([$matriz->id => ['departamento_id' => $dep->id, 'perfil' => 'administrador', 'principal' => true, 'status' => true]]);
    }
}

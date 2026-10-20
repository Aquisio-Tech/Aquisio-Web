<?php

namespace Tests;

use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;

abstract class TestCase extends BaseTestCase
{
    protected Empresa $empresa;

    protected Estabelecimento $estabelecimento;

    protected function setUp(): void
    {
        parent::setUp();

        $this->empresa = Empresa::updateOrCreate(
            ['cnpj' => '00000000000999'],
            ['cliente_saas_id' => null, 'razao_social' => 'AQUISIO', 'nome_fantasia' => 'AQUISIO', 'status' => true],
        );
        $this->estabelecimento = Estabelecimento::updateOrCreate(
            ['empresa_id' => $this->empresa->id, 'codigo' => 'TESTE'],
            ['nome' => 'AQUISIO Matriz', 'cnpj' => '00000000000999', 'matriz' => true, 'status' => true],
        );

        Event::listen('eloquent.created: '.Usuario::class, function (Usuario $usuario): void {
            if ((int) $usuario->empresa_id !== $this->empresa->id
                || ($usuario->departamento_id !== null && (int) $usuario->departamento?->empresa_id !== $this->empresa->id)) {
                return;
            }

            $usuario->estabelecimentos()->syncWithoutDetaching([
                $this->estabelecimento->id => [
                    'departamento_id' => $usuario->departamento_id,
                    'perfil' => $usuario->perfil ?? 'usuario',
                    'principal' => true,
                    'status' => true,
                ],
            ]);
        });
    }

    protected function createCanonicalRoot(): Usuario
    {
        return Usuario::where('email', 'root@aquisio.com')->first() ?? Usuario::forceCreate([
            'nome' => 'Root AQUISIO',
            'matricula' => 'ROOT-001',
            'email' => 'root@aquisio.com',
            'senha' => Hash::make('Senha@123456'),
            'perfil' => 'superadmin',
            'status' => true,
            'empresa_id' => null,
        ]);
    }
}

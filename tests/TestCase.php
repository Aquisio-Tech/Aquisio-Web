<?php

namespace Tests;

use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Usuario;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;

abstract class TestCase extends BaseTestCase
{
    protected Empresa $empresa;

    protected Estabelecimento $estabelecimento;

    public function createApplication(): Application
    {
        $databasePassword = getenv('DB_PASSWORD') ?: '';
        $testingEnvironment = [
            'APP_ENV' => 'testing',
            'DB_CONNECTION' => 'mysql',
            'DB_HOST' => 'db',
            'DB_PORT' => '3306',
            'DB_DATABASE' => 'scopi_testing',
            'DB_USERNAME' => 'scopi',
            'DB_PASSWORD' => $databasePassword,
        ];

        foreach ($testingEnvironment as $key => $value) {
            putenv("{$key}={$value}");
            $_ENV[$key] = $value;
            $_SERVER[$key] = $value;
        }

        return parent::createApplication();
    }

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
        return Usuario::where('email', 'root@scopi.com')->first() ?? Usuario::forceCreate([
            'nome' => 'Root AQUISIO',
            'matricula' => 'ROOT-001',
            'email' => 'root@scopi.com',
            'senha' => Hash::make('Senha@123456'),
            'perfil' => 'superadmin',
            'status' => true,
            'empresa_id' => null,
        ]);
    }
}

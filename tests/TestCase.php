<?php

namespace Tests;

use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Event;

abstract class TestCase extends BaseTestCase
{
    protected Empresa $empresa;

    protected Estabelecimento $estabelecimento;

    protected function setUp(): void
    {
        parent::setUp();

        $this->empresa = Empresa::updateOrCreate(
            ['cnpj' => '00000000000999'],
            ['razao_social' => 'AQUISIO', 'nome_fantasia' => 'AQUISIO', 'status' => true],
        );
        $this->estabelecimento = Estabelecimento::updateOrCreate(
            ['empresa_id' => $this->empresa->id, 'codigo' => 'TESTE'],
            ['nome' => 'AQUISIO Matriz', 'cnpj' => '00000000000999', 'matriz' => true, 'status' => true],
        );

        Event::listen('eloquent.created: '.Usuario::class, function (Usuario $usuario): void {
            if ($usuario->empresa_id === null) {
                $usuario->forceFill(['empresa_id' => $this->empresa->id])->saveQuietly();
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
}

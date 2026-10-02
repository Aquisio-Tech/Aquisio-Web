<?php

namespace Tests\Feature;

use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TenantEstabelecimentoTest extends TestCase
{
    use DatabaseTransactions;

    public function test_administrador_atualiza_estabelecimento_e_persiste_dados(): void
    {
        $administrador = Usuario::factory()->administrador()->create(['empresa_id' => $this->empresa->id]);
        Sanctum::actingAs($administrador);

        $this->patchJson(route('estabelecimentos.update', $this->estabelecimento), [
            'nome' => 'Estabelecimento Atualizado',
            'status' => false,
        ])->assertOk()->assertJsonPath('data.nome', 'Estabelecimento Atualizado');

        $this->assertDatabaseHas('estabelecimento', [
            'id' => $this->estabelecimento->id,
            'nome' => 'Estabelecimento Atualizado',
            'status' => false,
        ]);
    }
}

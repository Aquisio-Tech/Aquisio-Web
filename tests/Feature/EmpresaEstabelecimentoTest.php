<?php

namespace Tests\Feature;

use App\Models\Estabelecimento;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EmpresaEstabelecimentoTest extends TestCase
{
    use DatabaseTransactions;

    private function autenticarAdministrador(): void
    {
        $administrador = Usuario::factory()->administrador()->create([
            'empresa_id' => $this->empresa->id,
            'nome' => 'Administrador AQUISIO',
        ]);
        $administrador->estabelecimentos()->sync([
            $this->estabelecimento->id => ['principal' => true, 'status' => true, 'perfil' => 'administrador'],
        ]);
        Sanctum::actingAs($administrador);
    }

    private function contexto(): array
    {
        return [
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ];
    }

    public function test_administrador_cria_filial_da_aquisio_com_endereco(): void
    {
        $this->autenticarAdministrador();

        $response = $this->withHeaders($this->contexto())->postJson(route('estabelecimentos.store'), [
            'codigo' => 'AQUISIO-FILIAL-01',
            'nome' => 'AQUISIO Filial Campinas',
            'cnpj' => '12345678000195',
            'matriz' => false,
            'endereco' => ['pais' => 'Brasil', 'cidade' => 'Campinas', 'logradouro' => 'Rua AQUISIO'],
        ]);

        $response->assertCreated()->assertJsonPath('data.nome', 'AQUISIO Filial Campinas');
        $this->assertDatabaseHas('estabelecimento', ['empresa_id' => $this->empresa->id, 'codigo' => 'AQUISIO-FILIAL-01']);
        $this->assertDatabaseHas('endereco', ['cidade' => 'Campinas', 'logradouro' => 'Rua AQUISIO']);
    }

    public function test_administrador_atualiza_estabelecimento_da_aquisio_e_seu_endereco(): void
    {
        $this->autenticarAdministrador();

        $this->withHeaders($this->contexto())->patchJson(route('estabelecimentos.update', $this->estabelecimento), [
            'nome' => 'AQUISIO Matriz Atualizada',
            'endereco' => ['pais' => 'Brasil', 'cidade' => 'São Paulo', 'logradouro' => 'Avenida AQUISIO'],
        ])->assertOk()->assertJsonPath('data.nome', 'AQUISIO Matriz Atualizada');

        $this->assertDatabaseHas('estabelecimento', ['id' => $this->estabelecimento->id, 'nome' => 'AQUISIO Matriz Atualizada']);
        $this->assertDatabaseHas('endereco', ['endereçavel_id' => $this->estabelecimento->id, 'cidade' => 'São Paulo']);
    }

    public function test_empresa_aquisio_rejeita_segunda_matriz(): void
    {
        $this->autenticarAdministrador();

        $response = $this->withHeaders($this->contexto())->postJson(route('estabelecimentos.store'), [
            'codigo' => 'AQUISIO-MATRIZ-02', 'nome' => 'AQUISIO Segunda Matriz', 'cnpj' => '12345678000276', 'matriz' => true,
        ]);

        $response->assertUnprocessable()->assertJsonValidationErrors('matriz');
    }

    public function test_matriz_da_aquisio_nao_pode_ser_inativada_com_filial_ativa(): void
    {
        $filial = Estabelecimento::factory()->create(['empresa_id' => $this->empresa->id, 'codigo' => 'AQUISIO-FILIAL-02', 'nome' => 'AQUISIO Filial Ativa']);
        $this->autenticarAdministrador();

        $response = $this->withHeaders($this->contexto())->patchJson(route('estabelecimentos.update', $this->estabelecimento), ['status' => false]);

        $response->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->assertModelExists($filial);
    }

    public function test_empresa_aquisio_exclui_filial_mas_preserva_matriz(): void
    {
        $filial = Estabelecimento::factory()->create(['empresa_id' => $this->empresa->id, 'codigo' => 'AQUISIO-FILIAL-03', 'nome' => 'AQUISIO Filial Excluida']);
        $this->autenticarAdministrador();

        $this->withHeaders($this->contexto())->deleteJson(route('estabelecimentos.destroy', $filial))->assertNoContent();
        $this->assertDatabaseHas('estabelecimento', ['id' => $filial->id]);
        $this->assertNotNull(Estabelecimento::withTrashed()->findOrFail($filial->id)->deletado_em);

        $this->withHeaders($this->contexto())->deleteJson(route('estabelecimentos.destroy', $this->estabelecimento))
            ->assertUnprocessable()->assertJsonValidationErrors('estabelecimento');
        $this->assertModelExists($this->estabelecimento);
    }
}

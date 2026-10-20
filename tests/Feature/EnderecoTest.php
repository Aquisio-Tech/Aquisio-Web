<?php

namespace Tests\Feature;

use App\Models\Endereco;
use App\Models\Fornecedor;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EnderecoTest extends TestCase
{
    use DatabaseTransactions;

    private function autenticar(): void
    {
        $usuario = Usuario::factory()->administrador()->create(['empresa_id' => $this->empresa->id, 'nome' => 'Administrador Endereço AQUISIO']);
        $usuario->estabelecimentos()->sync([$this->estabelecimento->id => ['principal' => true, 'status' => true, 'perfil' => 'administrador']]);
        Sanctum::actingAs($usuario);
    }

    private function contexto(): array
    {
        return ['X-Empresa-Id' => (string) $this->empresa->id, 'X-Estabelecimento-Id' => (string) $this->estabelecimento->id];
    }

    public function test_cria_enderecos_polimorficos_para_fornecedor_e_estabelecimento_da_aquisio(): void
    {
        $this->autenticar();

        $fornecedorResponse = $this->withHeaders($this->contexto())->postJson(route('fornecedores.store'), [
            'razao_social' => 'AQUISIO Fornecedor Endereço', 'cnpj' => '04252011000110',
            'endereco' => ['pais' => 'Brasil', 'cidade' => 'Belo Horizonte', 'logradouro' => 'Rua do Fornecedor AQUISIO'],
        ]);
        $fornecedorResponse->assertCreated();
        $this->withHeaders($this->contexto())->patchJson(route('estabelecimentos.update', $this->estabelecimento), [
            'endereco' => ['pais' => 'Brasil', 'cidade' => 'São Paulo', 'logradouro' => 'Rua da Matriz AQUISIO'],
        ])->assertOk();

        $fornecedor = Fornecedor::where('cnpj', '04252011000110')->firstOrFail();
        $this->assertDatabaseHas('endereco', ['enderecavel_type' => Fornecedor::class, 'enderecavel_id' => $fornecedor->id, 'cidade' => 'Belo Horizonte']);
        $this->assertDatabaseHas('endereco', ['enderecavel_id' => $this->estabelecimento->id, 'cidade' => 'São Paulo']);
    }

    public function test_atualiza_o_mesmo_endereco_polimorfico_do_fornecedor_aquisio(): void
    {
        $fornecedor = Fornecedor::create(['empresa_id' => $this->empresa->id, 'tipo_documento' => 'cnpj', 'razao_social' => 'AQUISIO Fornecedor Atualização', 'cnpj' => '67890123000104', 'status' => true]);
        $this->autenticar();
        $payload = ['endereco' => ['pais' => 'Brasil', 'cidade' => 'Curitiba', 'logradouro' => 'Rua Inicial AQUISIO']];
        $this->withHeaders($this->contexto())->patchJson(route('fornecedores.update', $fornecedor), $payload)->assertOk();
        $this->withHeaders($this->contexto())->patchJson(route('fornecedores.update', $fornecedor), ['endereco' => ['cidade' => 'Florianópolis', 'logradouro' => 'Rua Atualizada AQUISIO']])->assertOk();

        $this->assertSame(1, Endereco::query()
            ->where('enderecavel_type', Fornecedor::class)
            ->where('enderecavel_id', $fornecedor->id)
            ->count());
        $this->assertDatabaseHas('endereco', ['enderecavel_id' => $fornecedor->id, 'cidade' => 'Florianópolis', 'logradouro' => 'Rua Atualizada AQUISIO']);
    }
}

<?php

namespace Tests\Feature;

use App\Models\ClienteSaas;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClienteSaasTest extends TestCase
{
    use DatabaseTransactions;

    public function test_root_cria_cliente_com_matriz_contatos_faturamento_endereco_e_auditoria(): void
    {
        $root = Usuario::factory()->create(['perfil' => 'superadmin', 'empresa_id' => null, 'senha' => Hash::make('Senha@123456')]);
        Sanctum::actingAs($root);

        $response = $this->postJson(route('clientes-saas.store'), [
            'tipo_pessoa' => 'PJ', 'documento' => '04252011000110', 'razao_social' => 'Cliente SaaS', 'plano' => 'profissional', 'max_empresas' => 2, 'max_matrizes' => 2,
            'contatos' => [['nome' => 'Contato', 'email' => 'contato@cliente.test', 'principal' => true]],
            'dados_faturamento' => ['tipo_pessoa' => 'PJ', 'documento' => '04252011000110', 'razao_social' => 'Cliente SaaS', 'email' => 'financeiro@cliente.test'],
            'endereco' => ['cidade' => 'São Paulo', 'estado' => 'SP', 'logradouro' => 'Rua A'],
            'empresa_matriz' => ['razao_social' => 'Cliente SaaS Matriz', 'cnpj' => '04252011000110'],
        ])->assertCreated();

        $clienteId = $response->json('data.id');
        $this->assertDatabaseHas('cliente_saas', ['id' => $clienteId, 'documento' => '04252011000110']);
        $this->assertDatabaseHas('empresa', ['cliente_saas_id' => $clienteId]);
        $this->assertDatabaseHas('cliente_saas_contato', ['cliente_saas_id' => $clienteId, 'email' => 'contato@cliente.test']);
        $this->assertDatabaseHas('historico_alteracao', ['entidade' => 'cliente_saas', 'entidade_id' => $clienteId, 'evento' => 'criacao']);
    }

    public function test_admin_comum_nao_acessa_clientes_saas_e_documento_invalido_e_rejeitado(): void
    {
        $admin = Usuario::factory()->administrador()->create();
        Sanctum::actingAs($admin);

        $this->getJson(route('clientes-saas.index'))->assertForbidden();

        $root = Usuario::factory()->create(['perfil' => 'superadmin', 'empresa_id' => null]);
        Sanctum::actingAs($root);
        $this->postJson(route('clientes-saas.store'), ['tipo_pessoa' => 'PF', 'documento' => '11111111111', 'razao_social' => 'Inválido'])
            ->assertStatus(422)->assertJsonValidationErrors(['documento']);
    }

    public function test_payload_de_relacoes_nao_pode_alterar_o_tenant_ou_campos_internos(): void
    {
        $root = Usuario::factory()->create(['perfil' => 'superadmin', 'empresa_id' => null]);
        $outroCliente = ClienteSaas::create([
            'tipo_pessoa' => 'PF', 'documento' => '52998224725', 'razao_social' => 'Outro cliente',
        ]);
        Sanctum::actingAs($root);

        $response = $this->postJson(route('clientes-saas.store'), [
            'tipo_pessoa' => 'PF', 'documento' => '39053344705', 'razao_social' => 'Cliente protegido',
            'contatos' => [[
                'nome' => 'Contato', 'email' => 'contato-protegido@cliente.test',
                'cliente_saas_id' => $outroCliente->id, 'status' => false,
            ]],
            'dados_faturamento' => [
                'tipo_pessoa' => 'PF', 'documento' => '39053344705', 'razao_social' => 'Faturamento',
                'email' => 'financeiro@cliente.test', 'cliente_saas_id' => $outroCliente->id,
            ],
        ])->assertCreated();

        $clienteId = $response->json('data.id');
        $this->assertDatabaseHas('cliente_saas_contato', [
            'cliente_saas_id' => $clienteId, 'email' => 'contato-protegido@cliente.test', 'status' => 1,
        ]);
        $this->assertDatabaseHas('cliente_saas_faturamento', [
            'cliente_saas_id' => $clienteId, 'documento' => '39053344705',
        ]);
        $this->assertDatabaseMissing('cliente_saas_contato', ['cliente_saas_id' => $outroCliente->id, 'email' => 'contato-protegido@cliente.test']);
    }

    public function test_tipo_de_pessoa_deve_corresponder_ao_documento(): void
    {
        $root = Usuario::factory()->create(['perfil' => 'superadmin', 'empresa_id' => null]);
        Sanctum::actingAs($root);

        $this->postJson(route('clientes-saas.store'), [
            'tipo_pessoa' => 'PF', 'documento' => '04252011000110', 'razao_social' => 'Documento incompatível',
        ])->assertStatus(422)->assertJsonValidationErrors(['documento']);
    }

    public function test_rotas_de_cliente_saas_mantem_envelope_data_e_meta(): void
    {
        $root = Usuario::factory()->create(['perfil' => 'superadmin', 'empresa_id' => null]);
        $cliente = ClienteSaas::create(['tipo_pessoa' => 'PF', 'documento' => '52998224725', 'razao_social' => 'Cliente envelope']);
        Sanctum::actingAs($root);

        $this->getJson(route('clientes-saas.index'))->assertOk()->assertJsonStructure([
            'data' => ['data', 'current_page', 'last_page', 'per_page', 'total'],
        ]);
        $this->getJson(route('clientes-saas.show', $cliente))->assertOk()->assertJsonStructure(['data' => ['id', 'razao_social']]);
        $this->putJson(route('clientes-saas.update', $cliente), ['razao_social' => 'Cliente atualizado'])
            ->assertOk()->assertJsonPath('data.razao_social', 'Cliente atualizado');
    }

    public function test_cliente_rejeita_dois_contatos_principais(): void
    {
        $root = Usuario::factory()->create(['perfil' => 'superadmin', 'empresa_id' => null]);
        Sanctum::actingAs($root);

        $this->postJson(route('clientes-saas.store'), [
            'tipo_pessoa' => 'PF', 'documento' => '39053344705', 'razao_social' => 'Cliente contatos',
            'contatos' => [
                ['nome' => 'Um', 'email' => 'um@cliente.test', 'principal' => true],
                ['nome' => 'Dois', 'email' => 'dois@cliente.test', 'principal' => true],
            ],
        ])->assertUnprocessable()->assertJsonValidationErrors(['contatos']);
    }
}

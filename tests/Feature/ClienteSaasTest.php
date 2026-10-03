<?php

namespace Tests\Feature;

use App\Models\ClienteSaas;
use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClienteSaasTest extends TestCase
{
    use DatabaseTransactions;

    public function test_root_cria_cliente_com_matriz_contatos_faturamento_endereco_e_auditoria(): void
    {
        $root = $this->createCanonicalRoot();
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

        $root = $this->createCanonicalRoot();
        Sanctum::actingAs($root);
        $this->postJson(route('clientes-saas.store'), ['tipo_pessoa' => 'PF', 'documento' => '11111111111', 'razao_social' => 'Inválido'])
            ->assertStatus(422)->assertJsonValidationErrors(['documento']);
    }

    public function test_payload_de_relacoes_nao_pode_alterar_o_tenant_ou_campos_internos(): void
    {
        $root = $this->createCanonicalRoot();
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
        $root = $this->createCanonicalRoot();
        Sanctum::actingAs($root);

        $this->postJson(route('clientes-saas.store'), [
            'tipo_pessoa' => 'PF', 'documento' => '04252011000110', 'razao_social' => 'Documento incompatível',
        ])->assertStatus(422)->assertJsonValidationErrors(['documento']);
    }

    public function test_rotas_de_cliente_saas_mantem_envelope_data_e_meta(): void
    {
        $root = $this->createCanonicalRoot();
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
        $root = $this->createCanonicalRoot();
        Sanctum::actingAs($root);

        $this->postJson(route('clientes-saas.store'), [
            'tipo_pessoa' => 'PF', 'documento' => '39053344705', 'razao_social' => 'Cliente contatos',
            'contatos' => [
                ['nome' => 'Um', 'email' => 'um@cliente.test', 'principal' => true],
                ['nome' => 'Dois', 'email' => 'dois@cliente.test', 'principal' => true],
            ],
        ])->assertUnprocessable()->assertJsonValidationErrors(['contatos']);
    }

    public function test_root_edita_cliente_usuario_administrador_em_transacao_e_audita_ambos(): void
    {
        $root = $this->createCanonicalRoot();
        $cliente = ClienteSaas::create(['tipo_pessoa' => 'PF', 'documento' => '52998224725', 'razao_social' => 'Cliente original']);
        $empresa = Empresa::factory()->create(['cliente_saas_id' => $cliente->id]);
        $admin = Usuario::factory()->administrador()->create(['empresa_id' => $empresa->id]);
        Sanctum::actingAs($root);

        $this->putJson(route('clientes-saas.update', $cliente), [
            'razao_social' => 'Cliente atualizado',
            'usuario_admin' => [
                'id' => $admin->id,
                'nome' => 'Administrador atualizado',
                'email' => 'ADMIN-ATUALIZADO@CLIENTE.TEST',
                'contato' => '11999999999',
                'senha' => 'NovaSenha@123456',
                'status' => true,
            ],
        ])->assertOk()
            ->assertJsonPath('data.razao_social', 'Cliente atualizado')
            ->assertJsonPath('data.usuario_admin.id', $admin->id)
            ->assertJsonPath('data.usuario_admin.email', 'admin-atualizado@cliente.test');

        $this->assertDatabaseHas('usuario', ['id' => $admin->id, 'nome' => 'Administrador atualizado', 'email' => 'admin-atualizado@cliente.test', 'empresa_id' => $empresa->id, 'perfil' => 'administrador']);
        $this->assertDatabaseHas('historico_alteracao', ['entidade' => 'cliente_saas', 'entidade_id' => $cliente->id, 'evento' => 'edicao']);
        $this->assertDatabaseHas('historico_alteracao', ['entidade' => 'usuario', 'entidade_id' => $admin->id, 'evento' => 'edicao']);
    }

    public function test_nao_permite_editar_usuario_de_outro_cliente_ou_trocar_seu_perfil(): void
    {
        $root = $this->createCanonicalRoot();
        $cliente = ClienteSaas::create(['tipo_pessoa' => 'PF', 'documento' => '52998224725', 'razao_social' => 'Cliente um']);
        $outroCliente = ClienteSaas::create(['tipo_pessoa' => 'PF', 'documento' => '39053344705', 'razao_social' => 'Cliente dois']);
        $empresa = Empresa::factory()->create(['cliente_saas_id' => $outroCliente->id]);
        $admin = Usuario::factory()->administrador()->create(['empresa_id' => $empresa->id]);
        Sanctum::actingAs($root);

        $this->putJson(route('clientes-saas.update', $cliente), ['razao_social' => 'Tentativa', 'usuario_admin' => ['id' => $admin->id, 'perfil' => 'superadmin']])
            ->assertUnprocessable()->assertJsonValidationErrors(['usuario_admin.id']);
        $this->assertDatabaseHas('usuario', ['id' => $admin->id, 'perfil' => 'administrador']);
    }

    public function test_edita_cliente_sem_usuario_administrador(): void
    {
        $root = $this->createCanonicalRoot();
        $cliente = ClienteSaas::create(['tipo_pessoa' => 'PF', 'documento' => '52998224725', 'razao_social' => 'Cliente sem acesso']);
        Sanctum::actingAs($root);

        $this->putJson(route('clientes-saas.update', $cliente), ['razao_social' => 'Cliente atualizado'])
            ->assertOk()
            ->assertJsonPath('data.razao_social', 'Cliente atualizado')
            ->assertJsonPath('data.usuario_admin', null);
    }

    public function test_validacao_do_admin_impede_edicao_parcial_do_cliente(): void
    {
        $root = $this->createCanonicalRoot();
        $cliente = ClienteSaas::create(['tipo_pessoa' => 'PF', 'documento' => '52998224725', 'razao_social' => 'Cliente original']);
        $empresa = Empresa::factory()->create(['cliente_saas_id' => $cliente->id]);
        $admin = Usuario::factory()->administrador()->create(['empresa_id' => $empresa->id]);
        $outroUsuario = Usuario::factory()->create(['email' => 'email-existente@cliente.test']);
        Sanctum::actingAs($root);

        $this->putJson(route('clientes-saas.update', $cliente), [
            'razao_social' => 'Alteração que deve reverter',
            'usuario_admin' => ['id' => $admin->id, 'nome' => 'Admin alterado', 'email' => $outroUsuario->email],
        ])->assertUnprocessable()->assertJsonValidationErrors(['usuario_admin.email']);

        $this->assertDatabaseHas('cliente_saas', ['id' => $cliente->id, 'razao_social' => 'Cliente original']);
        $this->assertDatabaseHas('usuario', ['id' => $admin->id, 'nome' => $admin->nome]);
        $this->assertDatabaseMissing('historico_alteracao', ['entidade' => 'cliente_saas', 'entidade_id' => $cliente->id, 'evento' => 'edicao']);
    }

    public function test_root_atribui_novo_administrador_com_vinculo_completo(): void
    {
        $root = $this->createCanonicalRoot();
        $cliente = ClienteSaas::create(['tipo_pessoa' => 'PF', 'documento' => '52998224725', 'razao_social' => 'Cliente ativo', 'status' => 'ativo', 'max_usuarios' => 1]);
        $empresa = Empresa::factory()->create(['cliente_saas_id' => $cliente->id]);
        $estabelecimento = Estabelecimento::factory()->create(['empresa_id' => $empresa->id, 'matriz' => true]);
        $departamento = Departamento::create(['empresa_id' => $empresa->id, 'codigo' => 'ADM', 'nome' => 'Administração', 'status' => true]);
        Sanctum::actingAs($root);

        $this->postJson(route('clientes-saas.administrator.assign', $cliente), [
            'nome' => 'Admin novo', 'email' => 'admin@cliente.test', 'senha' => 'Senha@123456', 'empresa_id' => $empresa->id,
            'estabelecimento_id' => $estabelecimento->id, 'departamento_id' => $departamento->id,
        ])->assertCreated()->assertJsonPath('data.usuario_admin.email', 'admin@cliente.test');

        $admin = Usuario::where('email', 'admin@cliente.test')->firstOrFail();
        $this->assertSame($empresa->id, $admin->empresa_id);
        $this->assertDatabaseHas('usuario_estabelecimento', ['usuario_id' => $admin->id, 'estabelecimento_id' => $estabelecimento->id, 'perfil' => 'administrador', 'principal' => 1]);
        $this->assertDatabaseHas('historico_alteracao', ['entidade' => 'cliente_saas', 'entidade_id' => $cliente->id, 'evento' => 'atribuicao_administrador']);
    }

    public function test_atribuicao_rejeita_cliente_inativo_e_limite_de_usuarios(): void
    {
        $root = $this->createCanonicalRoot();
        $cliente = ClienteSaas::create(['tipo_pessoa' => 'PF', 'documento' => '52998224725', 'razao_social' => 'Cliente inativo', 'status' => 'inativo', 'max_usuarios' => 1]);
        $empresa = Empresa::factory()->create(['cliente_saas_id' => $cliente->id]);
        $estabelecimento = Estabelecimento::factory()->create(['empresa_id' => $empresa->id]);
        $departamento = Departamento::create(['empresa_id' => $empresa->id, 'codigo' => 'ADM2', 'nome' => 'Administração 2', 'status' => true]);
        Sanctum::actingAs($root);

        $payload = ['nome' => 'Admin', 'email' => 'admin2@cliente.test', 'senha' => 'Senha@123456', 'empresa_id' => $empresa->id, 'estabelecimento_id' => $estabelecimento->id, 'departamento_id' => $departamento->id];
        $this->postJson(route('clientes-saas.administrator.assign', $cliente), $payload)->assertUnprocessable()->assertJsonValidationErrors(['cliente_saas']);
        $cliente->update(['status' => 'ativo']);
        Usuario::factory()->administrador()->create(['empresa_id' => $empresa->id, 'departamento_id' => $departamento->id]);
        $this->postJson(route('clientes-saas.administrator.assign', $cliente), $payload)->assertUnprocessable()->assertJsonValidationErrors(['cliente_saas']);
    }

    public function test_atribuicao_sem_vinculo_nao_cria_contexto_e_deixa_admin_pronto_para_onboarding(): void
    {
        $root = $this->createCanonicalRoot();
        $cliente = ClienteSaas::create(['tipo_pessoa' => 'PJ', 'documento' => '04252011000110', 'razao_social' => 'Cliente sem empresa', 'max_empresas' => 1, 'max_matrizes' => 1]);
        Sanctum::actingAs($root);

        $this->postJson(route('clientes-saas.administrator.assign', $cliente), [
            'nome' => 'Admin inicial', 'email' => 'admin-inicial@cliente.test', 'senha' => 'Senha@123456',
        ])->assertCreated()->assertJsonPath('data.usuario_admin.email', 'admin-inicial@cliente.test');

        $this->assertDatabaseMissing('empresa', ['cliente_saas_id' => $cliente->id]);
        $this->assertDatabaseHas('usuario', [
            'email' => 'admin-inicial@cliente.test', 'cliente_saas_id' => $cliente->id,
            'empresa_id' => null, 'departamento_id' => null, 'perfil' => 'administrador',
        ]);
        $this->assertDatabaseMissing('usuario_estabelecimento', ['usuario_id' => Usuario::where('email', 'admin-inicial@cliente.test')->value('id')]);
    }

    public function test_atribuicao_sem_vinculo_nao_consome_limites_de_empresa_e_matriz(): void
    {
        $root = $this->createCanonicalRoot();
        $cliente = ClienteSaas::create(['tipo_pessoa' => 'PF', 'documento' => '52998224725', 'razao_social' => 'Cliente sem limite', 'max_empresas' => 1, 'max_matrizes' => 0]);
        Sanctum::actingAs($root);

        $this->postJson(route('clientes-saas.administrator.assign', $cliente), [
            'nome' => 'Admin limite', 'email' => 'admin-limite@cliente.test', 'senha' => 'Senha@123456',
        ])->assertCreated();

        $this->assertDatabaseMissing('empresa', ['cliente_saas_id' => $cliente->id]);
    }
}

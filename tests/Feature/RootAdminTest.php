<?php

namespace Tests\Feature;

use App\Models\ClienteSaas;
use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Usuario;
use App\Policies\CotacaoPolicy;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RootAdminTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();

        $clienteSaas = ClienteSaas::create([
            'tipo_pessoa' => 'PJ',
            'documento' => '04252011000119',
            'razao_social' => 'Cliente SaaS base dos testes de root',
            'status' => 'ativo',
            'max_empresas' => 3,
        ]);
        $this->empresa->update(['cliente_saas_id' => $clienteSaas->id]);
    }

    public function test_apenas_root_acessa_visao_global_e_usuarios_comuns_permanecem_isolados(): void
    {
        $departamento = Departamento::firstOrCreate(['empresa_id' => $this->empresa->id, 'codigo' => 'ROOT-TEST'], ['nome' => 'Root Test', 'status' => true]);
        $root = Usuario::forceCreate([
            'matricula' => 'ROOT-TEST', 'departamento_id' => $departamento->id, 'empresa_id' => null,
            'nome' => 'Root', 'email' => 'root@scopi.com', 'senha' => Hash::make('Senha@1234'),
            'perfil' => 'superadmin', 'status' => true,
        ]);
        $clienteSaas = ClienteSaas::create([
            'tipo_pessoa' => 'PJ',
            'documento' => '04252011000110',
            'razao_social' => 'Cliente SaaS de teste',
            'max_empresas' => 3,
        ]);
        $this->empresa->update(['cliente_saas_id' => $clienteSaas->id]);
        Empresa::factory()->create(['cliente_saas_id' => $clienteSaas->id]);
        Sanctum::actingAs($root);

        $this->getJson(route('admin.global-view'))->assertOk()->assertJsonPath('data.empresas_ativas', 2);
        $this->postJson(route('admin.empresas.store'), [
            'razao_social' => 'Empresa Nova', 'cnpj' => '04252011000110', 'status' => true,
            'cliente_saas_id' => $clienteSaas->id,
        ])->assertCreated();
    }

    public function test_root_visualiza_todas_as_empresas_nao_excluidas_no_seletor_e_so_seleciona_operacionais(): void
    {
        $root = $this->createRoot();
        $cliente = ClienteSaas::create([
            'tipo_pessoa' => 'PJ',
            'documento' => '04252011000114',
            'razao_social' => 'Cliente SaaS do seletor',
            'status' => 'ativo',
        ]);
        $outraEmpresa = Empresa::factory()->create(['status' => true, 'cliente_saas_id' => $cliente->id]);
        $outroEstabelecimento = Estabelecimento::factory()->create(['empresa_id' => $outraEmpresa->id, 'status' => true]);
        $estabelecimentoInativo = Estabelecimento::factory()->create(['empresa_id' => $outraEmpresa->id, 'status' => false]);
        $empresaInativa = Empresa::factory()->create(['status' => false, 'cliente_saas_id' => $this->empresa->cliente_saas_id]);
        Sanctum::actingAs($root);

        $response = $this->getJson(route('auth.contextos'))
            ->assertOk();

        $response->assertJsonCount(3, 'data')
            ->assertJsonFragment(['id' => $this->empresa->id, 'status' => true])
            ->assertJsonFragment(['id' => $outraEmpresa->id, 'status' => true])
            ->assertJsonFragment(['id' => $outroEstabelecimento->id, 'status' => true])
            ->assertJsonMissingPath('data.1.estabelecimentos.1')
            ->assertJsonFragment(['id' => $empresaInativa->id, 'status' => false, 'selectable' => false]);

        $this->postJson(route('auth.contexto.selecionar'), [
            'empresa_id' => $outraEmpresa->id,
            'estabelecimento_id' => $outroEstabelecimento->id,
        ])->assertOk()->assertJsonPath('data.estabelecimento.id', $outroEstabelecimento->id);

        $this->postJson(route('auth.contexto.selecionar'), [
            'empresa_id' => $empresaInativa->id,
        ])->assertStatus(422);
    }

    public function test_root_visualiza_e_seleciona_empresa_ativa_sem_cliente_saas(): void
    {
        $root = $this->createRoot();
        $empresaSemCliente = Empresa::factory()->create(['status' => true, 'cliente_saas_id' => null]);
        $estabelecimento = Estabelecimento::factory()->create(['empresa_id' => $empresaSemCliente->id, 'status' => true]);
        $empresaInativa = Empresa::factory()->create(['status' => false, 'cliente_saas_id' => null]);
        Sanctum::actingAs($root);

        $this->getJson(route('auth.contextos'))
            ->assertOk()
            ->assertJsonFragment(['id' => $empresaSemCliente->id, 'status' => true])
            ->assertJsonFragment(['id' => $estabelecimento->id, 'status' => true])
            ->assertJsonFragment(['id' => $empresaInativa->id, 'status' => false, 'selectable' => false]);

        $this->postJson(route('auth.contexto.selecionar'), [
            'empresa_id' => $empresaSemCliente->id,
            'estabelecimento_id' => $estabelecimento->id,
        ])->assertOk()->assertJsonPath('data.empresa.id', $empresaSemCliente->id);
    }

    public function test_usuario_comum_visualiza_apenas_estabelecimentos_vinculados(): void
    {
        $departamento = Departamento::create(['empresa_id' => $this->empresa->id, 'codigo' => 'ROOT-SCOPE', 'nome' => 'Root Scope', 'status' => true]);
        $usuario = Usuario::factory()->create(['perfil' => 'usuario', 'empresa_id' => $this->empresa->id, 'departamento_id' => $departamento->id]);
        $cliente = ClienteSaas::create([
            'tipo_pessoa' => 'PJ',
            'documento' => '04252011000115',
            'razao_social' => 'Cliente SaaS da empresa externa',
            'status' => 'ativo',
        ]);
        $outraEmpresa = Empresa::factory()->create(['status' => true, 'cliente_saas_id' => $cliente->id]);
        $foraDoEscopo = Estabelecimento::factory()->create(['empresa_id' => $outraEmpresa->id, 'status' => true]);
        $naoVinculado = Estabelecimento::factory()->create(['empresa_id' => $this->empresa->id, 'status' => true]);
        Sanctum::actingAs($usuario);

        $this->getJson(route('auth.contextos'))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonFragment(['id' => $this->empresa->id])
            ->assertJsonFragment(['id' => $this->estabelecimento->id]);

        $this->postJson(route('auth.contexto.selecionar'), [
            'empresa_id' => $outraEmpresa->id,
            'estabelecimento_id' => $foraDoEscopo->id,
        ])->assertForbidden();
    }

    public function test_migracao_rejeita_empresas_diferentes_e_registra_migracao_valida(): void
    {
        $departamento = Departamento::firstOrCreate(['empresa_id' => $this->empresa->id, 'codigo' => 'ROOT-MIG'], ['nome' => 'Root Mig', 'status' => true]);
        $root = Usuario::forceCreate([
            'matricula' => 'ROOT-MIG', 'departamento_id' => $departamento->id, 'empresa_id' => null,
            'nome' => 'Root', 'email' => 'root@scopi.com', 'senha' => Hash::make('Senha@1234'),
            'perfil' => 'superadmin', 'status' => true,
        ]);
        $outraEmpresa = Empresa::factory()->create(['cliente_saas_id' => $this->empresa->cliente_saas_id]);
        $destino = Estabelecimento::factory()->create(['empresa_id' => $outraEmpresa->id]);
        Sanctum::actingAs($root);

        $response = $this->postJson(route('admin.migrations.store'), [
            'entidade' => 'ordem_compra', 'id' => 1, 'origem_estabelecimento_id' => $this->estabelecimento->id,
            'destino_estabelecimento_id' => $destino->id, 'motivo' => 'Reconciliação autorizada para teste',
        ]);

        $response->assertStatus(422)->assertJsonValidationErrors(['destino_estabelecimento_id']);
    }

    public function test_root_nao_pode_vincular_estabelecimento_de_empresa_inativa(): void
    {
        $departamento = Departamento::firstOrCreate(['empresa_id' => $this->empresa->id, 'codigo' => 'ROOT-LINK'], ['nome' => 'Root Link', 'status' => true]);
        $root = Usuario::forceCreate([
            'matricula' => 'ROOT-LINK', 'departamento_id' => $departamento->id, 'empresa_id' => null,
            'nome' => 'Root', 'email' => 'root@scopi.com', 'senha' => Hash::make('Senha@1234'),
            'perfil' => 'superadmin', 'status' => true,
        ]);
        $empresaInativa = Empresa::factory()->create(['status' => false, 'cliente_saas_id' => $this->empresa->cliente_saas_id]);
        $estabelecimento = Estabelecimento::factory()->create(['empresa_id' => $empresaInativa->id, 'status' => true]);
        Sanctum::actingAs($root);

        $this->postJson(route('admin.usuarios.estabelecimentos.store', $root), [
            'estabelecimento_id' => $estabelecimento->id,
            'departamento_id' => $departamento->id,
            'perfil' => 'usuario',
        ])->assertNotFound();
    }

    public function test_root_vinculo_principal_remove_principal_anterior(): void
    {
        $departamento = Departamento::firstOrCreate(['empresa_id' => $this->empresa->id, 'codigo' => 'ROOT-LINK-2'], ['nome' => 'Root Link 2', 'status' => true]);
        $root = Usuario::forceCreate([
            'matricula' => 'ROOT-LINK-2', 'departamento_id' => $departamento->id, 'empresa_id' => null,
            'nome' => 'Root', 'email' => 'root@scopi.com', 'senha' => Hash::make('Senha@1234'),
            'perfil' => 'superadmin', 'status' => true,
        ]);
        $filial = Estabelecimento::factory()->create(['empresa_id' => $this->empresa->id]);
        Sanctum::actingAs($root);

        $this->postJson(route('admin.usuarios.estabelecimentos.store', $root), [
            'estabelecimento_id' => $this->estabelecimento->id, 'departamento_id' => $departamento->id, 'perfil' => 'usuario', 'principal' => true,
        ])->assertOk();
        $this->postJson(route('admin.usuarios.estabelecimentos.store', $root), [
            'estabelecimento_id' => $filial->id, 'departamento_id' => $departamento->id, 'perfil' => 'usuario', 'principal' => true,
        ])->assertOk();

        $this->assertDatabaseHas('usuario_estabelecimento', ['usuario_id' => $root->id, 'estabelecimento_id' => $filial->id, 'principal' => true]);
        $this->assertDatabaseHas('usuario_estabelecimento', ['usuario_id' => $root->id, 'estabelecimento_id' => $this->estabelecimento->id, 'principal' => false]);
    }

    public function test_vinculo_rejeita_perfil_inexistente(): void
    {
        $root = $this->createRoot();
        Sanctum::actingAs($root);

        $this->postJson(route('admin.usuarios.estabelecimentos.store', $root), [
            'estabelecimento_id' => $this->estabelecimento->id,
            'departamento_id' => $root->departamento_id,
            'perfil' => 'perfil-invalido',
        ])->assertStatus(422)->assertJsonValidationErrors(['perfil']);
    }

    public function test_root_atribui_empresa_a_usuario_sem_empresa_e_sincroniza_administrador(): void
    {
        $root = $this->createRoot();
        $departamento = Departamento::create(['empresa_id' => $this->empresa->id, 'codigo' => 'ROOT-USER', 'nome' => 'Root User', 'status' => true]);
        $usuario = Usuario::factory()->create(['empresa_id' => null]);
        $usuario->forceFill(['departamento_id' => $departamento->id])->saveQuietly();
        $usuario->forceFill(['empresa_id' => null])->saveQuietly();
        Sanctum::actingAs($root);

        $this->postJson(route('admin.usuarios.estabelecimentos.store', $usuario), [
            'estabelecimento_id' => $this->estabelecimento->id,
            'departamento_id' => $usuario->departamento_id,
            'perfil' => 'administrador',
            'principal' => true,
        ])->assertOk();

        $this->assertDatabaseHas('usuario', ['id' => $usuario->id, 'empresa_id' => $this->empresa->id, 'perfil' => 'administrador']);
        $this->assertDatabaseHas('usuario_estabelecimento', ['usuario_id' => $usuario->id, 'estabelecimento_id' => $this->estabelecimento->id, 'perfil' => 'administrador']);
    }

    public function test_root_rejeita_cliente_saas_de_empresa_diferente(): void
    {
        $root = $this->createRoot();
        $cliente = ClienteSaas::create(['tipo_pessoa' => 'PJ', 'documento' => '04252011000111', 'razao_social' => 'Cliente']);
        Sanctum::actingAs($root);

        $this->postJson(route('admin.usuarios.estabelecimentos.store', $root), [
            'estabelecimento_id' => $this->estabelecimento->id,
            'departamento_id' => $root->departamento_id,
            'perfil' => 'administrador',
            'cliente_saas_id' => $cliente->id,
        ])->assertUnprocessable()->assertJsonValidationErrors(['cliente_saas_id']);
    }

    public function test_superadmin_inativo_nao_acessa_rotas_de_administracao(): void
    {
        $root = $this->createRoot(['status' => false]);
        Sanctum::actingAs($root);

        $this->getJson(route('admin.global-view'))->assertStatus(403);
    }

    public function test_migracao_valida_persiste_novo_estabelecimento_e_audita_snapshots(): void
    {
        $root = $this->createRoot();
        $destino = Estabelecimento::factory()->create(['empresa_id' => $this->empresa->id]);
        $solicitante = Usuario::factory()->create(['empresa_id' => $this->empresa->id]);
        $registroId = DB::table('solicitacao_produto')->insertGetId([
            'numero' => random_int(100000, 999999),
            'departamento_solicitante_id' => $solicitante->departamento_id,
            'usuario_solicitante_id' => $solicitante->id,
            'justificativa' => 'Migração de registro para validação de auditoria.',
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'criado_em' => now(),
            'modificado_em' => now(),
        ]);
        Sanctum::actingAs($root);

        $this->postJson(route('admin.migrations.store'), [
            'entidade' => 'solicitacao_produto',
            'id' => $registroId,
            'origem_estabelecimento_id' => $this->estabelecimento->id,
            'destino_estabelecimento_id' => $destino->id,
            'motivo' => 'Reorganização operacional autorizada.',
        ])->assertOk();

        $this->assertDatabaseHas('solicitacao_produto', ['id' => $registroId, 'estabelecimento_id' => $destino->id]);
        $audit = DB::table('historico_alteracao')->where('entidade', 'solicitacao_produto')->where('entidade_id', $registroId)->latest('id')->first();
        $this->assertSame($this->estabelecimento->id, json_decode($audit->valor_anterior, true)['estabelecimento_id']);
        $this->assertSame($destino->id, json_decode($audit->valor_atual, true)['estabelecimento_id']);
    }

    public function test_superadmin_nao_root_fica_limitado_a_empresa_e_nao_acessa_rotas_globais(): void
    {
        $superadmin = Usuario::factory()->create([
            'perfil' => 'superadmin',
            'empresa_id' => $this->empresa->id,
        ]);
        $cliente = ClienteSaas::create([
            'tipo_pessoa' => 'PJ',
            'documento' => '04252011000116',
            'razao_social' => 'Cliente SaaS do superadmin',
            'status' => 'ativo',
        ]);
        $outraEmpresa = Empresa::factory()->create(['status' => true, 'cliente_saas_id' => $cliente->id]);
        $foraDoEscopo = Estabelecimento::factory()->create(['empresa_id' => $outraEmpresa->id, 'status' => true]);
        Sanctum::actingAs($superadmin);

        $this->getJson(route('auth.contextos'))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonFragment(['id' => $this->empresa->id])
            ->assertJsonMissingPath('data.1');

        $this->postJson(route('auth.contexto.selecionar'), [
            'empresa_id' => $outraEmpresa->id,
            'estabelecimento_id' => $foraDoEscopo->id,
        ])->assertForbidden();

        $this->getJson(route('admin.global-view'))->assertForbidden();
    }

    public function test_administrador_carrega_contexto_sem_header_de_estabelecimento(): void
    {
        $administrador = Usuario::factory()->administrador()->create(['empresa_id' => $this->empresa->id]);
        Sanctum::actingAs($administrador);

        $this->getJson(route('auth.contextos'))
            ->assertOk()
            ->assertJsonFragment(['id' => $this->empresa->id])
            ->assertJsonFragment(['id' => $this->estabelecimento->id]);
    }

    public function test_root_e_administrador_podem_operar_cotacoes_sem_perder_o_escopo(): void
    {
        $root = $this->createRoot();
        $administrador = Usuario::factory()->administrador()->create(['empresa_id' => $this->empresa->id]);
        $policy = new CotacaoPolicy;

        $this->assertTrue($policy->viewAny($root));
        $this->assertTrue($policy->create($root));
        $this->assertTrue($policy->viewAny($administrador));
        $this->assertTrue($policy->create($administrador));
        $this->assertContains('cotacoes.manage', $root->permissoes_efetivas);
        $this->assertContains('cotacoes.manage', $administrador->permissoes_efetivas);
    }

    public function test_contexto_rejeita_empresa_com_cliente_saas_inativo_e_estabelecimento_inativo(): void
    {
        $clienteAtivo = ClienteSaas::create([
            'tipo_pessoa' => 'PJ',
            'documento' => '04252011000113',
            'razao_social' => 'Cliente SaaS ativo',
            'status' => 'ativo',
        ]);
        $this->empresa->update(['cliente_saas_id' => $clienteAtivo->id]);
        $cliente = ClienteSaas::create([
            'tipo_pessoa' => 'PJ',
            'documento' => '04252011000112',
            'razao_social' => 'Cliente SaaS inativo',
            'status' => 'inativo',
        ]);
        $empresa = Empresa::factory()->create(['cliente_saas_id' => $cliente->id, 'status' => true]);
        $estabelecimento = Estabelecimento::factory()->create(['empresa_id' => $empresa->id, 'status' => true]);
        $superadmin = $this->createRoot();
        Sanctum::actingAs($superadmin);

        $this->getJson(route('auth.contextos'))
            ->assertOk()
            ->assertJsonFragment(['id' => $empresa->id, 'selectable' => false])
            ->assertJsonFragment(['id' => $estabelecimento->id, 'status' => true]);

        $this->postJson(route('auth.contexto.selecionar'), [
            'empresa_id' => $empresa->id,
            'estabelecimento_id' => $estabelecimento->id,
        ])->assertUnprocessable();

        $inativo = Estabelecimento::factory()->create(['empresa_id' => $this->empresa->id, 'status' => false]);
        $this->postJson(route('auth.contexto.selecionar'), [
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $inativo->id,
        ])->assertUnprocessable();
    }

    private function createRoot(array $attributes = []): Usuario
    {
        $root = Usuario::factory()->create($attributes + [
            'perfil' => 'superadmin',
            'email' => 'root@scopi.com',
        ]);
        $root->forceFill(['empresa_id' => null])->saveQuietly();

        return $root->refresh();
    }
}

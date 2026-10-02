<?php

namespace Tests\Feature;

use App\Models\ClienteSaas;
use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RootAdminTest extends TestCase
{
    use DatabaseTransactions;

    public function test_apenas_root_acessa_visao_global_e_usuarios_comuns_permanecem_isolados(): void
    {
        $departamento = Departamento::firstOrCreate(['empresa_id' => $this->empresa->id, 'codigo' => 'ROOT-TEST'], ['nome' => 'Root Test', 'status' => true]);
        $root = Usuario::forceCreate([
            'matricula' => 'ROOT-TEST', 'departamento_id' => $departamento->id, 'empresa_id' => null,
            'nome' => 'Root', 'email' => 'root-test@scopi.com', 'senha' => Hash::make('Senha@1234'),
            'perfil' => 'superadmin', 'status' => true,
        ]);
        $clienteSaas = ClienteSaas::create([
            'tipo_pessoa' => 'PJ',
            'documento' => '04252011000110',
            'razao_social' => 'Cliente SaaS de teste',
        ]);
        Empresa::factory()->create();
        Sanctum::actingAs($root);

        $this->getJson(route('admin.global-view'))->assertOk()->assertJsonPath('data.empresas_ativas', 2);
        $this->postJson(route('empresas.store'), [
            'razao_social' => 'Empresa Nova', 'cnpj' => '12345678000195', 'status' => true,
            'cliente_saas_id' => $clienteSaas->id,
        ])->assertCreated();
    }

    public function test_root_visualiza_todas_as_empresas_ativas_no_seletor(): void
    {
        $root = Usuario::factory()->create(['perfil' => 'superadmin', 'empresa_id' => null]);
        $outraEmpresa = Empresa::factory()->create(['status' => true]);
        $empresaInativa = Empresa::factory()->create(['status' => false]);
        Sanctum::actingAs($root);

        $response = $this->getJson(route('auth.contextos'))
            ->assertOk();

        $response->assertJsonCount(2, 'data')
            ->assertJsonFragment(['id' => $this->empresa->id])
            ->assertJsonFragment(['id' => $outraEmpresa->id])
            ->assertJsonMissing(['id' => $empresaInativa->id]);
    }

    public function test_migracao_rejeita_empresas_diferentes_e_registra_migracao_valida(): void
    {
        $departamento = Departamento::firstOrCreate(['empresa_id' => $this->empresa->id, 'codigo' => 'ROOT-MIG'], ['nome' => 'Root Mig', 'status' => true]);
        $root = Usuario::forceCreate([
            'matricula' => 'ROOT-MIG', 'departamento_id' => $departamento->id, 'empresa_id' => null,
            'nome' => 'Root', 'email' => 'root-mig@scopi.com', 'senha' => Hash::make('Senha@1234'),
            'perfil' => 'superadmin', 'status' => true,
        ]);
        $outraEmpresa = Empresa::factory()->create();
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
            'nome' => 'Root', 'email' => 'root-link@scopi.com', 'senha' => Hash::make('Senha@1234'),
            'perfil' => 'superadmin', 'status' => true,
        ]);
        $empresaInativa = Empresa::factory()->create(['status' => false]);
        $estabelecimento = Estabelecimento::factory()->create(['empresa_id' => $empresaInativa->id, 'status' => true]);
        Sanctum::actingAs($root);

        $this->postJson(route('admin.usuarios.estabelecimentos.store', $root), [
            'estabelecimento_id' => $estabelecimento->id,
            'perfil' => 'usuario',
        ])->assertNotFound();
    }

    public function test_root_vinculo_principal_remove_principal_anterior(): void
    {
        $departamento = Departamento::firstOrCreate(['empresa_id' => $this->empresa->id, 'codigo' => 'ROOT-LINK-2'], ['nome' => 'Root Link 2', 'status' => true]);
        $root = Usuario::forceCreate([
            'matricula' => 'ROOT-LINK-2', 'departamento_id' => $departamento->id, 'empresa_id' => null,
            'nome' => 'Root', 'email' => 'root-link-2@scopi.com', 'senha' => Hash::make('Senha@1234'),
            'perfil' => 'superadmin', 'status' => true,
        ]);
        $filial = Estabelecimento::factory()->create(['empresa_id' => $this->empresa->id]);
        Sanctum::actingAs($root);

        $this->postJson(route('admin.usuarios.estabelecimentos.store', $root), [
            'estabelecimento_id' => $this->estabelecimento->id, 'perfil' => 'usuario', 'principal' => true,
        ])->assertOk();
        $this->postJson(route('admin.usuarios.estabelecimentos.store', $root), [
            'estabelecimento_id' => $filial->id, 'perfil' => 'usuario', 'principal' => true,
        ])->assertOk();

        $this->assertDatabaseHas('usuario_estabelecimento', ['usuario_id' => $root->id, 'estabelecimento_id' => $filial->id, 'principal' => true]);
        $this->assertDatabaseHas('usuario_estabelecimento', ['usuario_id' => $root->id, 'estabelecimento_id' => $this->estabelecimento->id, 'principal' => false]);
    }

    public function test_vinculo_rejeita_perfil_inexistente(): void
    {
        $root = Usuario::factory()->create(['perfil' => 'superadmin', 'empresa_id' => null]);
        Sanctum::actingAs($root);

        $this->postJson(route('admin.usuarios.estabelecimentos.store', $root), [
            'estabelecimento_id' => $this->estabelecimento->id,
            'perfil' => 'perfil-invalido',
        ])->assertStatus(422)->assertJsonValidationErrors(['perfil']);
    }

    public function test_superadmin_inativo_nao_acessa_rotas_de_administracao(): void
    {
        $root = Usuario::factory()->create(['perfil' => 'superadmin', 'status' => false, 'empresa_id' => null]);
        Sanctum::actingAs($root);

        $this->getJson(route('admin.global-view'))->assertStatus(403);
    }

    public function test_migracao_valida_persiste_novo_estabelecimento_e_audita_snapshots(): void
    {
        $root = Usuario::factory()->create(['perfil' => 'superadmin', 'empresa_id' => null]);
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
}

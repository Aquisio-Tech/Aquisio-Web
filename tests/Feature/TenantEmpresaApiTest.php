<?php

namespace Tests\Feature;

use App\Enums\ClienteSaasStatus;
use App\Enums\PlanoSaas;
use App\Models\ClienteSaas;
use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TenantEmpresaApiTest extends TestCase
{
    use DatabaseTransactions;

    private ClienteSaas $cliente;

    protected function setUp(): void
    {
        parent::setUp();

        $this->cliente = ClienteSaas::create([
            'tipo_pessoa' => 'PJ', 'documento' => '12345678000195', 'razao_social' => 'Cliente Teste',
            'status' => ClienteSaasStatus::Ativo, 'plano' => PlanoSaas::Basico,
            'max_empresas' => 2, 'max_matrizes' => 2, 'max_filiais' => 0, 'max_usuarios' => 2,
        ]);
        $this->empresa->update(['cliente_saas_id' => $this->cliente->id]);
    }

    public function test_administrador_cria_empresa_e_matriz_do_seu_cliente(): void
    {
        $admin = Usuario::factory()->administrador()->create(['empresa_id' => $this->empresa->id]);
        Sanctum::actingAs($admin);

        $this->postJson(route('empresas.store'), [
            'razao_social' => 'Nova Empresa', 'nome_fantasia' => 'Nova', 'cnpj' => '04252011000110',
            'nome_estabelecimento' => 'Nova Matriz',
        ])->assertCreated()->assertJsonPath('data.cliente_saas_id', $this->cliente->id);

        $novaEmpresa = Empresa::query()->where('cnpj', '04252011000110')->firstOrFail();
        $this->assertSame($this->cliente->id, $novaEmpresa->cliente_saas_id);
        $this->assertDatabaseHas('estabelecimento', ['empresa_id' => $novaEmpresa->id, 'matriz' => true]);
    }

    public function test_administrador_nao_excede_limite_de_empresas(): void
    {
        $this->cliente->update(['max_empresas' => 1]);
        $admin = Usuario::factory()->administrador()->create(['empresa_id' => $this->empresa->id]);
        Sanctum::actingAs($admin);

        $this->postJson(route('empresas.store'), [
            'razao_social' => 'Empresa Bloqueada', 'cnpj' => '04252011000110', 'nome_estabelecimento' => 'Matriz',
        ])->assertUnprocessable()->assertJsonValidationErrors('empresa');
    }

    public function test_selecionar_empresa_sem_estabelecimento_define_o_contexto_principal(): void
    {
        $admin = Usuario::factory()->administrador()->create(['empresa_id' => $this->empresa->id]);
        Sanctum::actingAs($admin);

        $this->postJson(route('auth.contexto.selecionar'), [
            'empresa_id' => $this->empresa->id,
        ])->assertOk()->assertJsonPath('data.empresa.id', $this->empresa->id)
            ->assertJsonPath('data.estabelecimento.id', $this->estabelecimento->id);
    }

    public function test_usuario_comum_nao_pode_criar_empresa(): void
    {
        $usuario = Usuario::factory()->create(['empresa_id' => $this->empresa->id]);
        Sanctum::actingAs($usuario);

        $this->postJson(route('empresas.store'), [
            'razao_social' => 'Empresa Proibida', 'cnpj' => '98765432000199', 'nome_estabelecimento' => 'Matriz',
        ])->assertForbidden();
    }

    public function test_limite_de_usuarios_e_aplicado_dentro_da_transacao(): void
    {
        $this->cliente->update(['max_usuarios' => 1]);
        $admin = Usuario::factory()->administrador()->create(['empresa_id' => $this->empresa->id]);
        Sanctum::actingAs($admin);
        $departamento = Departamento::create(['empresa_id' => $this->empresa->id, 'codigo' => 'LIMIT-DEP', 'nome' => 'Limite', 'status' => true]);

        $this->postJson(route('usuarios.store'), [
            'departamento_id' => $departamento->id, 'nome' => 'Usuário Bloqueado',
            'email' => 'bloqueado@aquisio.com', 'senha' => 'SenhaForte@123', 'perfil' => 'usuario',
        ])->assertUnprocessable()->assertJsonValidationErrors('usuario');

        $this->assertDatabaseMissing('usuario', ['email' => 'bloqueado@aquisio.com']);
    }
}

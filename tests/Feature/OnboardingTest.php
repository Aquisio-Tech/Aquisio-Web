<?php

namespace Tests\Feature;

use App\Models\ClienteSaas;
use App\Models\Empresa;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OnboardingTest extends TestCase
{
    use DatabaseTransactions;

    public function test_usuario_sem_empresa_cria_empresa_matriz_e_se_vincula_como_administrador(): void
    {
        $usuario = Usuario::factory()->create(['empresa_id' => null]);
        $usuario->forceFill(['empresa_id' => null])->saveQuietly();
        Sanctum::actingAs($usuario);

        $response = $this->postJson(route('onboarding.empresa.store'), [
            'razao_social' => 'Empresa Onboarding',
            'nome_fantasia' => 'Onboarding',
            'cnpj' => '27.865.757/0001-02',
            'codigo_estabelecimento' => 'MATRIZ-ONB',
            'nome_estabelecimento' => 'Matriz Onboarding',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.estabelecimento.matriz', true)
            ->assertJsonPath('data.empresa.estabelecimentos.0.id', fn (int $id): bool => $id > 0);
        $empresa = Empresa::query()->where('cnpj', '27865757000102')->firstOrFail();
        $this->assertNotNull($empresa->cliente_saas_id);
        $this->assertDatabaseHas('cliente_saas', ['id' => $empresa->cliente_saas_id, 'documento' => '27865757000102']);
        $this->assertDatabaseHas('estabelecimento', ['empresa_id' => $empresa->id, 'cnpj' => '27865757000102']);
        $this->assertDatabaseHas('usuario', ['id' => $usuario->id, 'cliente_saas_id' => $empresa->cliente_saas_id, 'empresa_id' => $empresa->id, 'perfil' => 'administrador']);
        $this->assertNotNull($usuario->fresh()->departamento_id);
        $this->assertDatabaseHas('usuario', ['id' => $usuario->id, 'empresa_id' => $empresa->id, 'perfil' => 'administrador']);
        $this->assertDatabaseHas('usuario_estabelecimento', ['usuario_id' => $usuario->id, 'perfil' => 'administrador', 'principal' => true]);
    }

    public function test_usuario_ja_vinculado_nao_pode_executar_onboarding(): void
    {
        $usuario = Usuario::factory()->create(['empresa_id' => $this->empresa->id]);
        Sanctum::actingAs($usuario);

        $this->postJson(route('onboarding.empresa.store'), [
            'razao_social' => 'Empresa Indevida',
            'cnpj' => '12345678000195',
            'codigo_estabelecimento' => 'MATRIZ-ONB-2',
            'nome_estabelecimento' => 'Matriz',
        ])->assertUnprocessable()->assertJsonValidationErrors(['usuario']);
    }

    public function test_administrador_atribuido_a_cliente_cria_empresa_no_cliente_existente(): void
    {
        $cliente = ClienteSaas::create([
            'tipo_pessoa' => 'PJ',
            'documento' => '12345678000188',
            'razao_social' => 'Cliente A',
            'status' => 'ativo',
            'plano' => 'basico',
        ]);
        $usuario = Usuario::factory()->create(['empresa_id' => null, 'cliente_saas_id' => $cliente->id]);
        $usuario->forceFill(['empresa_id' => null, 'cliente_saas_id' => $cliente->id])->saveQuietly();
        Sanctum::actingAs($usuario);

        $this->postJson(route('onboarding.empresa.store'), [
            'razao_social' => 'Empresa Cliente A',
            'cnpj' => '12345678000195',
            'nome_estabelecimento' => 'Matriz Cliente A',
        ])->assertCreated();

        $this->assertSame(1, ClienteSaas::query()->count());
        $empresa = Empresa::query()->where('cnpj', '12345678000195')->firstOrFail();
        $this->assertSame($cliente->id, $empresa->cliente_saas_id);
        $this->assertSame($empresa->id, $usuario->fresh()->empresa_id);
        $this->assertDatabaseMissing('cliente_saas', ['razao_social' => 'Empresa Cliente A']);
        $this->getJson(route('auth.me'))->assertJsonMissing(['onboarding_required' => true]);
    }

    public function test_auth_me_indica_onboarding_sem_bloquear_endpoint(): void
    {
        $usuario = Usuario::factory()->create(['empresa_id' => null]);
        $usuario->forceFill(['empresa_id' => null])->saveQuietly();
        Sanctum::actingAs($usuario);

        $this->getJson(route('auth.me'))->assertOk()->assertJsonPath('onboarding_required', true)->assertJsonPath('onboarding_reason', 'empresa_nao_configurada');
        $this->getJson(route('auth.contextos'))
            ->assertOk()
            ->assertJsonPath('data', [])
            ->assertJsonPath('onboarding_required', true)
            ->assertJsonPath('onboarding_reason', 'empresa_nao_configurada');
    }
}

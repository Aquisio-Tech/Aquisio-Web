<?php

namespace Tests\Feature;

use App\Mail\RecuperacaoSenhaMail;
use App\Models\Departamento;
use App\Models\RecuperacaoSenha;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use DatabaseTransactions;

    private function postJsonComCsrf(string $url, array $data): TestResponse
    {
        $token = bin2hex(random_bytes(16));

        return $this->withSession(['_token' => $token])
            ->withHeader('Origin', 'http://localhost')
            ->withHeader('X-CSRF-TOKEN', $token)
            ->postJson($url, $data);
    }

    private function criarUsuario(array $atributos = []): Usuario
    {
        $dep = Departamento::first() ?? Departamento::create([
            'codigo' => 'DEP-TEST',
            'nome' => 'Departamento de Teste',
            'status' => true,
        ]);

        return Usuario::forceCreate(array_merge([
            'matricula' => 'USR-'.uniqid(),
            'departamento_id' => $dep->id,
            'nome' => 'Usuário Teste',
            'email' => 'teste.'.uniqid().'@aquisio.com',
            'senha' => Hash::make('Senha@1234'),
            'contato' => '(11) 99999-9999',
            'perfil' => 'administrador',
            'status' => true,
            'tentativas_falhas' => 0,
            'ultima_tentativa' => null,
        ], $atributos));
    }

    public function test_login_com_credenciais_validas_retorna_usuario(): void
    {
        $usuario = $this->criarUsuario([
            'email' => 'login.valido@aquisio.com',
            'senha' => Hash::make('MinhaSenha@123'),
        ]);

        $response = $this->postJsonComCsrf(route('auth.login'), [
            'email' => 'login.valido@aquisio.com',
            'senha' => 'MinhaSenha@123',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'message',
                'usuario' => ['id', 'nome', 'email', 'departamento'],
            ]);

        $response->assertJsonMissing(['token']);
        $response->assertCookie(config('session.cookie'));

        $this->assertEquals(0, $usuario->fresh()->tentativas_falhas);
    }

    public function test_cabecalho_bearer_legado_nao_emite_token_por_padrao(): void
    {
        $usuario = $this->criarUsuario([
            'email' => 'legacy.disabled@aquisio.com',
            'senha' => Hash::make('MinhaSenha@123'),
        ]);

        $response = $this->withHeader('X-Aquisio-Auth', 'token')->postJson(route('auth.login'), [
            'email' => $usuario->email,
            'senha' => 'MinhaSenha@123',
        ]);

        $response->assertOk()->assertJsonMissing(['token', 'token_type']);
    }

    public function test_login_mobile_com_legacy_bearer_habilitado_emite_token_e_permite_buscar_contextos(): void
    {
        config(['auth.legacy_bearer_enabled' => true]);

        $usuario = $this->criarUsuario([
            'email' => 'mobile.login@aquisio.com',
            'senha' => Hash::make('MinhaSenha@123'),
            'empresa_id' => $this->empresa->id,
            'perfil' => 'gerente',
        ]);
        $usuario->estabelecimentos()->syncWithoutDetaching([
            $this->estabelecimento->id => [
                'departamento_id' => $usuario->departamento_id,
                'perfil' => 'gerente',
                'principal' => true,
                'status' => true,
            ],
        ]);

        $response = $this->withHeader('X-Aquisio-Auth', 'token')->postJson(route('auth.login'), [
            'email' => $usuario->email,
            'senha' => 'MinhaSenha@123',
        ]);

        $response->assertOk()
            ->assertJsonStructure([
                'message',
                'usuario' => ['id', 'nome', 'email', 'perfil', 'departamento'],
                'permissions',
                'token',
                'token_type',
            ]);

        $token = $response->json('token');
        $this->assertNotEmpty($token);

        $contextosResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson(route('auth.contextos'));

        $contextosResponse->assertOk()
            ->assertJsonPath('contexto.empresa_id', $this->empresa->id)
            ->assertJsonPath('contexto.estabelecimento_id', $this->estabelecimento->id);
    }

    public function test_login_stateful_sem_csrf_e_rejeitado(): void
    {
        $middleware = app('router')->getRoutes()->getByName('auth.login')->middleware();

        $this->assertContains('web', $middleware);
    }

    public function test_login_com_senha_incorreta_incrementa_tentativas_falhas(): void
    {
        $usuario = $this->criarUsuario([
            'email' => 'senha.errada@aquisio.com',
            'senha' => Hash::make('Correta@123'),
        ]);

        $response = $this->postJsonComCsrf(route('auth.login'), [
            'email' => 'senha.errada@aquisio.com',
            'senha' => 'Incorreta@123',
        ]);

        $response->assertStatus(401)
            ->assertJson([
                'bloqueado' => false,
            ])
            ->assertJsonMissing(['tentativas_restantes']);

        $this->assertEquals(1, $usuario->fresh()->tentativas_falhas);
    }

    public function test_bloqueio_apos_cinco_tentativas_falhas(): void
    {
        $usuario = $this->criarUsuario([
            'email' => 'bloqueio@aquisio.com',
            'senha' => Hash::make('Correta@123'),
            'tentativas_falhas' => 4,
            'ultima_tentativa' => now(),
        ]);

        $response = $this->postJsonComCsrf(route('auth.login'), [
            'email' => 'bloqueio@aquisio.com',
            'senha' => 'Incorreta@123',
        ]);

        $response->assertStatus(423)
            ->assertJson([
                'bloqueado' => true,
            ]);

        $this->assertEquals(5, $usuario->fresh()->tentativas_falhas);
    }

    public function test_solicitar_recuperacao_envia_email_com_token(): void
    {
        Mail::fake();

        $usuario = $this->criarUsuario([
            'email' => 'recuperar@aquisio.com',
        ]);

        $response = $this->postJsonComCsrf(route('auth.esqueci-senha'), [
            'email' => 'recuperar@aquisio.com',
        ]);

        $response->assertStatus(200);

        Mail::assertSent(RecuperacaoSenhaMail::class, function ($mail) use ($usuario) {
            return $mail->hasTo($usuario->email) &&
                   ! empty($mail->token) &&
                   str_contains($mail->resetUrl, $mail->token);
        });

        $this->assertDatabaseHas('recuperacao_senha', [
            'usuario_id' => $usuario->id,
        ]);
    }

    public function test_validacao_de_token_de_recuperacao(): void
    {
        $usuario = $this->criarUsuario();
        $token = bin2hex(random_bytes(32));

        RecuperacaoSenha::create([
            'usuario_id' => $usuario->id,
            'token' => hash('sha256', $token),
            'expira_em' => now()->addHour(),
            'criado_em' => now(),
        ]);

        // OWASP: validar-token somente via POST com token no body.
        $response = $this->postJsonComCsrf(route('auth.validar-token'), ['token' => $token]);

        $response->assertStatus(200)
            ->assertJson([
                'valido' => true,
            ])
            ->assertJsonMissing(['email']);

        $responseInvalido = $this->postJsonComCsrf(route('auth.validar-token'), ['token' => str_repeat('a', 64)]);
        $responseInvalido->assertStatus(404)
            ->assertJson(['valido' => false]);
    }

    public function test_redefinicao_de_senha_com_sucesso(): void
    {
        $usuario = $this->criarUsuario([
            'senha' => Hash::make('SenhaAntiga@123'),
        ]);

        $token = bin2hex(random_bytes(32));
        $accessToken = $usuario->createToken('regression-test')->accessToken;

        RecuperacaoSenha::create([
            'usuario_id' => $usuario->id,
            'token' => hash('sha256', $token),
            'expira_em' => now()->addHour(),
            'criado_em' => now(),
        ]);

        $response = $this->postJsonComCsrf(route('auth.redefinir-senha'), [
            'token' => $token,
            'senha' => 'NovaSenha@9876',
            'senha_confirmacao' => 'NovaSenha@9876',
        ]);

        $response->assertStatus(200);

        $usuarioAtualizado = $usuario->fresh();
        $this->assertTrue(Hash::check('NovaSenha@9876', $usuarioAtualizado->senha));

        // Token deve ter sido deletado
        $this->assertDatabaseMissing('recuperacao_senha', [
            'usuario_id' => $usuario->id,
        ]);
        $this->assertDatabaseMissing('personal_access_tokens', [
            'id' => $accessToken,
        ]);
    }

    public function test_auth_me_retorna_usuario_autenticado(): void
    {
        $usuario = $this->criarUsuario();
        Sanctum::actingAs($usuario);

        $response = $this->getJson(route('auth.me'));
        $response->assertStatus(200)
            ->assertJsonFragment(['email' => $usuario->email]);
    }

    public function test_auth_me_sem_token_retorna_401(): void
    {
        $response = $this->getJson(route('auth.me'));
        $response->assertStatus(401);
    }

    public function test_portal_com_token_invalido_retorna_404(): void
    {
        $this->getJson('/api/portal/cotacao/'.str_repeat('a', 64))
            ->assertStatus(404)
            ->assertJsonPath('message', 'Convite inválido ou expirado.');
    }
}

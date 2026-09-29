<?php

namespace Tests\Feature;

use App\Mail\RecuperacaoSenhaMail;
use App\Models\Departamento;
use App\Models\RecuperacaoSenha;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use DatabaseTransactions;

    private function criarUsuario(array $atributos = []): Usuario
    {
        $dep = Departamento::first() ?? Departamento::create([
            'codigo' => 'DEP-TEST',
            'nome' => 'Departamento de Teste',
            'status' => true,
        ]);

        return Usuario::create(array_merge([
            'matricula' => 'USR-'.uniqid(),
            'departamento_id' => $dep->id,
            'nome' => 'Usuário Teste',
            'email' => 'teste.'.uniqid().'@scopi.com',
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
            'email' => 'login.valido@scopi.com',
            'senha' => Hash::make('MinhaSenha@123'),
        ]);

        $response = $this->postJson(route('auth.login'), [
            'email' => 'login.valido@scopi.com',
            'senha' => 'MinhaSenha@123',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'message',
                'usuario' => ['id', 'nome', 'email', 'departamento'],
            ]);

        $this->assertEquals(0, $usuario->fresh()->tentativas_falhas);
    }

    public function test_login_com_senha_incorreta_incrementa_tentativas_falhas(): void
    {
        $usuario = $this->criarUsuario([
            'email' => 'senha.errada@scopi.com',
            'senha' => Hash::make('Correta@123'),
        ]);

        $response = $this->postJson(route('auth.login'), [
            'email' => 'senha.errada@scopi.com',
            'senha' => 'Incorreta@123',
        ]);

        $response->assertStatus(401)
            ->assertJson([
                'tentativas_restantes' => 4,
                'bloqueado' => false,
            ]);

        $this->assertEquals(1, $usuario->fresh()->tentativas_falhas);
    }

    public function test_bloqueio_apos_cinco_tentativas_falhas(): void
    {
        $usuario = $this->criarUsuario([
            'email' => 'bloqueio@scopi.com',
            'senha' => Hash::make('Correta@123'),
            'tentativas_falhas' => 4,
            'ultima_tentativa' => now(),
        ]);

        $response = $this->postJson(route('auth.login'), [
            'email' => 'bloqueio@scopi.com',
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
            'email' => 'recuperar@scopi.com',
        ]);

        $response = $this->postJson(route('auth.esqueci-senha'), [
            'email' => 'recuperar@scopi.com',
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
            'token' => $token,
            'expira_em' => now()->addHour(),
            'criado_em' => now(),
        ]);

        $response = $this->getJson(route('auth.validar-token', ['token' => $token]));

        $response->assertStatus(200)
            ->assertJson([
                'valido' => true,
                'email' => $usuario->email,
            ]);

        $responseInvalido = $this->getJson(route('auth.validar-token', ['token' => 'token-inexistente']));
        $responseInvalido->assertStatus(404)
            ->assertJson(['valido' => false]);
    }

    public function test_redefinicao_de_senha_com_sucesso(): void
    {
        $usuario = $this->criarUsuario([
            'senha' => Hash::make('SenhaAntiga@123'),
        ]);

        $token = bin2hex(random_bytes(32));

        RecuperacaoSenha::create([
            'usuario_id' => $usuario->id,
            'token' => $token,
            'expira_em' => now()->addHour(),
            'criado_em' => now(),
        ]);

        $response = $this->postJson(route('auth.redefinir-senha'), [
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
    }
}

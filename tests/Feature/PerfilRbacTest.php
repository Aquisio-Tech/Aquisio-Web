<?php

namespace Tests\Feature;

use App\Models\Departamento;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PerfilRbacTest extends TestCase
{
    use DatabaseTransactions;

    private function criarUsuarioComPerfil(string $perfil, bool $status = true): Usuario
    {
        $dep = Departamento::first() ?? Departamento::create([
            'codigo' => 'DEP-'.uniqid(),
            'nome' => 'Departamento RBAC',
            'status' => true,
        ]);

        return Usuario::forceCreate([
            'matricula' => 'USR-'.uniqid(),
            'departamento_id' => $dep->id,
            'nome' => 'Usuário '.ucfirst($perfil),
            'email' => 'rbac.'.uniqid().'@scopi.com',
            'senha' => Hash::make('Senha@1234'),
            'contato' => '(11) 99999-9999',
            'perfil' => $perfil,
            'status' => $status,
            'tentativas_falhas' => 0,
            'ultima_tentativa' => null,
        ]);
    }

    public function test_usuario_com_perfil_comum_recebe_403_ao_tentar_acessar_usuarios(): void
    {
        $usuarioComum = $this->criarUsuarioComPerfil('usuario');
        Sanctum::actingAs($usuarioComum);

        $response = $this->getJson(route('usuarios.index'));

        $response->assertStatus(403)
            ->assertJsonStructure([
                'message',
                'perfil_atual',
                'perfis_permitidos',
            ]);
    }

    public function test_administrador_consegue_acessar_gestao_de_usuarios(): void
    {
        $admin = $this->criarUsuarioComPerfil('administrador');
        Sanctum::actingAs($admin);

        $response = $this->getJson(route('usuarios.index'));

        $response->assertStatus(200)
            ->assertJsonStructure(['data']);
    }

    public function test_comprador_consegue_acessar_cotacoes_mas_nao_usuarios(): void
    {
        $comprador = $this->criarUsuarioComPerfil('comprador');
        Sanctum::actingAs($comprador);

        // Acesso a cotações é permitido para comprador
        $responseCotacoes = $this->getJson(route('cotacoes.index'));
        $responseCotacoes->assertStatus(200);

        // Acesso a usuários é negado para comprador
        $responseUsuarios = $this->getJson(route('usuarios.index'));
        $responseUsuarios->assertStatus(403);
    }

    public function test_usuario_comum_consegue_acessar_solicitacoes_de_produto(): void
    {
        $usuarioComum = $this->criarUsuarioComPerfil('usuario');
        Sanctum::actingAs($usuarioComum);

        $response = $this->getJson(route('solicitacoes.index'));
        $response->assertStatus(200);
    }

    public function test_usuario_inativo_recebe_403_em_rotas_protegidas(): void
    {
        $usuarioInativo = $this->criarUsuarioComPerfil('administrador', false);
        Sanctum::actingAs($usuarioInativo);

        $response = $this->getJson(route('solicitacoes.index'));
        $response->assertStatus(403)
            ->assertJsonFragment([
                'message' => 'Acesso bloqueado: usuário inativo no sistema.',
            ]);
    }

    public function test_login_retorna_token_bearer_e_array_de_permissoes(): void
    {
        $usuario = $this->criarUsuarioComPerfil('comprador');

        $response = $this->postJson(route('auth.login'), [
            'email' => $usuario->email,
            'senha' => 'Senha@1234',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'token_type' => 'Bearer',
            ])
            ->assertJsonStructure([
                'token',
                'token_type',
                'usuario',
                'permissions',
            ]);

        $permissions = $response->json('permissions');
        $this->assertIsArray($permissions);
        $this->assertContains('cotacoes.view', $permissions);
        $this->assertNotContains('usuarios.manage', $permissions);
    }

    public function test_endpoint_auth_me_retorna_permissoes_do_perfil(): void
    {
        $usuario = $this->criarUsuarioComPerfil('administrador');
        Sanctum::actingAs($usuario);

        $response = $this->getJson(route('auth.me'));

        $response->assertStatus(200)
            ->assertJsonStructure([
                'usuario',
                'permissions',
            ]);

        $permissions = $response->json('permissions');
        $this->assertContains('usuarios.manage', $permissions);
        $this->assertContains('dashboard.view', $permissions);
    }
}

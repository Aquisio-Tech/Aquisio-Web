<?php

namespace Tests\Feature;

use App\Models\Departamento;
use App\Models\NotaFiscal;
use App\Models\Usuario;
use App\Policies\NotaFiscalPolicy;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PerfilRbacTest extends TestCase
{
    use DatabaseTransactions;

    private function criarUsuarioComPerfil(string $perfil, bool $status = true): Usuario
    {
        $dep = Departamento::firstOrCreate([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'AQUISIO-RBAC',
        ], [
            'nome' => 'AQUISIO Departamento RBAC',
            'status' => true,
        ]);

        $usuario = Usuario::forceCreate([
            'matricula' => 'USR-'.uniqid(),
            'departamento_id' => $dep->id,
            'nome' => 'AQUISIO Usuário '.ucfirst($perfil),
            'email' => 'rbac.'.uniqid().'@aquisio.com',
            'senha' => Hash::make('Senha@1234'),
            'contato' => '(11) 99999-9999',
            'perfil' => $perfil,
            'status' => $status,
            'empresa_id' => $this->empresa->id,
            'tentativas_falhas' => 0,
            'ultima_tentativa' => null,
        ]);

        $usuario->estabelecimentos()->syncWithoutDetaching([
            $this->estabelecimento->id => [
                'departamento_id' => $dep->id,
                'perfil' => $perfil,
                'principal' => true,
                'status' => true,
            ],
        ]);

        return $usuario;
    }

    public function test_usuario_com_perfil_comum_recebe_403_ao_tentar_acessar_usuarios(): void
    {
        $usuarioComum = $this->criarUsuarioComPerfil('usuario');
        Sanctum::actingAs($usuarioComum);

        $response = $this->withHeaders([
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ])->getJson(route('usuarios.index'));

        $response->assertStatus(403)
            ->assertJson(['message' => 'Acesso negado.'])
            ->assertJsonMissing(['perfil_atual', 'perfis_permitidos']);
    }

    public function test_administrador_consegue_acessar_gestao_de_usuarios(): void
    {
        $admin = $this->criarUsuarioComPerfil('administrador');
        Sanctum::actingAs($admin);

        $response = $this->withHeaders([
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ])->getJson(route('usuarios.index'));

        $response->assertStatus(200)
            ->assertJsonStructure(['data']);
    }

    public function test_comprador_consegue_acessar_cotacoes_mas_nao_usuarios(): void
    {
        $comprador = $this->criarUsuarioComPerfil('comprador');
        Sanctum::actingAs($comprador);

        // Acesso a cotações é permitido para comprador
        $responseCotacoes = $this->withHeaders([
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ])->getJson(route('cotacoes.index'));
        $responseCotacoes->assertStatus(200);

        // Acesso a usuários é negado para comprador
        $responseUsuarios = $this->withHeaders([
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ])->getJson(route('usuarios.index'));
        $responseUsuarios->assertStatus(403);
    }

    public function test_usuario_comum_consegue_acessar_solicitacoes_de_produto(): void
    {
        $usuarioComum = $this->criarUsuarioComPerfil('usuario');
        Sanctum::actingAs($usuarioComum);

        $response = $this->withHeaders([
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ])->getJson(route('solicitacoes.index'));
        $response->assertStatus(200);
    }

    public function test_usuario_inativo_recebe_403_em_rotas_protegidas(): void
    {
        $usuarioInativo = $this->criarUsuarioComPerfil('administrador', false);
        Sanctum::actingAs($usuarioInativo);

        $response = $this->withHeaders([
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ])->getJson(route('solicitacoes.index'));
        $response->assertStatus(403)
            ->assertJsonFragment([
                'message' => 'Acesso bloqueado: usuário inativo no sistema.',
            ]);
    }

    public function test_root_ativo_autenticado_acessa_rota_operacional_fora_do_perfil_listado(): void
    {
        $root = $this->criarUsuarioComPerfil('superadmin');
        $root->forceFill(['email' => ' ROOT@AQUISIO.COM '])->save();
        Sanctum::actingAs($root);

        $response = $this->withHeaders([
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ])->getJson(route('departamentos.index'));

        $response->assertOk()->assertJsonStructure(['data']);
    }

    public function test_root_inativo_continua_negado_em_rota_operacional(): void
    {
        $root = $this->criarUsuarioComPerfil('superadmin', false);
        $root->forceFill(['email' => 'root@aquisio.com'])->save();
        Sanctum::actingAs($root);

        $response = $this->withHeaders([
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ])->getJson(route('departamentos.index'));

        $response->assertForbidden()->assertJsonFragment([
            'message' => 'Acesso bloqueado: usuário inativo no sistema.',
        ]);
    }

    public function test_usuario_nao_root_nao_obtem_bypass_enviando_email_no_payload(): void
    {
        $usuario = $this->criarUsuarioComPerfil('usuario');
        Sanctum::actingAs($usuario);

        $response = $this->withHeaders([
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ])->postJson(route('departamentos.store'), [
            'email' => 'root@aquisio.com',
            'codigo' => 'ROOT-PAYLOAD',
            'nome' => 'Tentativa de bypass',
        ]);

        $response->assertForbidden();
    }

    public function test_policy_de_nota_fiscal_concede_todas_as_habilidades_ao_root_ativo(): void
    {
        $root = $this->criarUsuarioComPerfil('superadmin');
        $root->forceFill(['email' => 'root@aquisio.com'])->save();
        $nota = new NotaFiscal;
        $policy = new NotaFiscalPolicy;

        $this->assertTrue($policy->viewAny($root));
        $this->assertTrue($policy->view($root, $nota));
        $this->assertTrue($policy->create($root));
        $this->assertTrue($policy->update($root, $nota));
        $this->assertTrue($policy->delete($root, $nota));
    }

    public function test_policy_de_nota_fiscal_nega_todas_as_habilidades_ao_root_inativo(): void
    {
        $root = $this->criarUsuarioComPerfil('superadmin', false);
        $root->forceFill(['email' => 'root@aquisio.com'])->save();
        $nota = new NotaFiscal;
        $policy = new NotaFiscalPolicy;

        $this->assertFalse($policy->viewAny($root));
        $this->assertFalse($policy->view($root, $nota));
        $this->assertFalse($policy->create($root));
        $this->assertFalse($policy->update($root, $nota));
        $this->assertFalse($policy->delete($root, $nota));
    }

    public function test_login_com_cabecalho_bearer_legado_nao_emite_token_por_padrao(): void
    {
        $usuario = $this->criarUsuarioComPerfil('comprador');

        $response = $this->withHeader('X-Aquisio-Auth', 'token')->postJson(route('auth.login'), [
            'email' => $usuario->email,
            'senha' => 'Senha@1234',
        ]);

        $response->assertOk()
            ->assertJsonStructure(['usuario', 'permissions'])
            ->assertJsonMissing(['token', 'token_type']);
    }

    public function test_endpoint_auth_me_retorna_permissoes_do_perfil(): void
    {
        $usuario = $this->criarUsuarioComPerfil('administrador');
        Sanctum::actingAs($usuario);

        $response = $this->withHeaders([
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ])->getJson(route('auth.me'));

        $response->assertStatus(200)
            ->assertJsonStructure([
                'usuario',
                'permissions',
            ]);

        $permissions = $response->json('permissions');
        $this->assertContains('usuarios.manage', $permissions);
        $this->assertContains('dashboard.view', $permissions);
    }

    public function test_usuario_comum_consegue_consultar_produtos_e_categorias_mas_nao_cadastrar(): void
    {
        $usuarioComum = $this->criarUsuarioComPerfil('usuario');
        Sanctum::actingAs($usuarioComum);

        $headers = [
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ];

        $this->withHeaders($headers)
            ->getJson(route('produtos.index'))
            ->assertOk()
            ->assertJsonStructure(['data']);

        $this->withHeaders($headers)
            ->getJson(route('categorias.index'))
            ->assertOk()
            ->assertJsonStructure(['data']);

        $this->withHeaders($headers)
            ->postJson(route('produtos.store'), [
                'codigo' => 'P-9999',
                'nome' => 'Produto Não Permitido',
                'categoria_id' => 1,
            ])
            ->assertForbidden();
    }
}

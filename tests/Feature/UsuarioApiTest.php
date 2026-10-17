<?php

namespace Tests\Feature;

use App\Models\Departamento;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class UsuarioApiTest extends TestCase
{
    use DatabaseTransactions;

    private Departamento $departamento;

    private Usuario $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->departamento = Departamento::create([
            'codigo' => 'DEP-FIN-'.uniqid(),
            'empresa_id' => $this->empresa->id,
            'nome' => 'Financeiro',
            'status' => true,
        ]);

        $this->admin = Usuario::firstOrCreate(
            ['email' => 'admin.test@aquisio.com', 'empresa_id' => $this->empresa->id],
            [
                'matricula' => 'ADM-TEST',
                'empresa_id' => $this->empresa->id,
                'departamento_id' => $this->departamento->id,
                'nome' => 'Admin Teste',
                'senha' => 'Segredo@123',
                'contato' => '(11) 99999-9999',
            ]
        );
        $this->admin->perfil = 'administrador';
        $this->admin->status = true;
        $this->admin->save();

        Sanctum::actingAs($this->admin);
    }

    public function test_acesso_sem_autenticacao_retorna_401(): void
    {
        // Limpa autenticação do Sanctum
        auth()->forgetGuards();

        $response = $this->getJson(route('usuarios.index'), [
            'Authorization' => '',
        ]);

        $response->assertStatus(401);
    }

    public function test_pode_listar_usuarios(): void
    {
        $response = $this->getJson(route('usuarios.index'));

        $response->assertStatus(200);
    }

    public function test_pode_criar_usuario(): void
    {
        $dados = [
            'matricula' => 'MAT-9901',
            'departamento_id' => $this->departamento->id,
            'nome' => 'Novo Usuário Sistema',
            'email' => 'novo.'.uniqid().'@aquisio.com',
            'senha' => 'SenhaForte@123',
            'contato' => '(11) 98888-7777',
            'perfil' => 'comprador',
            'status' => true,
        ];

        $response = $this->postJson(route('usuarios.store'), $dados);

        $response->assertStatus(201)
            ->assertJsonFragment([
                'matricula' => 'MAT-9901',
                'nome' => 'Novo Usuário Sistema',
                'perfil' => 'comprador',
            ]);

        $this->assertDatabaseHas('usuario', [
            'matricula' => 'MAT-9901',
            'nome' => 'Novo Usuário Sistema',
        ]);
    }

    public function test_administrador_nao_pode_promover_usuario_a_superadmin(): void
    {
        $dados = [
            'departamento_id' => $this->departamento->id,
            'nome' => 'Tentativa de Escalação',
            'email' => 'escalacao.'.uniqid().'@aquisio.com',
            'senha' => 'SenhaForte@123',
            'perfil' => 'superadmin',
        ];

        $this->postJson(route('usuarios.store'), $dados)
            ->assertStatus(422)
            ->assertJsonValidationErrors('perfil');
    }

    public function test_superadmin_pode_promover_usuario(): void
    {
        $superadmin = Usuario::forceCreate([
            'matricula' => 'ROOT-'.uniqid(), 'departamento_id' => $this->departamento->id,
            'nome' => 'Root de Teste', 'email' => 'root.'.uniqid().'@aquisio.com',
            'senha' => Hash::make('SenhaForte@123'), 'perfil' => 'superadmin', 'status' => true, 'empresa_id' => $this->empresa->id,
        ]);
        $usuario = Usuario::forceCreate([
            'matricula' => 'USR-'.uniqid(), 'departamento_id' => $this->departamento->id,
            'nome' => 'Usuário Alvo', 'email' => 'alvo.'.uniqid().'@aquisio.com',
            'senha' => Hash::make('SenhaForte@123'), 'perfil' => 'usuario', 'status' => true, 'empresa_id' => $this->empresa->id,
        ]);
        Sanctum::actingAs($superadmin);

        $this->putJson(route('usuarios.update', $usuario->id), ['perfil' => 'superadmin'])
            ->assertOk()->assertJsonPath('data.perfil', 'superadmin');

        $this->assertSame('superadmin', $usuario->fresh()->perfil);
    }

    public function test_superadmin_nao_root_nao_pode_alterar_email_para_root(): void
    {
        $superadmin = Usuario::forceCreate([
            'matricula' => 'ROOT-'.uniqid(), 'departamento_id' => $this->departamento->id,
            'nome' => 'Superadmin de Teste', 'email' => 'superadmin.'.uniqid().'@aquisio.com',
            'senha' => Hash::make('SenhaForte@123'), 'perfil' => 'superadmin', 'status' => true, 'empresa_id' => $this->empresa->id,
        ]);
        $usuario = Usuario::forceCreate([
            'matricula' => 'USR-'.uniqid(), 'departamento_id' => $this->departamento->id,
            'nome' => 'Usuário Alvo', 'email' => 'alvo.'.uniqid().'@aquisio.com',
            'senha' => Hash::make('SenhaForte@123'), 'perfil' => 'usuario', 'status' => true, 'empresa_id' => $this->empresa->id,
        ]);
        Sanctum::actingAs($superadmin);

        $this->putJson(route('usuarios.update', $usuario->id), ['email' => 'root@aquisio.com'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');

        $this->assertNotSame('root@aquisio.com', $usuario->fresh()->email);
    }

    public function test_superadmin_nao_root_nao_pode_alterar_o_email_da_conta_root(): void
    {
        $superadmin = Usuario::forceCreate([
            'matricula' => 'ROOT-'.uniqid(), 'departamento_id' => $this->departamento->id,
            'nome' => 'Superadmin de Teste', 'email' => 'superadmin.'.uniqid().'@aquisio.com',
            'senha' => Hash::make('SenhaForte@123'), 'perfil' => 'superadmin', 'status' => true, 'empresa_id' => $this->empresa->id,
        ]);
        $root = Usuario::forceCreate([
            'matricula' => 'ROOT-CANONICO-'.uniqid(), 'departamento_id' => $this->departamento->id,
            'nome' => 'Root', 'email' => 'root@aquisio.com',
            'senha' => Hash::make('SenhaForte@123'), 'perfil' => 'superadmin', 'status' => true, 'empresa_id' => $this->empresa->id,
        ]);
        Sanctum::actingAs($superadmin);

        $this->putJson(route('usuarios.update', $root->id), ['email' => 'outro.'.uniqid().'@aquisio.com'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');

        $this->assertSame('root@aquisio.com', $root->fresh()->email);
    }

    public function test_pode_atualizar_usuario(): void
    {
        $usuario = Usuario::forceCreate([
            'matricula' => 'MAT-'.uniqid(),
            'departamento_id' => $this->departamento->id,
            'empresa_id' => $this->empresa->id,
            'nome' => 'Nome Antigo',
            'email' => 'antigo.'.uniqid().'@aquisio.com',
            'senha' => 'Segredo123',
            'perfil' => 'usuario',
            'status' => true,
        ]);

        $response = $this->putJson(route('usuarios.update', $usuario->id), [
            'nome' => 'Nome Atualizado',
            'perfil' => 'gerente',
        ]);

        $response->assertStatus(200)
            ->assertJsonFragment([
                'nome' => 'Nome Atualizado',
                'perfil' => 'gerente',
            ]);

        $this->assertEquals('Nome Atualizado', $usuario->fresh()->nome);
        $this->assertEquals('gerente', $usuario->fresh()->perfil);
    }

    public function test_pode_filtrar_usuarios(): void
    {
        $uniqueMatricula = 'MAT-'.uniqid();
        Usuario::forceCreate([
            'matricula' => $uniqueMatricula,
            'departamento_id' => $this->departamento->id,
            'nome' => 'Busca Especial '.uniqid(),
            'email' => 'busca.'.uniqid().'@aquisio.com',
            'senha' => 'Segredo123',
            'perfil' => 'cadastrador',
            'status' => true,
            'empresa_id' => $this->empresa->id,
        ]);

        $response = $this->getJson(route('usuarios.index', ['matricula' => $uniqueMatricula]));

        $response->assertStatus(200)
            ->assertJsonFragment(['matricula' => $uniqueMatricula]);
    }
}

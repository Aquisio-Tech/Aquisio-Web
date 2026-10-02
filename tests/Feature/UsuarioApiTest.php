<?php

namespace Tests\Feature;

use App\Models\Departamento;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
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
            ['email' => 'admin.test@scopi.com', 'empresa_id' => $this->empresa->id],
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
            'email' => 'novo.'.uniqid().'@scopi.com',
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

    public function test_pode_atualizar_usuario(): void
    {
        $usuario = Usuario::forceCreate([
            'matricula' => 'MAT-'.uniqid(),
            'departamento_id' => $this->departamento->id,
            'nome' => 'Nome Antigo',
            'email' => 'antigo.'.uniqid().'@scopi.com',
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
            'email' => 'busca.'.uniqid().'@scopi.com',
            'senha' => 'Segredo123',
            'perfil' => 'cadastrador',
            'status' => true,
        ]);

        $response = $this->getJson(route('usuarios.index', ['matricula' => $uniqueMatricula]));

        $response->assertStatus(200)
            ->assertJsonFragment(['matricula' => $uniqueMatricula]);
    }
}

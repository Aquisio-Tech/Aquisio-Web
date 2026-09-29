<?php

namespace Tests\Feature;

use App\Models\Departamento;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class UsuarioApiTest extends TestCase
{
    use DatabaseTransactions;

    private Departamento $departamento;

    protected function setUp(): void
    {
        parent::setUp();

        $this->departamento = Departamento::first() ?? Departamento::create([
            'codigo' => 'DEP-FIN',
            'nome' => 'Financeiro',
            'status' => true,
        ]);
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
        $usuario = Usuario::create([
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
        Usuario::create([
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

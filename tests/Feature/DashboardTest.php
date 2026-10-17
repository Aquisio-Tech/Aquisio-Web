<?php

namespace Tests\Feature;

use App\Models\Departamento;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use DatabaseTransactions;

    public function test_dashboard_sem_autenticacao_retorna_401(): void
    {
        $response = $this->getJson(route('dashboard.resumo'));
        $response->assertStatus(401);
    }

    public function test_dashboard_autenticado_retorna_resumo_e_metricas(): void
    {
        $dep = Departamento::first() ?? Departamento::create([
            'codigo' => 'DEP-TI',
            'nome' => 'TI',
            'status' => true,
        ]);

        $usuario = Usuario::forceCreate([
            'matricula' => 'MAT-'.uniqid(),
            'departamento_id' => $dep->id,
            'empresa_id' => $this->empresa->id,
            'nome' => 'Usuário Dashboard',
            'email' => 'dash.'.uniqid().'@aquisio.com',
            'senha' => 'Segredo@123',
            'status' => true,
        ]);

        Sanctum::actingAs($usuario);

        $response = $this->getJson(route('dashboard.resumo'));

        $response->assertStatus(200)
            ->assertJsonStructure([
                'kpis' => [
                    'economiaMes',
                    'slaCompras',
                    'cotacoesAbertas',
                    'gastoTotal',
                ],
                'pipeline',
                'categorias',
                'acoesImediatas',
            ]);
    }
}

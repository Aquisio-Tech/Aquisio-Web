<?php

namespace Tests\Feature;

use App\Models\Departamento;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class HistoricoAuditoriaTest extends TestCase
{
    use DatabaseTransactions;

    private Departamento $departamento;

    private Usuario $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->departamento = Departamento::create([
            'codigo' => 'DEP-AUDIT-'.uniqid(),
            'empresa_id' => $this->empresa->id,
            'nome' => 'Departamento Auditoria Original',
            'status' => true,
        ]);

        $this->admin = Usuario::firstOrCreate(
            ['email' => 'admin.audit@aquisio.com', 'empresa_id' => $this->empresa->id],
            [
                'matricula' => 'ADM-AUDIT',
                'empresa_id' => $this->empresa->id,
                'departamento_id' => $this->departamento->id,
                'nome' => 'Admin Auditoria',
                'senha' => 'Segredo@123',
                'contato' => '(11) 98888-8888',
            ]
        );
        $this->admin->perfil = 'administrador';
        $this->admin->status = true;
        $this->admin->save();

        Sanctum::actingAs($this->admin);
    }

    public function test_historico_retorna_evento_de_criacao_inicial_como_fallback(): void
    {
        $response = $this->getJson("/api/historico/departamentos/{$this->departamento->id}");

        $response->assertOk()
            ->assertJsonPath('data.0.type', 'creation')
            ->assertJsonPath('data.0.description', 'Cadastro inicial do item');
    }

    public function test_auditoria_registra_edicao_com_valor_anterior_e_novo_corretos(): void
    {
        $payload = [
            'codigo' => $this->departamento->codigo,
            'nome' => 'Departamento Auditoria Modificado',
            'status' => true,
        ];

        $updateResponse = $this->putJson("/api/departamentos/{$this->departamento->id}", $payload);
        $updateResponse->assertOk();

        $historyResponse = $this->getJson("/api/historico/departamentos/{$this->departamento->id}");
        $historyResponse->assertOk();

        $data = $historyResponse->json('data');
        $this->assertNotEmpty($data);

        $edicao = collect($data)->firstWhere('type', 'edit');
        $this->assertNotNull($edicao, 'Evento de edição não encontrado no histórico.');
        $this->assertEquals('Alteração no campo Nome', $edicao['description']);

        $change = $edicao['changes'][0];
        $this->assertEquals('Nome', $change['field']);
        $this->assertEquals('Departamento Auditoria Original', $change['oldValue']);
        $this->assertEquals('Departamento Auditoria Modificado', $change['newValue']);
    }

    public function test_auditoria_registra_inativacao_e_reativacao_sem_erro_de_constraint(): void
    {
        // 1. Inativação
        $inativarResponse = $this->putJson("/api/departamentos/{$this->departamento->id}", [
            'codigo' => $this->departamento->codigo,
            'nome' => $this->departamento->nome,
            'status' => false,
        ]);
        $inativarResponse->assertOk();

        // 2. Reativação
        $reativarResponse = $this->putJson("/api/departamentos/{$this->departamento->id}", [
            'codigo' => $this->departamento->codigo,
            'nome' => $this->departamento->nome,
            'status' => true,
        ]);
        $reativarResponse->assertOk();

        // 3. Verifica Histórico
        $historyResponse = $this->getJson("/api/historico/departamentos/{$this->departamento->id}");
        $historyResponse->assertOk();

        $data = $historyResponse->json('data');
        $eventosStatus = collect($data)->where('type', 'status_change')->values();

        $this->assertCount(2, $eventosStatus);
        $this->assertEquals('Ativação de Cadastro', $eventosStatus[0]['actionLabel']);
        $this->assertEquals('Inativação de Cadastro', $eventosStatus[1]['actionLabel']);
    }
}

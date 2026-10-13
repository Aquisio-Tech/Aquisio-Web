<?php

namespace Tests\Feature;

use App\Models\Categoria;
use App\Models\CondicaoPagamento;
use App\Models\UnidadeMedida;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CatalogoGlobalTenantTest extends TestCase
{
    use DatabaseTransactions;

    public function test_catalogos_exibem_global_e_apenas_o_registro_privado_da_empresa(): void
    {
        $outraEmpresa = \App\Models\Empresa::factory()->create();
        Categoria::create(['nome' => 'Global', 'empresa_id' => null, 'status' => true]);
        Categoria::forceCreate(['nome' => 'Privada A', 'empresa_id' => $this->empresa->id, 'status' => true]);
        Categoria::forceCreate(['nome' => 'Privada B', 'empresa_id' => $outraEmpresa->id, 'status' => true]);

        $this->authenticate();

        $this->getJson('/api/categorias?per_page=all')->assertOk()
            ->assertJsonFragment(['nome' => 'Global'])
            ->assertJsonFragment(['nome' => 'Privada A'])
            ->assertJsonMissing(['nome' => 'Privada B']);
    }

    public function test_criacao_ignora_empresa_do_payload_e_vincula_a_empresa_atual(): void
    {
        $outraEmpresa = \App\Models\Empresa::factory()->create();
        $this->authenticate();

        $response = $this->postJson('/api/unidades-medida', [
            'empresa_id' => $outraEmpresa->id,
            'sigla' => 'CX-T',
            'descricao' => 'Caixa tenant',
            'tipo' => 'quantidade',
        ])->assertCreated();

        $this->assertSame($this->empresa->id, $response->json('data.empresa_id'));
        $this->assertDatabaseHas('unidade_medida', ['sigla' => 'CX-T', 'empresa_id' => $this->empresa->id]);
    }

    public function test_criacao_de_categoria_e_condicao_ignora_empresa_do_payload(): void
    {
        $outraEmpresa = \App\Models\Empresa::factory()->create();
        $this->authenticate();

        $categoria = $this->postJson('/api/categorias', [
            'empresa_id' => $outraEmpresa->id,
            'nome' => 'Categoria tenant',
        ])->assertCreated();

        $condicao = $this->postJson('/api/condicoes-pagamento', [
            'empresa_id' => $outraEmpresa->id,
            'codigo' => 'COND-T',
            'descricao' => 'Condição tenant',
        ])->assertCreated();

        $this->assertSame($this->empresa->id, $categoria->json('data.empresa_id'));
        $this->assertSame($this->empresa->id, $condicao->json('data.empresa_id'));
        $this->assertDatabaseHas('categoria', ['nome' => 'Categoria tenant', 'empresa_id' => $this->empresa->id]);
        $this->assertDatabaseHas('condicao_pagamento', ['codigo' => 'COND-T', 'empresa_id' => $this->empresa->id]);
    }

    public function test_global_e_registro_de_outra_empresa_sao_somente_leitura_e_isolados_por_id(): void
    {
        $outraEmpresa = \App\Models\Empresa::factory()->create();
        $global = CondicaoPagamento::create(['codigo' => 'GLOBAL-T', 'descricao' => 'Global', 'empresa_id' => null, 'status' => true]);
        $foreign = CondicaoPagamento::forceCreate(['codigo' => 'FOREIGN-T', 'descricao' => 'Foreign', 'empresa_id' => $outraEmpresa->id, 'status' => true]);
        $private = CondicaoPagamento::forceCreate(['codigo' => 'PRIVATE-T', 'descricao' => 'Private', 'empresa_id' => $this->empresa->id, 'status' => true]);
        $this->authenticate();

        $this->putJson('/api/condicoes-pagamento/'.$global->id, ['descricao' => 'Alterada'])->assertForbidden();
        $this->deleteJson('/api/condicoes-pagamento/'.$global->id)->assertForbidden();
        $this->getJson('/api/condicoes-pagamento/'.$foreign->id)->assertNotFound();
        $this->putJson('/api/condicoes-pagamento/'.$foreign->id, ['descricao' => 'Alterada'])->assertNotFound();
        $this->deleteJson('/api/condicoes-pagamento/'.$foreign->id)->assertNotFound();
        $this->putJson('/api/condicoes-pagamento/'.$private->id, ['descricao' => 'Alterada'])->assertOk();
        $this->deleteJson('/api/condicoes-pagamento/'.$private->id)->assertNoContent();
    }

    public function test_relacao aceita_catalogo_global(): void
    {
        $global = Categoria::create(['nome' => 'Categoria global relação', 'status' => true]);
        $this->authenticate();

        $this->postJson('/api/produtos', [
            'codigo' => 'PROD-GLOBAL-CAT',
            'nome' => 'Produto com categoria global',
            'categoria_id' => $global->id,
        ])->assertCreated();
    }

    public function test_relacao_rejeita_catalogo_privado_de_outra_empresa(): void
    {
        $outraEmpresa = \App\Models\Empresa::factory()->create();
        $foreign = Categoria::forceCreate([
            'nome' => 'Categoria privada estrangeira',
            'empresa_id' => $outraEmpresa->id,
            'status' => true,
        ]);
        $this->authenticate();

        $this->postJson('/api/produtos', [
            'codigo' => 'PROD-FOREIGN-CAT',
            'nome' => 'Produto com categoria estrangeira',
            'categoria_id' => $foreign->id,
        ])->assertUnprocessable();
    }

    private function authenticate(): void
    {
        $usuario = Usuario::factory()->administrador()->create(['empresa_id' => $this->empresa->id, 'departamento_id' => null]);
        Sanctum::actingAs($usuario);
    }
}

<?php

namespace Tests\Feature;

use App\Models\Categoria;
use App\Models\Fornecedor;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FornecedorCategoriaTest extends TestCase
{
    use DatabaseTransactions;

    private function autenticar(): void
    {
        $usuario = Usuario::factory()->administrador()->create(['empresa_id' => $this->empresa->id, 'nome' => 'Comprador AQUISIO']);
        $usuario->estabelecimentos()->sync([$this->estabelecimento->id => ['principal' => true, 'status' => true, 'perfil' => 'administrador']]);
        Sanctum::actingAs($usuario);
    }

    private function contexto(): array
    {
        return ['X-Empresa-Id' => (string) $this->empresa->id, 'X-Estabelecimento-Id' => (string) $this->estabelecimento->id];
    }

    public function test_fornecedor_da_aquisio_sincroniza_categorias_no_cadastro_e_atualizacao(): void
    {
        $categoriaA = Categoria::create(['empresa_id' => $this->empresa->id, 'nome' => 'AQUISIO Equipamentos', 'status' => true]);
        $categoriaB = Categoria::create(['empresa_id' => $this->empresa->id, 'nome' => 'AQUISIO Serviços', 'status' => true]);
        $this->autenticar();

        $response = $this->withHeaders($this->contexto())->postJson(route('fornecedores.store'), [
            'razao_social' => 'Fornecedor AQUISIO Principal', 'cnpj' => '23456789000180', 'categorias' => [$categoriaA->id],
        ]);
        $response->assertCreated();
        $fornecedor = Fornecedor::where('cnpj', '23456789000180')->firstOrFail();
        $this->assertDatabaseHas('fornecedor_categoria', ['fornecedor_id' => $fornecedor->id, 'categoria_id' => $categoriaA->id]);

        $this->withHeaders($this->contexto())->patchJson(route('fornecedores.update', $fornecedor), ['categorias' => [$categoriaB->id]])->assertOk();
        $this->assertDatabaseMissing('fornecedor_categoria', ['fornecedor_id' => $fornecedor->id, 'categoria_id' => $categoriaA->id]);
        $this->assertDatabaseHas('fornecedor_categoria', ['fornecedor_id' => $fornecedor->id, 'categoria_id' => $categoriaB->id]);
    }

    public function test_fornecedor_da_aquisio_vincula_filial_a_matriz(): void
    {
        $matriz = Fornecedor::create(['empresa_id' => $this->empresa->id, 'tipo_documento' => 'cnpj', 'razao_social' => 'AQUISIO Fornecedor Matriz', 'cnpj' => '34567890000161', 'status' => true]);
        $this->autenticar();

        $response = $this->withHeaders($this->contexto())->postJson(route('fornecedores.store'), [
            'razao_social' => 'AQUISIO Fornecedor Filial', 'cnpj' => '45678901000142', 'fornecedor_matriz_id' => $matriz->id,
        ]);

        $response->assertCreated()->assertJsonPath('data.matriz.id', $matriz->id);
        $this->assertDatabaseHas('fornecedor', ['cnpj' => '45678901000142', 'fornecedor_matriz_id' => $matriz->id]);
    }
}

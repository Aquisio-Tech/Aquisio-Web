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
            'razao_social' => 'Fornecedor AQUISIO Principal', 'cnpj' => '04252011000110', 'categorias' => [$categoriaA->id],
        ]);
        $response->assertCreated();
        $fornecedor = Fornecedor::where('cnpj', '04252011000110')->firstOrFail();
        $this->assertDatabaseHas('fornecedor_categoria', ['fornecedor_id' => $fornecedor->id, 'categoria_id' => $categoriaA->id]);

        $this->withHeaders($this->contexto())->patchJson(route('fornecedores.update', $fornecedor), ['categorias' => [$categoriaB->id]])->assertOk();
        $this->assertDatabaseMissing('fornecedor_categoria', ['fornecedor_id' => $fornecedor->id, 'categoria_id' => $categoriaA->id]);
        $this->assertDatabaseHas('fornecedor_categoria', ['fornecedor_id' => $fornecedor->id, 'categoria_id' => $categoriaB->id]);
    }

    public function test_fornecedores_index_carrega_relacionamentos_do_schema_atual(): void
    {
        $categoria = Categoria::create(['empresa_id' => $this->empresa->id, 'nome' => 'AQUISIO Index', 'status' => true]);
        $fornecedor = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'tipo_documento' => 'cnpj',
            'razao_social' => 'AQUISIO Fornecedor Index',
            'cnpj' => '04252011000110',
            'status' => true,
        ]);
        $fornecedor->categorias()->attach($categoria);
        $this->autenticar();

        $this->withHeaders($this->contexto())
            ->getJson(route('fornecedores.index'))
            ->assertOk()
            ->assertJsonPath('data.0.id', $fornecedor->id)
            ->assertJsonPath('data.0.categorias.0.id', $categoria->id)
            ->assertJsonPath('data.0.matriz', null);
    }

    public function test_fornecedores_lookup_retorna_cpf_e_cnpj_sem_exigir_codigo(): void
    {
        $cnpj = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'tipo_documento' => 'cnpj',
            'razao_social' => 'AQUISIO CNPJ Lookup',
            'cnpj' => '04252011000110',
            'status' => true,
        ]);
        $cpf = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'tipo_documento' => 'cpf',
            'razao_social' => 'AQUISIO CPF Lookup',
            'cpf' => '12345678901',
            'status' => true,
        ]);
        $this->autenticar();

        $this->assertMatchesRegularExpression('/^FOR\d{3,}$/', (string) $cpf->codigo);
        $this->assertStringNotContainsString('-', (string) $cpf->codigo);

        $this->withHeaders($this->contexto())
            ->getJson(route('fornecedores.index').'?per_page=all&search=12345678901')
            ->assertOk()
            ->assertJsonPath('data.0.id', $cpf->id)
            ->assertJsonPath('data.0.codigo', $cpf->codigo);

        $this->withHeaders($this->contexto())
            ->getJson(route('fornecedores.index').'?per_page=all&search=AQUISIO')
            ->assertOk()
            ->assertJsonFragment(['id' => $cnpj->id])
            ->assertJsonFragment(['id' => $cpf->id]);
    }

    public function test_fornecedor_da_aquisio_vincula_filial_a_matriz(): void
    {
        $matriz = Fornecedor::create(['empresa_id' => $this->empresa->id, 'tipo_documento' => 'cnpj', 'razao_social' => 'AQUISIO Fornecedor Matriz', 'cnpj' => '34567890000161', 'status' => true]);
        $this->autenticar();

        $response = $this->withHeaders($this->contexto())->postJson(route('fornecedores.store'), [
            'razao_social' => 'AQUISIO Fornecedor Filial', 'cnpj' => '11444777000161', 'fornecedor_matriz_id' => $matriz->id,
        ]);

        $response->assertCreated()->assertJsonPath('data.matriz.id', $matriz->id);
        $this->assertDatabaseHas('fornecedor', ['cnpj' => '11444777000161', 'fornecedor_matriz_id' => $matriz->id]);
    }
}

<?php

namespace Tests\Feature;

use App\Models\Categoria;
use App\Models\Departamento;
use App\Models\Fornecedor;
use App\Models\Produto;
use App\Models\SolicitacaoProduto;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CotacaoRootBuyerTest extends TestCase
{
    use DatabaseTransactions;

    public function test_root_without_establishment_pivot_creates_cotacao_with_default_dates(): void
    {
        $root = $this->createCanonicalRoot();
        $departamento = Departamento::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'DEP-ROOT-'.uniqid(),
            'nome' => 'Compras root',
            'status' => true,
        ]);
        $categoria = Categoria::create(['empresa_id' => $this->empresa->id, 'nome' => 'Categoria root', 'status' => true]);
        $produto = Produto::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'PROD-ROOT-'.uniqid(),
            'nome' => 'Produto root',
            'categoria_id' => $categoria->id,
            'status' => true,
        ]);
        $fornecedor = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'razao_social' => 'Fornecedor root',
            'cnpj' => '11222333000181',
            'status' => true,
        ]);
        $solicitacao = SolicitacaoProduto::forceCreate([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => random_int(100000, 999999),
            'departamento_solicitante_id' => $departamento->id,
            'usuario_solicitante_id' => $root->id,
            'justificativa' => 'Solicitação para cotação root',
            'status' => 'autorizado',
        ]);
        $itemId = DB::table('solicitacao_produto_item')->insertGetId([
            'solicitacao_produto_id' => $solicitacao->id,
            'produto_id' => $produto->id,
            'quantidade' => 2,
            'criado_em' => now(),
            'modificado_em' => now(),
        ]);
        Mail::fake();
        Sanctum::actingAs($root);

        $response = $this->withHeaders([
            'X-Empresa-Id' => (string) $this->empresa->id,
            'X-Estabelecimento-Id' => (string) $this->estabelecimento->id,
        ])->postJson(route('cotacoes.store'), [
            'solicitacao_produto_id' => $solicitacao->id,
            'comprador_responsavel_id' => $root->id,
            'fornecedores' => [$fornecedor->id],
            'itens' => [[
                'solicitacao_produto_item_id' => $itemId,
                'produto_id' => $produto->id,
                'quantidade_solicitada' => 2,
            ]],
        ]);

        $response->assertCreated();
        $response->assertJsonPath('data.comprador_responsavel_id', $root->id);
        $response->assertJsonPath('data.data_abertura', today()->startOfDay()->toISOString());
        $response->assertJsonPath('data.data_encerramento', today()->addDays(10)->startOfDay()->toISOString());
    }
}

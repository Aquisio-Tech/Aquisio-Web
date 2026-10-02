<?php

namespace Tests\Feature;

use App\Models\Categoria;
use App\Models\Cotacao;
use App\Models\CotacaoFornecedor;
use App\Models\CotacaoItem;
use App\Models\Departamento;
use App\Models\Fornecedor;
use App\Models\Produto;
use App\Models\SolicitacaoProduto;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PortalCotacaoTest extends TestCase
{
    use DatabaseTransactions;

    private function base(): array
    {
        $dep = Departamento::first() ?? Departamento::create([
            'codigo' => 'DEP-PORTAL',
            'nome' => 'Portal Teste',
            'status' => true,
        ]);

        $usuario = Usuario::forceCreate([
            'matricula' => 'MAT-'.uniqid(),
            'departamento_id' => $dep->id,
            'nome' => 'Comprador Portal',
            'email' => 'portal.'.uniqid().'@scopi.com',
            'senha' => Hash::make('SenhaForte@1234'),
            'status' => true,
        ]);
        $usuario->perfil = 'comprador';
        $usuario->save();

        $fornecedor = Fornecedor::forceCreate([
            'razao_social' => 'Fornecedor Portal '.uniqid(),
            'cnpj' => str_pad((string) random_int(10000000000000, 99999999999999), 14, '0'),
            'status' => true,
        ]);

        $produto = Produto::forceCreate([
            'codigo' => 'P-PORTAL-'.uniqid(),
            'nome' => 'Produto Portal',
            'categoria_id' => Categoria::firstOrCreate(['nome' => 'Portal Teste'], ['status' => true])->id,
            'status' => true,
        ]);

        $solicitacao = SolicitacaoProduto::forceCreate([
            'numero' => random_int(100000, 999999),
            'departamento_solicitante_id' => $dep->id,
            'usuario_solicitante_id' => $usuario->id,
            'justificativa' => 'Teste portal',
            'status' => 'aberto',
        ]);

        $cotacao = Cotacao::forceCreate([
            'numero' => random_int(100000, 999999),
            'solicitacao_produto_id' => $solicitacao->id,
            'comprador_responsavel_id' => $usuario->id,
            'status' => 'aberto',
        ]);

        $item = CotacaoItem::forceCreate([
            'cotacao_id' => $cotacao->id,
            'solicitacao_produto_item_id' => DB::table('solicitacao_produto_item')->insertGetId([
                'solicitacao_produto_id' => $solicitacao->id,
                'produto_id' => $produto->id,
                'quantidade' => 2,
                'criado_em' => now(),
                'modificado_em' => now(),
            ]),
            'produto_id' => $produto->id,
            'quantidade_solicitada' => 2,
        ]);

        $token = bin2hex(random_bytes(32));

        DB::table('cotacao_fornecedor')->insert([
            'cotacao_id' => $cotacao->id,
            'fornecedor_id' => $fornecedor->id,
            'token_acesso_hash' => hash('sha256', strtolower($token), true),
            'status_convite' => 'pendente',
            'data_envio' => now(),
            'numero_envios' => 0,
            'criado_em' => now(),
            'modificado_em' => now(),
        ]);

        return compact('cotacao', 'item', 'fornecedor', 'token');
    }

    public function test_portal_show_com_token_valido_retorna_cotacao_real(): void
    {
        ['token' => $token] = $this->base();

        $response = $this->getJson(route('portal.cotacao.show', ['token' => $token]));

        $response->assertStatus(200)
            ->assertJsonStructure(['data' => ['cotacao_numero', 'fornecedor', 'itens']]);
    }

    public function test_portal_show_com_token_invalido_retorna_404(): void
    {
        $response = $this->getJson(route('portal.cotacao.show', ['token' => str_repeat('b', 64)]));

        $response->assertStatus(404);
    }

    public function test_portal_proposta_persiste_e_versiona_historico(): void
    {
        ['token' => $token, 'item' => $item, 'fornecedor' => $fornecedor] = $this->base();

        $response = $this->postJson(route('portal.cotacao.proposta', ['token' => $token]), [
            'observacao' => 'Proposta teste',
            'itens' => [
                [
                    'cotacao_item_id' => $item->id,
                    'disponivel' => true,
                    'modelo_ofertado' => 'Modelo X',
                    'quantidade_disponivel' => 2,
                    'preco_unitario' => 1500.50,
                    'prazo_entrega' => 10,
                ],
            ],
        ]);

        $response->assertStatus(201)
            ->assertJson(['versao' => 1]);

        $convite = CotacaoFornecedor::where('fornecedor_id', $fornecedor->id)->first();

        $this->assertDatabaseHas('cotacao_proposta', [
            'cotacao_fornecedor_id' => $convite->id,
            'cotacao_item_id' => $item->id,
        ]);

        $this->assertDatabaseHas('cotacao_proposta_historico', [
            'cotacao_fornecedor_id' => $convite->id,
            'numero_envio' => 1,
        ]);

        $this->assertEquals('respondido', $convite->fresh()->status_convite);
    }

    public function test_portal_proposta_com_item_de_outra_cotacao_retorna_422(): void
    {
        ['token' => $token] = $this->base();

        $response = $this->postJson(route('portal.cotacao.proposta', ['token' => $token]), [
            'itens' => [
                ['cotacao_item_id' => 999999999, 'disponivel' => true],
            ],
        ]);

        // exists:cotacao_item,id falha antes da checagem de vínculo
        $response->assertStatus(422);
    }
}

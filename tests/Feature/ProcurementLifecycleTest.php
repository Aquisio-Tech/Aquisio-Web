<?php

namespace Tests\Feature;

use App\Models\Categoria;
use App\Models\CondicaoPagamento;
use App\Models\Departamento;
use App\Models\Fornecedor;
use App\Models\Produto;
use App\Models\UnidadeMedida;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProcurementLifecycleTest extends TestCase
{
    use DatabaseTransactions;

    private function criarUsuario(string $perfil, ?Departamento $dep = null): Usuario
    {
        $dep = $dep ?? Departamento::firstOrCreate(
            ['codigo' => 'COM', 'empresa_id' => $this->empresa->id],
            ['nome' => 'Compras', 'status' => true]
        );

        $usuario = Usuario::forceCreate([
            'matricula' => 'MAT-'.uniqid(),
            'departamento_id' => $dep->id,
            'empresa_id' => $this->empresa->id,
            'nome' => 'Usuário '.ucfirst($perfil).' Flow',
            'email' => 'user.'.uniqid().'@aquisio.com',
            'senha' => Hash::make('Senha@1234'),
            'contato' => '(11) 98888-7777',
            'perfil' => $perfil,
            'status' => true,
        ]);

        $usuario->estabelecimentos()->syncWithoutDetaching([
            $this->estabelecimento->id => [
                'departamento_id' => $dep->id,
                'perfil' => $perfil,
                'principal' => true,
                'status' => true,
            ],
        ]);

        return $usuario;
    }

    public function test_ciclo_completo_de_compras_da_solicitacao_ao_pedido_e_portal(): void
    {
        // -------------------------------------------------------------
        // ETAPA 1: Cadastros Base
        // -------------------------------------------------------------
        $departamento = Departamento::create([
            'codigo' => 'DEP-FIN-'.uniqid(),
            'empresa_id' => $this->empresa->id,
            'nome' => 'Financeiro Flow '.uniqid(),
            'status' => true,
        ]);

        $solicitante = $this->criarUsuario('usuario', $departamento);
        $comprador = $this->criarUsuario('comprador', $departamento);
        $gerente = $this->criarUsuario('gerente', $departamento);
        $gerenteCompras = $this->criarUsuario('gerente');
        $admin = $this->criarUsuario('administrador', $departamento);

        $categoria = Categoria::create([
            'codigo' => 'CAT-FLOW-'.uniqid(),
            'empresa_id' => $this->empresa->id,
            'nome' => 'Equipamentos TI Flow',
            'status' => true,
        ]);

        $unidade = UnidadeMedida::firstOrCreate(
            ['sigla' => 'UN'],
            ['descricao' => 'Unidade', 'tipo' => 'unidade', 'status' => true]
        );

        $produto = Produto::create([
            'codigo' => 'PROD-FLOW-'.uniqid(),
            'empresa_id' => $this->empresa->id,
            'nome' => 'Monitor 27 Polegadas 4K',
            'descricao' => 'Monitor 27 Polegadas IPS 4K',
            'categoria_id' => $categoria->id,
            'status' => true,
        ]);

        $fornecedorA = Fornecedor::create([
            'codigo' => 'FOR-A-'.uniqid(),
            'empresa_id' => $this->empresa->id,
            'razao_social' => 'Distribuidora Alfa Ltda',
            'nome_fantasia' => 'Alfa Distribuidora',
            'cnpj' => '11222333000181',
            'contato' => 'contato@alfa.com',
            'status' => true,
        ]);

        $fornecedorB = Fornecedor::create([
            'codigo' => 'FOR-B-'.uniqid(),
            'empresa_id' => $this->empresa->id,
            'razao_social' => 'Beta Tech Suprimentos Ltda',
            'nome_fantasia' => 'Beta Tech',
            'cnpj' => '44555666000192',
            'contato' => 'vendas@betatech.com',
            'status' => true,
        ]);

        $condicaoPagamento = CondicaoPagamento::create([
            'codigo' => 'CP-30D-'.uniqid(),
            'descricao' => 'Boleto bancário em 30 dias',
            'dias_medio' => 30,
            'status' => true,
        ]);

        // -------------------------------------------------------------
        // ETAPA 2: Solicitação de Compra
        // -------------------------------------------------------------
        Sanctum::actingAs($solicitante);

        $resSolicitacao = $this->postJson(route('solicitacoes.store'), [
            'justificativa' => 'Aquisição de monitores para nova equipe',
            'itens' => [
                [
                    'produto_id' => $produto->id,
                    'quantidade' => 5,
                    'observacao' => 'Preferência por painel IPS',
                ],
            ],
        ]);

        $resSolicitacao->assertStatus(201);
        $solicitacaoId = $resSolicitacao->json('data.id');
        $this->assertEquals('aberto', $resSolicitacao->json('data.status'));

        // -------------------------------------------------------------
        // ETAPA 3: Autorização da Solicitação de Compra
        // -------------------------------------------------------------
        Sanctum::actingAs($gerente);

        $resAuthSolicitacao = $this->putJson(route('solicitacoes.update', $solicitacaoId), [
            'status' => 'autorizado',
            'data_autorizacao' => now()->toDateString(),
            'gerente_responsavel_id' => $gerente->id,
        ]);

        $resAuthSolicitacao->assertStatus(200);
        $this->assertEquals('autorizado', $resAuthSolicitacao->json('data.status'));

        // Obter o item gerado na solicitação
        $solicitacaoItem = DB::table('solicitacao_produto_item')
            ->where('solicitacao_produto_id', $solicitacaoId)
            ->whereNull('deletado_em')
            ->first();
        $this->assertNotNull($solicitacaoItem);

        // -------------------------------------------------------------
        // ETAPA 4: Abertura de Cotação pelo Comprador
        // -------------------------------------------------------------
        Sanctum::actingAs($comprador);

        $this->postJson(route('cotacoes.store'), [
            'solicitacao_produto_id' => $solicitacaoId,
            'comprador_responsavel_id' => $comprador->id,
            'data_encerramento' => now()->subDay()->toDateString(),
            'fornecedores' => [$fornecedorA->id, $fornecedorB->id],
        ])->assertUnprocessable()->assertJsonValidationErrors(['data_encerramento']);

        $resCotacao = $this->postJson(route('cotacoes.store'), [
            'solicitacao_produto_id' => $solicitacaoId,
            'comprador_responsavel_id' => $comprador->id,
            'observacao' => 'Cotação de monitores com urgência',
            'fornecedores' => [$fornecedorA->id, $fornecedorB->id],
            'itens' => [
                [
                    'solicitacao_produto_item_id' => $solicitacaoItem->id,
                    'produto_id' => $produto->id,
                    'quantidade_solicitada' => 5,
                    'condicao_pagamento_sugerida_id' => $condicaoPagamento->id,
                    'prazo_entrega_sugerido' => 7,
                ],
            ],
        ]);

        $resCotacao->assertStatus(201);
        $cotacaoId = $resCotacao->json('data.id');
        $this->assertEquals('aberto', $resCotacao->json('data.status'));
        $this->assertSame(now()->toDateString(), substr($resCotacao->json('data.data_abertura'), 0, 10));
        $this->assertSame(now()->addDays(10)->toDateString(), substr($resCotacao->json('data.data_encerramento'), 0, 10));

        // Obter itens da cotação e tokens dos fornecedores
        $cotacaoItem = DB::table('cotacao_item')
            ->where('cotacao_id', $cotacaoId)
            ->whereNull('deletado_em')
            ->first();
        $this->assertNotNull($cotacaoItem);

        // -------------------------------------------------------------
        // ETAPA 5: Portal do Fornecedor - Propostas
        // -------------------------------------------------------------
        // Fornecedor A recebe convite e envia proposta
        $tokenRawA = bin2hex(random_bytes(32));
        DB::table('cotacao_fornecedor')
            ->where('cotacao_id', $cotacaoId)
            ->where('fornecedor_id', $fornecedorA->id)
            ->update([
                'token_acesso_hash' => hash('sha256', strtolower($tokenRawA), true),
            ]);

        // Acesso ao portal pelo Fornecedor A
        $resPortalA = $this->getJson(route('portal.cotacao.show', ['token' => $tokenRawA]));
        $resPortalA->assertStatus(200);

        // Envio de proposta pelo Fornecedor A: R$ 1.200,00 cada
        $resPropostaA = $this->postJson(route('portal.cotacao.proposta', ['token' => $tokenRawA]), [
            'observacao' => 'Entrega imediata em estoque',
            'itens' => [
                [
                    'cotacao_item_id' => $cotacaoItem->id,
                    'disponivel' => true,
                    'modelo_ofertado' => 'Modelo Alfa 27 IPS',
                    'quantidade_disponivel' => 5,
                    'preco_unitario' => 1200.00,
                    'prazo_entrega' => 5,
                    'condicao_pagamento_id' => $condicaoPagamento->id,
                ],
            ],
        ]);
        $resPropostaA->assertStatus(201);

        // Fornecedor B recebe convite e envia proposta mais competitiva: R$ 1.050,00 cada
        $tokenRawB = bin2hex(random_bytes(32));
        DB::table('cotacao_fornecedor')
            ->where('cotacao_id', $cotacaoId)
            ->where('fornecedor_id', $fornecedorB->id)
            ->update([
                'token_acesso_hash' => hash('sha256', strtolower($tokenRawB), true),
            ]);

        $resPropostaB = $this->postJson(route('portal.cotacao.proposta', ['token' => $tokenRawB]), [
            'observacao' => 'Melhor preço garantido com nota fiscal',
            'itens' => [
                [
                    'cotacao_item_id' => $cotacaoItem->id,
                    'disponivel' => true,
                    'modelo_ofertado' => 'Modelo Beta 27 UHD',
                    'quantidade_disponivel' => 5,
                    'preco_unitario' => 1050.00,
                    'prazo_entrega' => 3,
                    'condicao_pagamento_id' => $condicaoPagamento->id,
                ],
            ],
        ]);
        $resPropostaB->assertStatus(201);

        // -------------------------------------------------------------
        // ETAPA 6: Apuração da Cotação e Encerramento
        // -------------------------------------------------------------
        Sanctum::actingAs($comprador);

        // Comprador conclui a cotação após apuração
        $resEncerraCotacao = $this->putJson(route('cotacoes.update', $cotacaoId), [
            'status' => 'concluido',
            'data_encerramento' => now()->toDateString(),
        ]);
        $resEncerraCotacao->assertStatus(200);
        $this->assertEquals('concluido', $resEncerraCotacao->json('data.status'));

        // -------------------------------------------------------------
        // ETAPA 7: Emissão de Ordem de Compra para o Vencedor (Fornecedor B)
        // -------------------------------------------------------------
        $resOrdem = $this->postJson(route('ordens-compra.store'), [
            'cotacao_id' => $cotacaoId,
            'solicitacao_produto_id' => $solicitacaoId,
            'fornecedor_id' => $fornecedorB->id,
            'comprador_responsavel_id' => $comprador->id,
            'condicao_pagamento_id' => $condicaoPagamento->id,
            'prazo_entrega' => 3,
            'status' => 'aberto',
            'data_emissao' => now()->toDateString(),
            'observacao' => 'Ordem de compra gerada a partir da cotação vencedora',
            'itens' => [
                [
                    'produto_id' => $produto->id,
                    'quantidade' => 5,
                    'preco_unitario' => 1050.00,
                    'condicao_pagamento_confirmada_id' => $condicaoPagamento->id,
                    'prazo_entrega' => 3,
                    'status' => 'pendente',
                ],
            ],
        ]);

        $resOrdem->assertStatus(201);
        $ordemId = $resOrdem->json('data.id');
        // Validação do cálculo automático: 5 * 1050.00 = 5250.00
        $this->assertEquals(5250.00, (float) $resOrdem->json('data.valor_total'));
        $this->assertEquals('aberto', $resOrdem->json('data.status'));

        // -------------------------------------------------------------
        // ETAPA 8: Autorização da Ordem de Compra (Gerente de Compras)
        // -------------------------------------------------------------
        Sanctum::actingAs($gerenteCompras);

        $resAuthOrdem = $this->putJson(route('ordens-compra.update', $ordemId), [
            'status' => 'autorizado',
            'aprovador_id' => $gerenteCompras->id,
            'data_autorizacao' => now()->toDateString(),
        ]);

        $resAuthOrdem->assertStatus(200);
        $this->assertEquals('autorizado', $resAuthOrdem->json('data.status'));

        // -------------------------------------------------------------
        // ETAPA 9: Histórico e Auditoria dos Registros
        // -------------------------------------------------------------
        Sanctum::actingAs($admin);

        $resHistoricoCotacao = $this->getJson(route('historico.show', ['entidade' => 'cotacoes', 'id' => $cotacaoId]));
        $resHistoricoCotacao->assertStatus(200);
        $this->assertNotEmpty($resHistoricoCotacao->json('data'));

        $resHistoricoOrdem = $this->getJson(route('historico.show', ['entidade' => 'ordens-compra', 'id' => $ordemId]));
        $resHistoricoOrdem->assertStatus(200);
        $this->assertNotEmpty($resHistoricoOrdem->json('data'));

        // -------------------------------------------------------------
        // ETAPA 10: Entrada Fiscal (Nota Fiscal referenciando a Ordem de Compra)
        // -------------------------------------------------------------
        $resNota = $this->postJson(route('notas-entrada.store'), [
            'fornecedor_id' => $fornecedorB->id,
            'ordem_compra_id' => $ordemId,
            'numero' => 45678,
            'serie' => '1',
            'chave_acesso' => '35261044555666000192550010000456781000000123',
            'data_emissao' => now()->toDateString(),
            'valor_total' => 5250.00,
        ]);

        $resNota->assertStatus(201);
        $this->assertEquals($fornecedorB->id, $resNota->json('data.fornecedor_id'));
        $this->assertDatabaseHas('nota_fiscal_ordem_compra', [
            'nota_fiscal_id' => $resNota->json('data.id'),
            'ordem_compra_id' => $ordemId,
        ]);
    }
}

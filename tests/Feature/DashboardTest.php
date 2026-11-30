<?php

namespace Tests\Feature;

use App\Models\Categoria;
use App\Models\CondicaoPagamento;
use App\Models\Cotacao;
use App\Models\CotacaoFornecedor;
use App\Models\CotacaoItem;
use App\Models\CotacaoProposta;
use App\Models\Departamento;
use App\Models\Fornecedor;
use App\Models\HistoricoAlteracao;
use App\Models\NotaFiscal;
use App\Models\NotaFiscalOrdemCompra;
use App\Models\OrdemCompra;
use App\Models\Produto;
use App\Models\SolicitacaoProduto;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use DatabaseTransactions;

    private function criarUsuarioPerfil(string $perfil, ?Departamento $dep = null): Usuario
    {
        $dep = $dep ?? Departamento::firstOrCreate(
            ['empresa_id' => $this->empresa->id, 'codigo' => 'DEPTI'],
            ['nome' => 'Tecnologia da Informação', 'eh_compras' => false, 'status' => true]
        );

        return Usuario::forceCreate([
            'matricula' => 'US'.random_int(100, 999),
            'departamento_id' => $dep->id,
            'empresa_id' => $perfil === 'superadmin' ? null : $this->empresa->id,
            'nome' => 'Usuário '.ucfirst($perfil),
            'email' => $perfil.'.'.uniqid().'@aquisio.com',
            'senha' => 'Segredo@123',
            'perfil' => $perfil,
            'status' => true,
        ]);
    }

    public function test_dashboard_sem_autenticacao_retorna_401(): void
    {
        $response = $this->getJson(route('dashboard.resumo'));
        $response->assertStatus(401);
    }

    public function test_dashboard_usuario_exibe_5_cartoes_de_quantidade_abas_minhas_e_setor_e_motivo_cancelamento(): void
    {
        $dep = Departamento::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'DEP801',
            'nome' => 'Operações',
            'status' => true,
        ]);

        $usuario = $this->criarUsuarioPerfil('usuario', $dep);
        $colegaSetor = $this->criarUsuarioPerfil('usuario', $dep);

        $solCancelada = SolicitacaoProduto::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => 8001,
            'departamento_solicitante_id' => $dep->id,
            'usuario_solicitante_id' => $usuario->id,
            'justificativa' => 'Compra de insumos operacionais',
            'status' => 'cancelado',
        ]);

        HistoricoAlteracao::create([
            'entidade' => 'solicitacao_produto',
            'entidade_id' => $solCancelada->id,
            'usuario_responsavel_id' => $colegaSetor->id,
            'evento' => 'edicao',
            'campo_alterado' => 'status',
            'valor_anterior' => 'aberto',
            'valor_atual' => 'cancelado',
            'detalhes' => ['campo' => 'status', 'motivo' => 'Orçamento do centro de custo esgotado'],
        ]);

        SolicitacaoProduto::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => 8002,
            'departamento_solicitante_id' => $dep->id,
            'usuario_solicitante_id' => $colegaSetor->id,
            'justificativa' => 'Pedido de colega do mesmo setor',
            'status' => 'aberto',
        ]);

        Sanctum::actingAs($usuario);

        $response = $this->getJson(route('dashboard.resumo', ['escopo' => 'minhas']));
        $response->assertOk()
            ->assertJsonPath('perfil', 'usuario')
            ->assertJsonPath('acaoPrimaria.label', 'Nova solicitação')
            ->assertJsonPath('contagensEscopo.minhas', 1)
            ->assertJsonPath('contagensEscopo.setor', 2);

        $widgets = collect($response->json('widgets'));
        $this->assertCount(5, $widgets);
        // Cartão zerado fica neutro com "Em dia"
        $cardAbertas = $widgets->firstWhere('id', 'sol_abertas');
        $this->assertSame('0', $cardAbertas['valor']);
        $this->assertSame('Em dia', $cardAbertas['comparativo']);
        $this->assertSame('neutral', $cardAbertas['direcao']);

        // Cartão de canceladas mostra 1 e aponta para /solicitacoes?status=cancelado
        $cardCanceladas = $widgets->firstWhere('id', 'sol_canceladas');
        $this->assertSame('1', $cardCanceladas['valor']);
        $this->assertSame('/solicitacoes?status=cancelado', $cardCanceladas['rota']);

        $payloadJson = (string) json_encode($response->json(), JSON_UNESCAPED_UNICODE);
        $this->assertStringContainsString('Orçamento do centro de custo esgotado', $payloadJson);
        $this->assertStringNotContainsString('R$', $payloadJson);
    }

    public function test_gerente_de_departamento_e_gerente_de_compras_recebem_cartoes_de_quantidade_e_flag_eh_compras(): void
    {
        $depTi = Departamento::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'TI99',
            'nome' => 'Tecnologia',
            'eh_compras' => false,
            'status' => true,
        ]);
        $depCom = Departamento::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'DEP999',
            'nome' => 'Gestão de Aquisições Corporativas',
            'eh_compras' => true,
            'status' => true,
        ]);

        $gerenteDepto = $this->criarUsuarioPerfil('gerente', $depTi);
        $gerenteCompras = $this->criarUsuarioPerfil('gerente', $depCom);

        $fornecedor = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'FOR901',
            'tipo_documento' => 'cnpj',
            'cnpj' => '12345678000195',
            'razao_social' => 'Fornecedor Homologado Ltda',
            'status' => true,
        ]);

        $solBase = SolicitacaoProduto::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => 8010,
            'departamento_solicitante_id' => $depTi->id,
            'usuario_solicitante_id' => $gerenteDepto->id,
            'justificativa' => 'Solicitação base de teste',
            'status' => 'aberto',
        ]);
        $condBase = CondicaoPagamento::first() ?? CondicaoPagamento::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'CP901',
            'descricao' => '30 Dias',
            'dias_medio' => 30,
            'status' => true,
        ]);

        OrdemCompra::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => 8011,
            'solicitacao_produto_id' => $solBase->id,
            'condicao_pagamento_id' => $condBase->id,
            'fornecedor_id' => $fornecedor->id,
            'comprador_responsavel_id' => $gerenteCompras->id,
            'valor_total' => 1500.00,
            'status' => 'aberto',
            'data_emissao' => now(),
        ]);

        Sanctum::actingAs($gerenteDepto);
        $resDepto = $this->getJson(route('dashboard.resumo'))
            ->assertOk()
            ->assertJsonPath('perfil', 'gerente_departamento')
            ->assertJsonPath('acaoPrimaria.label', 'Fila de autorizações');
        $this->assertCount(5, $resDepto->json('widgets'));

        Sanctum::actingAs($gerenteCompras);
        $resCompras = $this->getJson(route('dashboard.resumo'))
            ->assertOk()
            ->assertJsonPath('perfil', 'gerente_compras');
        $this->assertCount(6, $resCompras->json('widgets'));

        // O destaque do cartão é a quantidade ("1"), enquanto o valor em R$ fica na linha secundária (detalhe)
        $cardOcAut = collect($resCompras->json('widgets'))->firstWhere('id', 'oc_aguardando_aut');
        $this->assertSame('1', $cardOcAut['valor']);
        $this->assertStringContainsString('R$ 1.500,00', (string) ($cardOcAut['detalhe'] ?? ''));
    }

    public function test_comprador_exibe_7_cartoes_de_quantidade_e_gerente_compras_exibe_economia_real_com_quantidade_fracionaria(): void
    {
        $depCom = Departamento::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'COM',
            'nome' => 'Compras',
            'eh_compras' => true,
            'status' => true,
        ]);

        $comprador = $this->criarUsuarioPerfil('comprador', $depCom);
        $gerenteCompras = $this->criarUsuarioPerfil('gerente', $depCom);

        $categoria = Categoria::first() ?? Categoria::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'CAT950',
            'nome' => 'Insumos Laboratoriais',
            'status' => true,
        ]);

        $produto = Produto::create([
            'empresa_id' => $this->empresa->id,
            'categoria_id' => $categoria->id,
            'codigo' => 'PRD950',
            'nome' => 'Reagente Químico Fracionado (kg)',
            'status' => true,
        ]);

        $fornA = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'FOR951',
            'tipo_documento' => 'cnpj',
            'cnpj' => '12345678000195',
            'razao_social' => 'Fornecedor Vencedor A Ltda',
            'status' => true,
        ]);
        $fornB = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'FOR952',
            'tipo_documento' => 'cnpj',
            'cnpj' => '98765432000198',
            'razao_social' => 'Fornecedor Concorrente B Ltda',
            'status' => true,
        ]);

        $cotacao = Cotacao::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => 8021,
            'comprador_responsavel_id' => $comprador->id,
            'data_abertura' => now()->subDays(2),
            'data_encerramento' => now(),
            'status' => 'concluido',
        ]);

        $item = CotacaoItem::create([
            'cotacao_id' => $cotacao->id,
            'produto_id' => $produto->id,
            'unidade' => 'KG',
            'quantidade_solicitada' => 0.5,
        ]);

        $convA = CotacaoFornecedor::create([
            'cotacao_id' => $cotacao->id,
            'fornecedor_id' => $fornA->id,
            'token_acesso_hash' => hash('sha256', 'token-a-'.uniqid(), true),
            'status_convite' => 'respondido',
        ]);
        $convB = CotacaoFornecedor::create([
            'cotacao_id' => $cotacao->id,
            'fornecedor_id' => $fornB->id,
            'token_acesso_hash' => hash('sha256', 'token-b-'.uniqid(), true),
            'status_convite' => 'respondido',
        ]);

        // Proposta A (vencedora): 0.5 * 200.00 + 10.00 imp + 20.00 frete + 5.00 taxas = R$ 135,00
        CotacaoProposta::create([
            'cotacao_fornecedor_id' => $convA->id,
            'cotacao_item_id' => $item->id,
            'disponivel' => true,
            'quantidade_disponivel' => 0.5,
            'preco_unitario' => 200.00,
            'valor_impostos' => 10.00,
            'valor_frete' => 20.00,
            'taxas_adicionais' => 5.00,
            'vencedora' => true,
        ]);

        // Proposta B: 0.5 * 300.00 + 15.00 imp + 30.00 frete + 10.00 taxas = R$ 205,00
        // Média ofertada = R$ 170,00 -> Economia real = R$ 35,00
        CotacaoProposta::create([
            'cotacao_fornecedor_id' => $convB->id,
            'cotacao_item_id' => $item->id,
            'disponivel' => true,
            'quantidade_disponivel' => 0.5,
            'preco_unitario' => 300.00,
            'valor_impostos' => 15.00,
            'valor_frete' => 30.00,
            'taxas_adicionais' => 10.00,
            'vencedora' => false,
        ]);

        $solEcon = SolicitacaoProduto::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => 8020,
            'departamento_solicitante_id' => $depCom->id,
            'usuario_solicitante_id' => $comprador->id,
            'justificativa' => 'Solicitação para teste de economia real',
            'status' => 'concluido',
        ]);
        $condEcon = CondicaoPagamento::first() ?? CondicaoPagamento::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'CP902',
            'descricao' => '30 Dias',
            'dias_medio' => 30,
            'status' => true,
        ]);

        $oc = OrdemCompra::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => 8022,
            'cotacao_id' => $cotacao->id,
            'solicitacao_produto_id' => $solEcon->id,
            'condicao_pagamento_id' => $condEcon->id,
            'fornecedor_id' => $fornA->id,
            'comprador_responsavel_id' => $comprador->id,
            'valor_total' => 135.00,
            'status' => 'aberto',
            'data_emissao' => now(),
        ]);

        Sanctum::actingAs($comprador);
        $resComprador = $this->getJson(route('dashboard.resumo'))
            ->assertOk()
            ->assertJsonPath('perfil', 'comprador')
            ->assertJsonPath('acaoPrimaria.rota', '/solicitacoes?status=autorizado');
        $this->assertCount(7, $resComprador->json('widgets'));

        Sanctum::actingAs($gerenteCompras);
        $resGerenteCompras = $this->getJson(route('dashboard.resumo'))
            ->assertOk()
            ->assertJsonPath('perfil', 'gerente_compras');
        $linhaOc = collect($resGerenteCompras->json('acoesImediatas'))->firstWhere('documentoId', $oc->id);
        $this->assertNotNull($linhaOc);
        $this->assertStringContainsString('Econ. R$ 35,00', (string) ($linhaOc['operacao'] ?? ''));
    }

    public function test_dashboard_contabilidade_exibe_5_cartoes_de_quantidade_e_detecta_divergencias(): void
    {
        $contabil = $this->criarUsuarioPerfil('contabilidade');

        $fornecedor = Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'FOR960',
            'tipo_documento' => 'cnpj',
            'cnpj' => '12345678000195',
            'razao_social' => 'Fornecedor Fiscal Ltda',
            'status' => true,
        ]);

        $solFiscal = SolicitacaoProduto::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => 8030,
            'departamento_solicitante_id' => $contabil->departamento_id,
            'usuario_solicitante_id' => $contabil->id,
            'justificativa' => 'Solicitação para teste fiscal',
            'status' => 'concluido',
        ]);
        $condFiscal = CondicaoPagamento::first() ?? CondicaoPagamento::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'CP903',
            'descricao' => '30 Dias',
            'dias_medio' => 30,
            'status' => true,
        ]);

        $oc = OrdemCompra::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'numero' => 8031,
            'solicitacao_produto_id' => $solFiscal->id,
            'condicao_pagamento_id' => $condFiscal->id,
            'fornecedor_id' => $fornecedor->id,
            'comprador_responsavel_id' => $contabil->id,
            'valor_total' => 1000.00,
            'status' => 'enviado',
            'data_emissao' => now(),
        ]);

        $nfDivergente = NotaFiscal::create([
            'empresa_id' => $this->empresa->id,
            'estabelecimento_id' => $this->estabelecimento->id,
            'chave_acesso' => str_repeat('1', 44),
            'serie' => '1',
            'numero' => 9876,
            'fornecedor_id' => $fornecedor->id,
            'usuario_responsavel_id' => $contabil->id,
            'data_emissao' => now(),
            'valor_total' => 1250.00,
            'status' => 'nao_lancada',
        ]);

        NotaFiscalOrdemCompra::create([
            'nota_fiscal_id' => $nfDivergente->id,
            'ordem_compra_id' => $oc->id,
        ]);

        Sanctum::actingAs($contabil);
        $res = $this->getJson(route('dashboard.resumo'))
            ->assertOk()
            ->assertJsonPath('perfil', 'contabilidade')
            ->assertJsonPath('acaoPrimaria.label', 'Importar NF-e (XML)');

        $this->assertCount(5, $res->json('widgets'));
        $widgetDiv = collect($res->json('widgets'))->firstWhere('id', 'nf_com_divergencia');
        $this->assertGreaterThanOrEqual(1, (int) ($widgetDiv['valor'] ?? 0));
    }

    public function test_dashboard_cadastrador_administrador_e_superadmin_exibem_cartoes_de_quantidade(): void
    {
        $cadastrador = $this->criarUsuarioPerfil('cadastrador');
        Fornecedor::create([
            'empresa_id' => $this->empresa->id,
            'codigo' => 'FOR970',
            'tipo_documento' => 'cnpj',
            'cnpj' => '12345678000195',
            'razao_social' => 'Fornecedor Sem Categoria Teste Ltda',
            'status' => true,
        ]);

        Sanctum::actingAs($cadastrador);
        $resCad = $this->getJson(route('dashboard.resumo'))
            ->assertOk()
            ->assertJsonPath('perfil', 'cadastrador')
            ->assertJsonPath('acaoPrimaria.label', 'Novo produto');
        $this->assertCount(6, $resCad->json('widgets'));
        $widgetSemCat = collect($resCad->json('widgets'))->firstWhere('id', 'cad_forn_sem_cat');
        $this->assertGreaterThanOrEqual(1, (int) ($widgetSemCat['valor'] ?? 0));

        $admin = $this->criarUsuarioPerfil('administrador');
        Sanctum::actingAs($admin);
        $resAdmin = $this->getJson(route('dashboard.resumo'))
            ->assertOk()
            ->assertJsonPath('perfil', 'administrador');
        $this->assertCount(6, $resAdmin->json('widgets'));

        $superadmin = $this->criarUsuarioPerfil('superadmin');
        Sanctum::actingAs($superadmin);
        $resSuper = $this->getJson(route('dashboard.resumo'))
            ->assertOk()
            ->assertJsonPath('perfil', 'superadmin')
            ->assertJsonPath('acaoPrimaria.label', 'Clientes SaaS')
            ->assertJsonPath('podeCriarSolicitacao', false);
        $this->assertCount(5, $resSuper->json('widgets'));
    }

    public function test_periodo_invalido_cai_no_mes_atual(): void
    {
        $usuario = $this->criarUsuarioPerfil('usuario');
        Sanctum::actingAs($usuario);

        $this->getJson(route('dashboard.resumo', ['periodo' => 'xyz']))
            ->assertOk()
            ->assertJsonPath('periodo', 'mes');
    }
}

<?php

namespace Database\Seeders;

use App\Enums\PerfilUsuario;
use App\Models\Categoria;
use App\Models\Cfop;
use App\Models\CondicaoPagamento;
use App\Models\Cotacao;
use App\Models\CotacaoFornecedor;
use App\Models\CotacaoItem;
use App\Models\CotacaoItemOrigem;
use App\Models\CotacaoProposta;
use App\Models\Cst;
use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Fornecedor;
use App\Models\HistoricoAlteracao;
use App\Models\ModalidadeFrete;
use App\Models\NotaFiscal;
use App\Models\NotaFiscalItem;
use App\Models\Notificacao;
use App\Models\OrdemCompra;
use App\Models\OrdemCompraItem;
use App\Models\Produto;
use App\Models\ProdutoFiscal;
use App\Models\ProdutoUnidade;
use App\Models\SolicitacaoProduto;
use App\Models\SolicitacaoProdutoItem;
use App\Models\UnidadeMedida;
use App\Models\Usuario;
use App\Support\CodigoPadrao;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DemonstracaoAquisioSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Empresa e Estabelecimento Matriz
        $empresa = Empresa::where('cnpj', '00000000000191')->first() ?? Empresa::firstOrFail();
        $matriz = Estabelecimento::where('empresa_id', $empresa->id)->where('matriz', true)->firstOrFail();
        $filial = Estabelecimento::where('empresa_id', $empresa->id)->where('matriz', false)->first() ?? $matriz;

        // 2. Departamentos
        $depTI = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'TI')->firstOrFail();
        $depCompras = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'COM')->firstOrFail();
        $depFinanceiro = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'FIN')->firstOrFail();
        $depOperacoes = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'OPE')->firstOrFail();

        // 3. Usuários da Operação
        $rootPassword = env('AQUISIO_ROOT_PASSWORD', 'Admin_Aquisio123');
        $defaultPassword = Hash::make($rootPassword);

        $root = Usuario::whereIn('email', ['root@scopi.com', 'root@aquisio.com'])->firstOrFail();

        $comprador = Usuario::firstOrNew(['email' => 'carlos.compras@aquisio.com']);
        $comprador->fill([
            'matricula' => 'US001',
            'departamento_id' => $depCompras->id,
            'empresa_id' => $empresa->id,
            'nome' => 'Carlos Silva',
            'email' => 'carlos.compras@aquisio.com',
            'contato' => '(11) 98765-4321',
            'perfil' => PerfilUsuario::Comprador->value,
            'status' => true,
        ]);
        if (! $comprador->exists) {
            $comprador->senha = $defaultPassword;
        }
        $comprador->save();
        $comprador->estabelecimentos()->syncWithoutDetaching([
            $matriz->id => ['departamento_id' => $depCompras->id, 'perfil' => PerfilUsuario::Comprador->value, 'principal' => true, 'status' => true],
        ]);

        $gerenteCompras = Usuario::firstOrNew(['email' => 'mariana.gerente@aquisio.com']);
        $gerenteCompras->fill([
            'matricula' => 'US002',
            'departamento_id' => $depCompras->id,
            'empresa_id' => $empresa->id,
            'nome' => 'Mariana Souza',
            'email' => 'mariana.gerente@aquisio.com',
            'contato' => '(11) 98765-4322',
            'perfil' => PerfilUsuario::Gerente->value,
            'status' => true,
        ]);
        if (! $gerenteCompras->exists) {
            $gerenteCompras->senha = $defaultPassword;
        }
        $gerenteCompras->save();
        $gerenteCompras->estabelecimentos()->syncWithoutDetaching([
            $matriz->id => ['departamento_id' => $depCompras->id, 'perfil' => PerfilUsuario::Gerente->value, 'principal' => true, 'status' => true],
        ]);

        $gerenteTI = Usuario::firstOrNew(['email' => 'roberto.ti@aquisio.com']);
        $gerenteTI->fill([
            'matricula' => 'US003',
            'departamento_id' => $depTI->id,
            'empresa_id' => $empresa->id,
            'nome' => 'Roberto Mendes',
            'email' => 'roberto.ti@aquisio.com',
            'contato' => '(11) 98765-4323',
            'perfil' => PerfilUsuario::Gerente->value,
            'status' => true,
        ]);
        if (! $gerenteTI->exists) {
            $gerenteTI->senha = $defaultPassword;
        }
        $gerenteTI->save();
        $gerenteTI->estabelecimentos()->syncWithoutDetaching([
            $matriz->id => ['departamento_id' => $depTI->id, 'perfil' => PerfilUsuario::Gerente->value, 'principal' => true, 'status' => true],
        ]);

        $contabilidade = Usuario::firstOrNew(['email' => 'juliana.fiscal@aquisio.com']);
        $contabilidade->fill([
            'matricula' => 'US004',
            'departamento_id' => $depFinanceiro->id,
            'empresa_id' => $empresa->id,
            'nome' => 'Juliana Costa',
            'email' => 'juliana.fiscal@aquisio.com',
            'contato' => '(11) 98765-4324',
            'perfil' => PerfilUsuario::Contabilidade->value,
            'status' => true,
        ]);
        if (! $contabilidade->exists) {
            $contabilidade->senha = $defaultPassword;
        }
        $contabilidade->save();
        $contabilidade->estabelecimentos()->syncWithoutDetaching([
            $matriz->id => ['departamento_id' => $depFinanceiro->id, 'perfil' => PerfilUsuario::Contabilidade->value, 'principal' => true, 'status' => true],
        ]);

        $usuarioTeste = Usuario::firstOrNew(['email' => 'testes.aquisio@gmail.com']);
        $usuarioTeste->fill([
            'matricula' => 'US006',
            'departamento_id' => $depCompras->id,
            'empresa_id' => $empresa->id,
            'nome' => 'Usuário Testes Aquisio',
            'email' => 'testes.aquisio@gmail.com',
            'contato' => '(11) 98765-4326',
            'perfil' => PerfilUsuario::Administrador->value,
            'status' => true,
        ]);
        if (! $usuarioTeste->exists) {
            $usuarioTeste->senha = $defaultPassword;
        }
        $usuarioTeste->save();
        $usuarioTeste->estabelecimentos()->syncWithoutDetaching([
            $matriz->id => ['departamento_id' => $depCompras->id, 'perfil' => PerfilUsuario::Administrador->value, 'principal' => true, 'status' => true],
        ]);

        // 4. Categorias, Unidades e Produtos
        $catInformatica = Categoria::where('nome', 'Informática e Tecnologia')->first() ?? Categoria::first();
        $catEscritorio = Categoria::where('nome', 'Material de Escritório')->first() ?? Categoria::first();
        $unidadeUN = UnidadeMedida::where('sigla', 'UN')->first() ?? UnidadeMedida::first();
        $unidadeCX = UnidadeMedida::where('sigla', 'CX')->first() ?? UnidadeMedida::first();
        $cfop = Cfop::first();
        $cst = Cst::first();
        $condicao30d = CondicaoPagamento::where('codigo', '30D')->first() ?? CondicaoPagamento::first();
        $freteCIF = ModalidadeFrete::first();

        // Produtos Reais
        $prodNotebook = Produto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'codigo' => 'PRD001'],
            [
                'nome' => 'Notebook Corporativo Core i7 16GB 512GB SSD',
                'descricao' => 'Notebook empresarial de alta performance para operação técnica e desenvolvimento',
                'categoria_id' => $catInformatica->id,
                'ncm' => '84713019',
                'status' => true,
            ]
        );
        ProdutoUnidade::updateOrCreate(
            ['produto_id' => $prodNotebook->id, 'unidade_medida_id' => $unidadeUN->id],
            ['fator_conversao' => 1.000000, 'principal' => true]
        );
        if ($cfop && $cst) {
            ProdutoFiscal::updateOrCreate(
                ['produto_id' => $prodNotebook->id],
                ['cfop_codigo' => $cfop->codigo, 'cst_codigo' => $cst->codigo]
            );
        }

        $prodMonitor = Produto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'codigo' => 'PRD002'],
            [
                'nome' => 'Monitor LED 27" Full HD IPS 75Hz HDMI',
                'descricao' => 'Monitor profissional widescreen com ajuste ergonômico',
                'categoria_id' => $catInformatica->id,
                'ncm' => '85285220',
                'status' => true,
            ]
        );
        ProdutoUnidade::updateOrCreate(
            ['produto_id' => $prodMonitor->id, 'unidade_medida_id' => $unidadeUN->id],
            ['fator_conversao' => 1.000000, 'principal' => true]
        );
        if ($cfop && $cst) {
            ProdutoFiscal::updateOrCreate(
                ['produto_id' => $prodMonitor->id],
                ['cfop_codigo' => $cfop->codigo, 'cst_codigo' => $cst->codigo]
            );
        }

        $prodPerifericos = Produto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'codigo' => 'PRD003'],
            [
                'nome' => 'Teclado e Mouse Sem Fio ABNT2',
                'descricao' => 'Kit wireless ergonômico com receptor USB',
                'categoria_id' => $catInformatica->id,
                'ncm' => '84716053',
                'status' => true,
            ]
        );
        ProdutoUnidade::updateOrCreate(
            ['produto_id' => $prodPerifericos->id, 'unidade_medida_id' => $unidadeUN->id],
            ['fator_conversao' => 1.000000, 'principal' => true]
        );

        $prodPapel = Produto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'codigo' => 'PRD004'],
            [
                'nome' => 'Papel Sulfite A4 75g Caixa com 10 Resmas (5000 Folhas)',
                'descricao' => 'Caixa de papel sulfite alcalino branco formato A4',
                'categoria_id' => $catEscritorio->id,
                'ncm' => '48025610',
                'status' => true,
            ]
        );
        ProdutoUnidade::updateOrCreate(
            ['produto_id' => $prodPapel->id, 'unidade_medida_id' => $unidadeCX->id],
            ['fator_conversao' => 1.000000, 'principal' => true]
        );

        // 5. Fornecedores
        // Fornecedor de Teste com o e-mail solicitado pelo usuário: testes.aquisio@gmail.com
        $fornTeste = Fornecedor::updateOrCreate(
            ['empresa_id' => $empresa->id, 'cnpj' => '11222333000181'],
            [
                'razao_social' => 'AQUISIO FORNECEDOR TESTES LTDA',
                'nome_fantasia' => 'Aquisio Fornecedor Teste',
                'tipo_documento' => 'cnpj',
                'inscricao_estadual' => '110223344550',
                'email' => 'testes.aquisio@gmail.com',
                'telefone' => '(11) 98888-7777',
                'nome_responsavel' => 'Consultor Testes AQUISIO',
                'status' => true,
            ]
        );
        $fornTeste->categorias()->sync([$catInformatica->id]);
        CodigoPadrao::sincronizarTransportadora($fornTeste);
        $fornTeste->endereco()->updateOrCreate(
            ['enderecavel_type' => Fornecedor::class, 'enderecavel_id' => $fornTeste->id],
            [
                'cep' => '01310100',
                'logradouro' => 'Avenida Paulista',
                'numero' => '1000',
                'complemento' => 'Andar 15',
                'bairro' => 'Bela Vista',
                'cidade' => 'São Paulo',
                'estado' => 'SP',
            ]
        );

        // Fornecedor Concorrente 1: Tech Sul
        $fornTech = Fornecedor::updateOrCreate(
            ['empresa_id' => $empresa->id, 'cnpj' => '12345678000195'],
            [
                'razao_social' => 'TECH SUL DISTRIBUIDORA DE INFORMATICA LTDA',
                'nome_fantasia' => 'Tech Sul Distribuidora',
                'tipo_documento' => 'cnpj',
                'inscricao_estadual' => '123456789110',
                'email' => 'vendas@techsul.com.br',
                'telefone' => '(11) 3456-7890',
                'nome_responsavel' => 'Marcos Vinicius',
                'status' => true,
            ]
        );
        $fornTech->categorias()->sync([$catInformatica->id]);
        CodigoPadrao::sincronizarTransportadora($fornTech);

        // Fornecedor Concorrente 2: Alpha Papelaria
        $fornAlpha = Fornecedor::updateOrCreate(
            ['empresa_id' => $empresa->id, 'cnpj' => '98765432000198'],
            [
                'razao_social' => 'PAPELARIA E SUPRIMENTOS ALPHA S/A',
                'nome_fantasia' => 'Alpha Papelaria Corporativa',
                'tipo_documento' => 'cnpj',
                'inscricao_estadual' => '987654321000',
                'email' => 'corporativo@alphapapelaria.com.br',
                'telefone' => '(11) 2345-6789',
                'nome_responsavel' => 'Renata Barros',
                'status' => true,
            ]
        );
        $fornAlpha->categorias()->sync([$catEscritorio->id, $catInformatica->id]);
        CodigoPadrao::sincronizarTransportadora($fornAlpha);

        // ═════════════════════════════════════════════════════════════════════
        // CENÁRIO 1: DEMONSTRAÇÃO AO VIVO (COTAÇÃO ABERTA PADRONIZADA)
        // Solicitação Aprovada ➔ Cotação Aberta ➔ Convite para testes.aquisio@gmail.com
        // ═════════════════════════════════════════════════════════════════════
        $exercicio = (int) now()->year;

        $solic201 = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 6],
            [
                'departamento_solicitante_id' => $depTI->id,
                'usuario_solicitante_id' => $gerenteTI->id,
                'gerente_responsavel_id' => $gerenteCompras->id,
                'justificativa' => 'Aquisição urgente de notebooks corporativos e monitores para suporte técnico',
                'status' => 'autorizado',
                'data_autorizacao' => now()->subDays(3),
            ]
        );

        $solic201ItemNotebook = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solic201->id, 'produto_id' => $prodNotebook->id],
            ['quantidade' => 3, 'observacao' => 'Processador Intel Core i7 16GB RAM 512GB SSD NVMe']
        );

        $solic201ItemMonitor = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solic201->id, 'produto_id' => $prodMonitor->id],
            ['quantidade' => 5, 'observacao' => 'Painel IPS Full HD com ajuste de altura e HDMI']
        );

        // Cotação Aberta sequencial 3 (comunicando com a solicitação)
        $cotacao201 = Cotacao::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 3],
            [
                'solicitacao_produto_id' => $solic201->id,
                'comprador_responsavel_id' => $comprador->id,
                'data_abertura' => now()->subDays(2),
                'data_encerramento' => now()->addDays(7),
                'status' => 'aberto',
                'observacao' => 'Cotação de notebooks e monitores para ampliação da equipe técnica',
            ]
        );

        // Vínculo entre Cotação e Solicitação (Tabela pivô)
        DB::table('cotacao_solicitacao_produto')->updateOrInsert(
            ['cotacao_id' => $cotacao201->id, 'solicitacao_produto_id' => $solic201->id]
        );

        // Itens da Cotação com Origem rastreável
        $cot201Item1 = CotacaoItem::updateOrCreate(
            ['cotacao_id' => $cotacao201->id, 'produto_id' => $prodNotebook->id],
            ['solicitacao_produto_item_id' => $solic201ItemNotebook->id, 'quantidade_solicitada' => 3]
        );
        CotacaoItemOrigem::updateOrCreate(
            ['cotacao_item_id' => $cot201Item1->id, 'solicitacao_produto_item_id' => $solic201ItemNotebook->id],
            ['quantidade_aplicada' => 3]
        );

        $cot201Item2 = CotacaoItem::updateOrCreate(
            ['cotacao_id' => $cotacao201->id, 'produto_id' => $prodMonitor->id],
            ['solicitacao_produto_item_id' => $solic201ItemMonitor->id, 'quantidade_solicitada' => 5]
        );
        CotacaoItemOrigem::updateOrCreate(
            ['cotacao_item_id' => $cot201Item2->id, 'solicitacao_produto_item_id' => $solic201ItemMonitor->id],
            ['quantidade_aplicada' => 5]
        );

        // Token oficial de teste (64 hex characters)
        $tokenOficial = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
        $tokenOficialHash = hash('sha256', strtolower($tokenOficial), true);

        // Convite 1: AQUISIO TESTES (Aguardando proposta do fornecedor via portal ou e-mail)
        $conviteTeste = CotacaoFornecedor::updateOrCreate(
            ['cotacao_id' => $cotacao201->id, 'fornecedor_id' => $fornTeste->id],
            [
                'token_acesso_hash' => $tokenOficialHash,
                'token_expira_em' => now()->addDays(15),
                'status_convite' => 'pendente',
                'data_envio' => now()->subHours(4),
                'data_visualizacao' => null,
                'data_resposta' => null,
                'numero_envios' => 1,
            ]
        );

        // Convite 2: Tech Sul (Já respondeu com preços competitivos)
        $tokenTech = 'b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90a1';
        $conviteTech201 = CotacaoFornecedor::updateOrCreate(
            ['cotacao_id' => $cotacao201->id, 'fornecedor_id' => $fornTech->id],
            [
                'token_acesso_hash' => hash('sha256', strtolower($tokenTech), true),
                'token_expira_em' => now()->addDays(15),
                'status_convite' => 'respondido',
                'data_envio' => now()->subDays(2),
                'data_visualizacao' => now()->subDays(1),
                'data_resposta' => now()->subHours(6),
                'numero_envios' => 1,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteTech201->id, 'cotacao_item_id' => $cot201Item1->id],
            [
                'disponivel' => true,
                'quantidade_disponivel' => 3,
                'preco_unitario' => 7200.00,
                'valor_impostos' => 1296.00,
                'valor_frete' => 0.00,
                'prazo_entrega' => 10,
                'modelo_ofertado' => 'Dell Latitude 3540 Core i7 16GB 512GB',
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteTech201->id, 'cotacao_item_id' => $cot201Item2->id],
            [
                'disponivel' => true,
                'quantidade_disponivel' => 5,
                'preco_unitario' => 890.00,
                'valor_impostos' => 267.00,
                'valor_frete' => 80.00,
                'prazo_entrega' => 5,
                'modelo_ofertado' => 'LG 27MP400 Full HD IPS 75Hz',
            ]
        );

        // Convite 3: Alpha Papelaria (Já respondeu com outra proposta)
        $tokenAlpha = 'c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2';
        $conviteAlpha201 = CotacaoFornecedor::updateOrCreate(
            ['cotacao_id' => $cotacao201->id, 'fornecedor_id' => $fornAlpha->id],
            [
                'token_acesso_hash' => hash('sha256', strtolower($tokenAlpha), true),
                'token_expira_em' => now()->addDays(15),
                'status_convite' => 'respondido',
                'data_envio' => now()->subDays(2),
                'data_visualizacao' => now()->subDay(),
                'data_resposta' => now()->subHours(12),
                'numero_envios' => 1,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteAlpha201->id, 'cotacao_item_id' => $cot201Item1->id],
            [
                'disponivel' => true,
                'quantidade_disponivel' => 3,
                'preco_unitario' => 7450.00,
                'valor_impostos' => 1341.00,
                'valor_frete' => 50.00,
                'prazo_entrega' => 14,
                'modelo_ofertado' => 'Lenovo ThinkPad E14 Gen 5 i7 16GB',
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteAlpha201->id, 'cotacao_item_id' => $cot201Item2->id],
            [
                'disponivel' => true,
                'quantidade_disponivel' => 5,
                'preco_unitario' => 930.00,
                'valor_impostos' => 279.00,
                'valor_frete' => 40.00,
                'prazo_entrega' => 7,
                'modelo_ofertado' => 'Samsung 27" T350 IPS Full HD',
            ]
        );

        // ═════════════════════════════════════════════════════════════════════
        // CENÁRIO 2: CICLO 100% CONCLUÍDO E INTEGRADO (SOLICITAÇÃO ➔ COTAÇÃO ➔ OC ➔ NF-E)
        // ═════════════════════════════════════════════════════════════════════

        // 1. Solicitação Concluída
        $solicConcluida = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 1],
            [
                'departamento_solicitante_id' => $depTI->id,
                'usuario_solicitante_id' => $gerenteTI->id,
                'gerente_responsavel_id' => $gerenteCompras->id,
                'justificativa' => 'Aquisição de notebooks para equipe de desenvolvimento de software',
                'status' => 'concluido',
                'data_autorizacao' => now()->subDays(12),
            ]
        );
        $solicItemNotebook = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solicConcluida->id, 'produto_id' => $prodNotebook->id],
            ['quantidade' => 2, 'observacao' => 'Padrão corporativo com garantia de 3 anos']
        );

        // 2. Cotação Concluída
        $cotConcluida = Cotacao::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 1],
            [
                'solicitacao_produto_id' => $solicConcluida->id,
                'comprador_responsavel_id' => $comprador->id,
                'data_abertura' => now()->subDays(11),
                'data_encerramento' => now()->subDays(8),
                'status' => 'concluido',
                'observacao' => 'Cotação de notebooks finalizada com menor preço global da Tech Sul',
            ]
        );
        DB::table('cotacao_solicitacao_produto')->updateOrInsert(
            ['cotacao_id' => $cotConcluida->id, 'solicitacao_produto_id' => $solicConcluida->id]
        );
        $cotItem1 = CotacaoItem::updateOrCreate(
            ['cotacao_id' => $cotConcluida->id, 'produto_id' => $prodNotebook->id],
            ['solicitacao_produto_item_id' => $solicItemNotebook->id, 'quantidade_solicitada' => 2]
        );
        CotacaoItemOrigem::updateOrCreate(
            ['cotacao_item_id' => $cotItem1->id, 'solicitacao_produto_item_id' => $solicItemNotebook->id],
            ['quantidade_aplicada' => 2]
        );

        $conviteTechConcluida = CotacaoFornecedor::updateOrCreate(
            ['cotacao_id' => $cotConcluida->id, 'fornecedor_id' => $fornTech->id],
            [
                'token_acesso_hash' => hash('sha256', 'token_tech_concluida_hash_seed', true),
                'token_expira_em' => now()->subDays(5),
                'status_convite' => 'respondido',
                'data_envio' => now()->subDays(11),
                'data_resposta' => now()->subDays(9),
                'numero_envios' => 1,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteTechConcluida->id, 'cotacao_item_id' => $cotItem1->id],
            [
                'disponivel' => true,
                'quantidade_disponivel' => 2,
                'preco_unitario' => 4500.00,
                'valor_impostos' => 900.00,
                'valor_frete' => 0.00,
                'prazo_entrega' => 5,
                'modelo_ofertado' => 'Dell Latitude 3520 Core i7',
                'vencedora' => true,
            ]
        );

        // 3. Ordem de Compra Concluída
        $ocConcluida = OrdemCompra::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 1],
            [
                'cotacao_id' => $cotConcluida->id,
                'solicitacao_produto_id' => $solicConcluida->id,
                'fornecedor_id' => $fornTech->id,
                'comprador_responsavel_id' => $comprador->id,
                'aprovador_id' => $gerenteCompras->id,
                'condicao_pagamento_id' => $condicao30d->id,
                'modalidade_frete_id' => $freteCIF?->id,
                'prazo_entrega' => 5,
                'valor_produtos' => 9000.00,
                'valor_impostos' => 900.00,
                'valor_frete' => 0.00,
                'valor_total' => 9900.00,
                'status' => 'concluido',
                'data_emissao' => now()->subDays(8),
                'data_autorizacao' => now()->subDays(8),
                'data_envio' => now()->subDays(7),
                'aceite_fornecedor' => true,
                'data_aceite_fornecedor' => now()->subDays(7),
                'observacao' => 'Pedido de fornecimento de notebooks aprovado e faturado na NF-e 1245',
            ]
        );
        $ocItem1 = OrdemCompraItem::updateOrCreate(
            ['ordem_compra_id' => $ocConcluida->id, 'produto_id' => $prodNotebook->id],
            [
                'quantidade' => 2,
                'preco_unitario' => 4500.00,
                'status' => 'atendido',
            ]
        );

        // 4. Nota Fiscal de Entrada Lançada (Conferida com a OC)
        $chaveAcesso = '35261012345678000195550010000012451001234567';
        $dummyXml1 = '<nfeProc versao="4.00"><NFe><infNFe Id="NFe'.$chaveAcesso.'"><ide><nNF>1245</nNF><serie>1</serie></ide></infNFe></nfeProc>';
        $nfLancada = NotaFiscal::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 1245],
            [
                'chave_acesso' => $chaveAcesso,
                'serie' => '1',
                'fornecedor_id' => $fornTech->id,
                'usuario_responsavel_id' => $contabilidade->id,
                'data_emissao' => now()->subDays(5),
                'data_entrada' => now()->subDays(4),
                'valor_produtos' => 9000.00,
                'valor_desconto' => 0.00,
                'valor_impostos' => 900.00,
                'valor_frete' => 0.00,
                'valor_seguro' => 0.00,
                'taxas_adicionais' => 0.00,
                'valor_total' => 9900.00,
                'status' => 'lancada',
                'xml_conteudo' => $dummyXml1,
                'xml_hash_sha256' => hash('sha256', $dummyXml1, true),
                'xml_tamanho_bytes' => strlen($dummyXml1),
                'observacao' => "Recebimento físico e fiscal conferido 100% com a Ordem de Compra {$ocConcluida->codigo}",
            ]
        );
        NotaFiscalItem::updateOrCreate(
            ['nota_fiscal_id' => $nfLancada->id, 'numero_item_xml' => 1],
            [
                'produto_id' => $prodNotebook->id,
                'descricao' => 'Notebook Corporativo Core i7 16GB 512GB SSD',
                'quantidade' => 2,
                'unidade_id' => $unidadeUN?->id,
                'preco_unitario' => 4500.00,
                'subtotal' => 9000.00,
                'ncm' => '84713019',
                'cfop' => '5102',
                'cst' => '000',
                'ordem_compra_item_id' => $ocItem1->id,
            ]
        );
        DB::table('nota_fiscal_ordem_compra')->updateOrInsert(
            ['nota_fiscal_id' => $nfLancada->id, 'ordem_compra_id' => $ocConcluida->id]
        );

        // ═════════════════════════════════════════════════════════════════════
        // CENÁRIO 3: CICLO EM ANDAMENTO (OC AUTORIZADA + NF-E PENDENTE DE LANÇAMENTO)
        // ═════════════════════════════════════════════════════════════════════

        $ocAutorizada = OrdemCompra::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 2],
            [
                'cotacao_id' => $cotConcluida->id,
                'solicitacao_produto_id' => $solicConcluida->id,
                'fornecedor_id' => $fornTech->id,
                'comprador_responsavel_id' => $comprador->id,
                'aprovador_id' => $gerenteCompras->id,
                'condicao_pagamento_id' => $condicao30d->id,
                'modalidade_frete_id' => $freteCIF?->id,
                'prazo_entrega' => 3,
                'valor_produtos' => 3800.00,
                'valor_impostos' => 380.00,
                'valor_frete' => 50.00,
                'valor_total' => 4230.00,
                'status' => 'autorizado',
                'data_emissao' => now()->subDays(1),
                'data_autorizacao' => now()->subDays(1),
                'data_envio' => now()->subHours(10),
                'aceite_fornecedor' => true,
                'data_aceite_fornecedor' => now()->subHours(8),
                'observacao' => 'Aprovado pelo comitê. Aguardando entrega e lançamento da NF-e.',
            ]
        );

        foreach (['solicitacao' => 'solicitacao_produto', 'cotacao' => 'cotacao', 'ordem_compra' => 'ordem_compra'] as $tipo => $tabela) {
            $maxNumero = (int) DB::table($tabela)
                ->where('empresa_id', $empresa->id)
                ->where('estabelecimento_id', $matriz->id)
                ->where('exercicio', $exercicio)
                ->max('numero');
            DB::table('numeracao_documento')->updateOrInsert(
                [
                    'empresa_id' => $empresa->id,
                    'estabelecimento_id' => $matriz->id,
                    'tipo' => $tipo,
                    'exercicio' => $exercicio,
                ],
                ['proximo_numero' => $maxNumero + 1]
            );
        }
        $ocItem2 = OrdemCompraItem::updateOrCreate(
            ['ordem_compra_id' => $ocAutorizada->id, 'produto_id' => $prodMonitor->id],
            [
                'quantidade' => 4,
                'preco_unitario' => 950.00,
                'status' => 'pendente',
            ]
        );

        $chaveAcessoPendente = '35261098765432000198550010000028901009876543';
        $dummyXml2 = '<nfeProc versao="4.00"><NFe><infNFe Id="NFe'.$chaveAcessoPendente.'"><ide><nNF>2890</nNF><serie>1</serie></ide></infNFe></nfeProc>';
        $nfPendente = NotaFiscal::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 2890],
            [
                'chave_acesso' => $chaveAcessoPendente,
                'serie' => '1',
                'fornecedor_id' => $fornAlpha->id,
                'usuario_responsavel_id' => $contabilidade->id,
                'data_emissao' => now()->subDays(1),
                'data_entrada' => now(),
                'valor_produtos' => 1520.00,
                'valor_desconto' => 20.00,
                'valor_impostos' => 150.00,
                'valor_frete' => 30.00,
                'valor_seguro' => 0.00,
                'taxas_adicionais' => 0.00,
                'valor_total' => 1680.00,
                'status' => 'nao_lancada',
                'xml_conteudo' => $dummyXml2,
                'xml_hash_sha256' => hash('sha256', $dummyXml2, true),
                'xml_tamanho_bytes' => strlen($dummyXml2),
                'observacao' => 'Material de escritório entregue na portaria. Aguarda conferência e lançamento contábil.',
            ]
        );
        NotaFiscalItem::updateOrCreate(
            ['nota_fiscal_id' => $nfPendente->id, 'numero_item_xml' => 1],
            [
                'produto_id' => $prodPapel->id,
                'descricao' => 'Papel Sulfite A4 75g Caixa com 10 Resmas (5000 Folhas)',
                'quantidade' => 5,
                'unidade_id' => $unidadeCX?->id,
                'preco_unitario' => 280.00,
                'subtotal' => 1400.00,
                'ncm' => '48025610',
                'cfop' => '5102',
                'cst' => '000',
            ]
        );

        // ═════════════════════════════════════════════════════════════════════
        // 6. HISTÓRICOS REAIS DE ALTERAÇÃO (AUDIT TRAIL COMPLETO)
        // ═════════════════════════════════════════════════════════════════════

        // Limpa registros anteriores para não duplicar na reaplicação do seeder
        HistoricoAlteracao::whereIn('entidade', ['solicitacao_produto', 'cotacao', 'ordem_compra', 'nota_fiscal', 'fornecedor'])
            ->whereIn('entidade_id', [
                $solic201->id, $solicConcluida->id,
                $cotacao201->id, $cotConcluida->id,
                $ocConcluida->id, $ocAutorizada->id,
                $nfLancada->id, $nfPendente->id,
                $fornTeste->id,
            ])
            ->delete();

        $eventosHistorico = [
            // Histórico Solicitação
            [
                'entidade' => 'solicitacao_produto',
                'entidade_id' => $solic201->id,
                'usuario_responsavel_id' => $gerenteTI->id,
                'evento' => 'criacao',
                'campo_alterado' => 'numero',
                'valor_anterior' => null,
                'valor_atual' => $solic201->codigo,
                'detalhes' => ['motivo' => 'Abertura de solicitação para expansão de postos de trabalho'],
                'data_hora' => now()->subDays(3)->subHours(4),
            ],
            [
                'entidade' => 'solicitacao_produto',
                'entidade_id' => $solic201->id,
                'usuario_responsavel_id' => $gerenteCompras->id,
                'evento' => 'edicao',
                'campo_alterado' => 'status',
                'valor_anterior' => 'aberto',
                'valor_atual' => 'autorizado',
                'detalhes' => ['parecer' => 'Aprovado pelo comitê de compras para prosseguimento de cotação'],
                'data_hora' => now()->subDays(3)->subHours(1),
            ],

            // Histórico Cotação (Demonstração ao Vivo)
            [
                'entidade' => 'cotacao',
                'entidade_id' => $cotacao201->id,
                'usuario_responsavel_id' => $comprador->id,
                'evento' => 'criacao',
                'campo_alterado' => 'numero',
                'valor_anterior' => null,
                'valor_atual' => $cotacao201->codigo,
                'detalhes' => ['origem' => "Gerada a partir da Solicitação de Compra {$solic201->codigo}"],
                'data_hora' => now()->subDays(2)->subHours(5),
            ],
            [
                'entidade' => 'cotacao',
                'entidade_id' => $cotacao201->id,
                'usuario_responsavel_id' => $comprador->id,
                'evento' => 'edicao',
                'campo_alterado' => 'itens',
                'valor_anterior' => null,
                'valor_atual' => '2 itens vinculados',
                'detalhes' => ['itens' => '3x Notebook Core i7, 5x Monitor 27" IPS'],
                'data_hora' => now()->subDays(2)->subHours(4),
            ],
            [
                'entidade' => 'cotacao',
                'entidade_id' => $cotacao201->id,
                'usuario_responsavel_id' => $comprador->id,
                'evento' => 'edicao',
                'campo_alterado' => 'convites',
                'valor_anterior' => null,
                'valor_atual' => 'Convite enviado',
                'detalhes' => ['fornecedor' => 'TECH SUL DISTRIBUIDORA DE INFORMATICA LTDA', 'canal' => 'Portal / E-mail'],
                'data_hora' => now()->subDays(2)->subHours(2),
            ],
            [
                'entidade' => 'cotacao',
                'entidade_id' => $cotacao201->id,
                'usuario_responsavel_id' => $comprador->id,
                'evento' => 'edicao',
                'campo_alterado' => 'convites',
                'valor_anterior' => null,
                'valor_atual' => 'Convite enviado',
                'detalhes' => ['fornecedor' => 'PAPELARIA E SUPRIMENTOS ALPHA S/A', 'canal' => 'Portal / E-mail'],
                'data_hora' => now()->subDays(2)->subHours(2),
            ],
            [
                'entidade' => 'cotacao',
                'entidade_id' => $cotacao201->id,
                'usuario_responsavel_id' => $comprador->id,
                'evento' => 'edicao',
                'campo_alterado' => 'convites',
                'valor_anterior' => null,
                'valor_atual' => 'Convite enviado para testes.aquisio@gmail.com',
                'detalhes' => ['fornecedor' => 'AQUISIO FORNECEDOR TESTES LTDA', 'token' => 'Token criptográfico gerado'],
                'data_hora' => now()->subHours(4),
            ],
            [
                'entidade' => 'cotacao',
                'entidade_id' => $cotacao201->id,
                'usuario_responsavel_id' => $comprador->id,
                'evento' => 'edicao',
                'campo_alterado' => 'proposta_recebida',
                'valor_anterior' => 'Pendente',
                'valor_atual' => 'Proposta comercial recebida',
                'detalhes' => ['fornecedor' => 'TECH SUL DISTRIBUIDORA', 'valor_total' => 'R$ 26.050,00'],
                'data_hora' => now()->subHours(6),
            ],
            [
                'entidade' => 'cotacao',
                'entidade_id' => $cotacao201->id,
                'usuario_responsavel_id' => $comprador->id,
                'evento' => 'edicao',
                'campo_alterado' => 'proposta_recebida',
                'valor_anterior' => 'Pendente',
                'valor_atual' => 'Proposta comercial recebida',
                'detalhes' => ['fornecedor' => 'PAPELARIA E SUPRIMENTOS ALPHA', 'valor_total' => 'R$ 27.000,00'],
                'data_hora' => now()->subHours(12),
            ],

            // Histórico Cotação (Ciclo Concluído)
            [
                'entidade' => 'cotacao',
                'entidade_id' => $cotConcluida->id,
                'usuario_responsavel_id' => $comprador->id,
                'evento' => 'edicao',
                'campo_alterado' => 'vencedor_definido',
                'valor_anterior' => 'Em avaliação',
                'valor_atual' => 'TECH SUL DISTRIBUIDORA DE INFORMATICA LTDA',
                'detalhes' => ['criterio' => 'Menor preço global e menor prazo de entrega'],
                'data_hora' => now()->subDays(8)->subHours(3),
            ],
            [
                'entidade' => 'cotacao',
                'entidade_id' => $cotConcluida->id,
                'usuario_responsavel_id' => $comprador->id,
                'evento' => 'edicao',
                'campo_alterado' => 'status',
                'valor_anterior' => 'aberto',
                'valor_atual' => 'concluido',
                'detalhes' => ['ordem_gerada' => "Ordem de Compra {$ocConcluida->codigo} gerada"],
                'data_hora' => now()->subDays(8)->subHours(2),
            ],

            // Histórico Ordem de Compra
            [
                'entidade' => 'ordem_compra',
                'entidade_id' => $ocConcluida->id,
                'usuario_responsavel_id' => $comprador->id,
                'evento' => 'criacao',
                'campo_alterado' => 'numero',
                'valor_anterior' => null,
                'valor_atual' => $ocConcluida->codigo,
                'detalhes' => ['origem' => "Gerada automaticamente da Cotação {$cotConcluida->codigo} com base na proposta vencedora"],
                'data_hora' => now()->subDays(8)->subHours(2),
            ],
            [
                'entidade' => 'ordem_compra',
                'entidade_id' => $ocConcluida->id,
                'usuario_responsavel_id' => $gerenteCompras->id,
                'evento' => 'edicao',
                'campo_alterado' => 'status',
                'valor_anterior' => 'aberto',
                'valor_atual' => 'autorizado',
                'detalhes' => ['autorizacao' => 'Aprovado pelo gestor de compras'],
                'data_hora' => now()->subDays(8)->subHour(),
            ],
            [
                'entidade' => 'ordem_compra',
                'entidade_id' => $ocConcluida->id,
                'usuario_responsavel_id' => $comprador->id,
                'evento' => 'edicao',
                'campo_alterado' => 'aceite_fornecedor',
                'valor_anterior' => 'Pendente',
                'valor_atual' => 'Aceite confirmado pelo fornecedor',
                'detalhes' => ['previsao_entrega' => '5 dias úteis'],
                'data_hora' => now()->subDays(7),
            ],
            [
                'entidade' => 'ordem_compra',
                'entidade_id' => $ocConcluida->id,
                'usuario_responsavel_id' => $contabilidade->id,
                'evento' => 'edicao',
                'campo_alterado' => 'status',
                'valor_anterior' => 'autorizado',
                'valor_atual' => 'concluido',
                'detalhes' => ['faturamento' => 'Atendido e faturado na NF-e 001245'],
                'data_hora' => now()->subDays(4),
            ],

            // Histórico Nota Fiscal 1245
            [
                'entidade' => 'nota_fiscal',
                'entidade_id' => $nfLancada->id,
                'usuario_responsavel_id' => $contabilidade->id,
                'evento' => 'criacao',
                'campo_alterado' => 'numero',
                'valor_anterior' => null,
                'valor_atual' => '1245',
                'detalhes' => ['chave' => $chaveAcesso, 'fornecedor' => 'TECH SUL DISTRIBUIDORA'],
                'data_hora' => now()->subDays(4)->subHours(3),
            ],
            [
                'entidade' => 'nota_fiscal',
                'entidade_id' => $nfLancada->id,
                'usuario_responsavel_id' => $contabilidade->id,
                'evento' => 'edicao',
                'campo_alterado' => 'status',
                'valor_anterior' => 'nao_lancada',
                'valor_atual' => 'lancada',
                'detalhes' => ['conferencia' => "Itens e valores conferidos com a Ordem de Compra {$ocConcluida->codigo}. Estoque atualizado."],
                'data_hora' => now()->subDays(3),
            ],

            // Histórico Nota Fiscal 2890 (Pendente)
            [
                'entidade' => 'nota_fiscal',
                'entidade_id' => $nfPendente->id,
                'usuario_responsavel_id' => $contabilidade->id,
                'evento' => 'criacao',
                'campo_alterado' => 'numero',
                'valor_anterior' => null,
                'valor_atual' => '2890',
                'detalhes' => ['chave' => $chaveAcessoPendente, 'origem' => 'Importação de XML na portaria'],
                'data_hora' => now()->subDay(),
            ],
        ];

        foreach ($eventosHistorico as $evt) {
            HistoricoAlteracao::create($evt);
        }

        // ═════════════════════════════════════════════════════════════════════
        // 7. NOTIFICAÇÕES REAIS NO SISTEMA
        // ═════════════════════════════════════════════════════════════════════
        $notificacoes = [
            [
                'destinatario' => $root->id,
                'categoria' => 'cotacao',
                'assunto' => 'Convite enviado para testes.aquisio@gmail.com',
                'mensagem' => "O convite da Cotação {$cotacao201->codigo} foi enviado para AQUISIO FORNECEDOR TESTES LTDA com token ativo.",
                'lida' => false,
                'data' => now()->subHours(4),
            ],
            [
                'destinatario' => $root->id,
                'categoria' => 'cotacao',
                'assunto' => "Nova proposta recebida na Cotação {$cotacao201->codigo}",
                'mensagem' => "Tech Sul Distribuidora enviou proposta comercial de R$ 26.050,00 para a Cotação {$cotacao201->codigo}.",
                'lida' => false,
                'data' => now()->subHours(6),
            ],
            [
                'destinatario' => $root->id,
                'categoria' => 'nota',
                'assunto' => 'NF-e 2890 aguardando lançamento fiscal',
                'mensagem' => 'A NF-e 2890/1 de Alpha Papelaria (R$ 1.680,00) foi recebida na portaria e aguarda conferência.',
                'lida' => false,
                'data' => now()->subHours(8),
            ],
            [
                'destinatario' => $root->id,
                'categoria' => 'ordem',
                'assunto' => "Ordem de Compra {$ocAutorizada->codigo} autorizada",
                'mensagem' => "Ordem de compra {$ocAutorizada->codigo} autorizada pelo gerente e despachada para o fornecedor.",
                'lida' => true,
                'data' => now()->subDays(1),
            ],
        ];

        foreach ($notificacoes as $notif) {
            Notificacao::updateOrCreate(
                [
                    'usuario_destinatario_id' => $notif['destinatario'],
                    'assunto' => $notif['assunto'],
                ],
                [
                    'estabelecimento_id' => $matriz->id,
                    'mensagem' => $notif['mensagem'],
                    'categoria' => $notif['categoria'],
                    'lida' => $notif['lida'],
                    'data' => $notif['data'],
                ]
            );
        }
    }
}

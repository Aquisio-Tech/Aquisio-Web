<?php

namespace Database\Seeders;

use App\Enums\PerfilUsuario;
use App\Models\Categoria;
use App\Models\Cfop;
use App\Models\CondicaoPagamento;
use App\Models\Cotacao;
use App\Models\CotacaoFornecedor;
use App\Models\CotacaoItem;
use App\Models\CotacaoProposta;
use App\Models\Cst;
use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Fornecedor;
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
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $empresa = Empresa::where('cnpj', '00000000000191')->first() ?? Empresa::firstOrFail();
        $matriz = Estabelecimento::where('empresa_id', $empresa->id)->where('matriz', true)->firstOrFail();
        $filial = Estabelecimento::where('empresa_id', $empresa->id)->where('matriz', false)->first() ?? $matriz;

        $depTI = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'TI')->firstOrFail();
        $depCompras = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'COM')->firstOrFail();
        $depFinanceiro = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'FIN')->firstOrFail();
        $depOperacoes = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'OPE')->firstOrFail();

        $root = Usuario::whereIn('email', ['root@scopi.com', 'root@aquisio.com'])->firstOrFail();
        $rootPassword = env('AQUISIO_ROOT_PASSWORD', 'Admin_Aquisio123');
        $defaultPassword = Hash::make($rootPassword);

        // 1. Usuários de Demonstração
        $usuariosData = [
            [
                'matricula' => 'USR001',
                'nome' => 'Carlos Silva',
                'email' => 'carlos.compras@aquisio.com',
                'contato' => '(11) 98765-4321',
                'departamento_id' => $depCompras->id,
                'perfil' => PerfilUsuario::Comprador->value,
                'estabelecimento_id' => $matriz->id,
            ],
            [
                'matricula' => 'USR002',
                'nome' => 'Mariana Souza',
                'email' => 'mariana.gerente@aquisio.com',
                'contato' => '(11) 98765-4322',
                'departamento_id' => $depCompras->id,
                'perfil' => PerfilUsuario::Gerente->value,
                'estabelecimento_id' => $matriz->id,
            ],
            [
                'matricula' => 'USR003',
                'nome' => 'Roberto Mendes',
                'email' => 'roberto.ti@aquisio.com',
                'contato' => '(11) 98765-4323',
                'departamento_id' => $depTI->id,
                'perfil' => PerfilUsuario::Gerente->value,
                'estabelecimento_id' => $matriz->id,
            ],
            [
                'matricula' => 'USR004',
                'nome' => 'Juliana Costa',
                'email' => 'juliana.fiscal@aquisio.com',
                'contato' => '(11) 98765-4324',
                'departamento_id' => $depFinanceiro->id,
                'perfil' => PerfilUsuario::Contabilidade->value,
                'estabelecimento_id' => $matriz->id,
            ],
            [
                'matricula' => 'USR005',
                'nome' => 'Fernando Dias',
                'email' => 'fernando.operacoes@aquisio.com',
                'contato' => '(11) 98765-4325',
                'departamento_id' => $depOperacoes->id,
                'perfil' => PerfilUsuario::Usuario->value,
                'estabelecimento_id' => $filial->id,
            ],
        ];

        $users = [];
        foreach ($usuariosData as $uData) {
            $estId = $uData['estabelecimento_id'];
            unset($uData['estabelecimento_id']);

            $user = Usuario::firstOrNew(['email' => $uData['email']]);
            $user->fill([
                'matricula' => $uData['matricula'],
                'departamento_id' => $uData['departamento_id'],
                'empresa_id' => $empresa->id,
                'nome' => $uData['nome'],
                'email' => $uData['email'],
                'contato' => $uData['contato'],
                'perfil' => $uData['perfil'],
                'status' => true,
                'tentativas_falhas' => 0,
            ]);
            if (! $user->exists) {
                $user->senha = $defaultPassword;
            }
            $user->save();

            $user->estabelecimentos()->syncWithoutDetaching([
                $estId => [
                    'departamento_id' => $uData['departamento_id'],
                    'perfil' => $uData['perfil'],
                    'principal' => true,
                    'status' => true,
                ],
            ]);

            $users[$uData['matricula']] = $user;
        }

        $comprador = $users['USR001'];
        $gerenteCompras = $users['USR002'];
        $gerenteTI = $users['USR003'];
        $contabilidade = $users['USR004'];
        $solicitante = $users['USR005'];

        // 2. Fornecedores
        $catInformatica = Categoria::where('nome', 'Informática e Tecnologia')->first() ?? Categoria::first();
        $catEscritorio = Categoria::where('nome', 'Material de Escritório')->first() ?? Categoria::first();
        $catIndustrial = Categoria::where('nome', 'Equipamentos Industriais')->first() ?? Categoria::first();
        $catTransportadora = Categoria::where('nome', 'Transportadora')->firstOrFail();

        $fornecedoresData = [
            [
                'cnpj' => '12345678000195',
                'razao_social' => 'TECH SUL DISTRIBUIDORA DE INFORMATICA LTDA',
                'nome_fantasia' => 'Tech Sul Distribuidora',
                'email' => 'vendas@techsul.com.br',
                'telefone' => '(11) 3456-7890',
                'nome_responsavel' => 'Marcos Vinicius',
                'categorias' => [$catInformatica->id],
                'cidade' => 'São Paulo',
                'estado' => 'SP',
                'cep' => '01310100',
            ],
            [
                'cnpj' => '98765432000110',
                'razao_social' => 'PAPELARIA E SUPRIMENTOS ALPHA S/A',
                'nome_fantasia' => 'Alpha Papelaria Corporativa',
                'email' => 'corporativo@alphapapelaria.com.br',
                'telefone' => '(11) 2345-6789',
                'nome_responsavel' => 'Renata Barros',
                'categorias' => [$catEscritorio->id],
                'cidade' => 'Campinas',
                'estado' => 'SP',
                'cep' => '13010111',
            ],
            [
                'cnpj' => '55443322000188',
                'razao_social' => 'METALURGICA E PECAS BRASIL LTDA',
                'nome_fantasia' => 'MetalBrasil Peças',
                'email' => 'contato@metalbrasil.ind.br',
                'telefone' => '(19) 3876-5432',
                'nome_responsavel' => 'Paulo Henrique',
                'categorias' => [$catIndustrial->id],
                'cidade' => 'Piracicaba',
                'estado' => 'SP',
                'cep' => '13400000',
            ],
            [
                'cnpj' => '33221144000177',
                'razao_social' => 'EXPRESSO RAPIDO TRANSPORTES RODOVIARIOS LTDA',
                'nome_fantasia' => 'Expresso Rápido Cargas',
                'email' => 'operacoes@expressorapido.com.br',
                'telefone' => '(11) 4004-9988',
                'nome_responsavel' => 'Carlos Alberto',
                'categorias' => [$catTransportadora->id],
                'cidade' => 'Guarulhos',
                'estado' => 'SP',
                'cep' => '07110000',
            ],
        ];

        $fornecedores = [];
        foreach ($fornecedoresData as $fData) {
            $catIds = $fData['categorias'];
            $cidade = $fData['cidade'];
            $estado = $fData['estado'];
            $cep = $fData['cep'];
            unset($fData['categorias'], $fData['cidade'], $fData['estado'], $fData['cep']);

            $f = Fornecedor::firstOrNew(['empresa_id' => $empresa->id, 'cnpj' => $fData['cnpj']]);
            $f->fill(array_merge($fData, [
                'empresa_id' => $empresa->id,
                'tipo_documento' => 'cnpj',
                'inscricao_estadual' => '123456789110',
                'status' => true,
            ]));
            $f->save();

            $f->categorias()->sync($catIds);

            // Endereço Polimórfico
            $f->endereco()->updateOrCreate(
                ['enderecavel_type' => Fornecedor::class, 'enderecavel_id' => $f->id],
                [
                    'cep' => $cep,
                    'logradouro' => 'Avenida Principal',
                    'numero' => '1000',
                    'complemento' => 'Sala 101',
                    'bairro' => 'Centro',
                    'cidade' => $cidade,
                    'estado' => $estado,
                ]
            );

            $fornecedores[$f->cnpj] = $f;
        }

        $fornTech = $fornecedores['12345678000195'];
        $fornAlpha = $fornecedores['98765432000110'];
        $fornMetal = $fornecedores['55443322000188'];
        $transportadora = $fornecedores['33221144000177'];

        // 3. Produtos
        $unidadeUN = UnidadeMedida::where('sigla', 'UN')->first() ?? UnidadeMedida::first();
        $unidadeCX = UnidadeMedida::where('sigla', 'CX')->first() ?? UnidadeMedida::first();
        $cfop = Cfop::first();
        $cst = Cst::first();

        $produtosData = [
            [
                'codigo' => 'PROD-001',
                'nome' => 'Notebook Corporativo Core i7 16GB 512GB SSD',
                'descricao' => 'Notebook empresarial para desenvolvimento e operação técnica',
                'categoria_id' => $catInformatica->id,
                'ncm' => '84713019',
                'unidade_id' => $unidadeUN->id,
            ],
            [
                'codigo' => 'PROD-002',
                'nome' => 'Monitor LED 27 Polegadas Full HD HDMI DisplayPort',
                'descricao' => 'Monitor com ajuste ergonômico de altura e rotação',
                'categoria_id' => $catInformatica->id,
                'ncm' => '85285220',
                'unidade_id' => $unidadeUN->id,
            ],
            [
                'codigo' => 'PROD-003',
                'nome' => 'Teclado e Mouse Sem Fio USB',
                'descricao' => 'Kit periféricos padrão ABNT2 com pilhas inclusas',
                'categoria_id' => $catInformatica->id,
                'ncm' => '84716053',
                'unidade_id' => $unidadeCX->id,
            ],
            [
                'codigo' => 'PROD-004',
                'nome' => 'Papel Sulfite A4 75g 500 Folhas',
                'descricao' => 'Caixa com 10 resmas de papel branco formato A4',
                'categoria_id' => $catEscritorio->id,
                'ncm' => '48025610',
                'unidade_id' => $unidadeCX->id,
            ],
            [
                'codigo' => 'PROD-005',
                'nome' => 'Cadeira de Escritório Ergonômica NR17',
                'descricao' => 'Cadeira giratória com apoio de braços e regulagem pneumática',
                'categoria_id' => $catEscritorio->id,
                'ncm' => '94013000',
                'unidade_id' => $unidadeUN->id,
            ],
        ];

        $produtos = [];
        foreach ($produtosData as $pData) {
            $unidadeId = $pData['unidade_id'];
            unset($pData['unidade_id']);

            $p = Produto::firstOrNew(['empresa_id' => $empresa->id, 'codigo' => $pData['codigo']]);
            $p->fill(array_merge($pData, [
                'empresa_id' => $empresa->id,
                'status' => true,
            ]));
            $p->save();

            ProdutoUnidade::updateOrCreate(
                ['produto_id' => $p->id, 'unidade_medida_id' => $unidadeId],
                ['fator_conversao' => 1.000000, 'principal' => true]
            );

            if ($cfop && $cst) {
                ProdutoFiscal::updateOrCreate(
                    ['produto_id' => $p->id],
                    ['cfop_codigo' => $cfop->codigo, 'cst_codigo' => $cst->codigo]
                );
            }

            $produtos[$p->codigo] = $p;
        }

        $prodNotebook = $produtos['PROD-001'];
        $prodMonitor = $produtos['PROD-002'];
        $prodPerifericos = $produtos['PROD-003'];
        $prodPapel = $produtos['PROD-004'];
        $prodCadeira = $produtos['PROD-005'];

        // 4. Solicitações de Produto
        $solicConcluida = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 20260001],
            [
                'departamento_solicitante_id' => $depTI->id,
                'usuario_solicitante_id' => $solicitante->id,
                'gerente_responsavel_id' => $gerenteTI->id,
                'justificativa' => 'Aquisição de notebooks para expansão da equipe técnica',
                'status' => 'concluido',
                'data_autorizacao' => now()->subDays(10),
            ]
        );
        $solicItemNotebook = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solicConcluida->id, 'produto_id' => $prodNotebook->id],
            ['quantidade' => 2, 'observacao' => 'Prioridade alta para novos analistas']
        );

        $solicCotacao = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 20260002],
            [
                'departamento_solicitante_id' => $depCompras->id,
                'usuario_solicitante_id' => $comprador->id,
                'gerente_responsavel_id' => $gerenteCompras->id,
                'justificativa' => 'Monitores adicionais e periféricos para estações de trabalho',
                'status' => 'em_cotacao',
                'data_autorizacao' => now()->subDays(5),
            ]
        );
        $solicItemMonitor = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solicCotacao->id, 'produto_id' => $prodMonitor->id],
            ['quantidade' => 4, 'observacao' => 'Resolução Full HD mínima']
        );
        $solicItemPerif = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solicCotacao->id, 'produto_id' => $prodPerifericos->id],
            ['quantidade' => 4, 'observacao' => 'Kits sem fio']
        );

        $solicAberta = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 20260003],
            [
                'departamento_solicitante_id' => $depFinanceiro->id,
                'usuario_solicitante_id' => $contabilidade->id,
                'gerente_responsavel_id' => $gerenteCompras->id,
                'justificativa' => 'Reposição de caixas de papel sulfite e suprimentos gerais',
                'status' => 'aberto',
                'data_autorizacao' => null,
            ]
        );
        SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solicAberta->id, 'produto_id' => $prodPapel->id],
            ['quantidade' => 10, 'observacao' => 'Estoque trimestral']
        );

        $solicAberta2 = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 20260004],
            [
                'departamento_solicitante_id' => $depTI->id,
                'usuario_solicitante_id' => $solicitante->id,
                'gerente_responsavel_id' => $gerenteTI->id,
                'justificativa' => 'Aquisição de cadeiras ergonômicas para a nova sala de desenvolvimento',
                'status' => 'aberto',
                'data_autorizacao' => null,
            ]
        );
        SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solicAberta2->id, 'produto_id' => $prodCadeira->id],
            ['quantidade' => 3, 'observacao' => 'Norma NR17 com apoio de braço ajustável']
        );

        $solicAberta3 = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 20260005],
            [
                'departamento_solicitante_id' => $depCompras->id,
                'usuario_solicitante_id' => $comprador->id,
                'gerente_responsavel_id' => $gerenteCompras->id,
                'justificativa' => 'Reposição de kits teclado e mouse para estações de atendimento',
                'status' => 'aberto',
                'data_autorizacao' => null,
            ]
        );
        SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solicAberta3->id, 'produto_id' => $prodPerifericos->id],
            ['quantidade' => 6, 'observacao' => 'Kits wireless padrão ABNT2']
        );

        // 5. Cotações
        $cotConcluida = Cotacao::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 20260001],
            [
                'solicitacao_produto_id' => $solicConcluida->id,
                'comprador_responsavel_id' => $comprador->id,
                'data_abertura' => now()->subDays(9),
                'data_encerramento' => now()->subDays(7),
                'status' => 'concluido',
                'observacao' => 'Cotação de notebooks finalizada com menor preço global',
            ]
        );
        $cotItem1 = CotacaoItem::updateOrCreate(
            ['cotacao_id' => $cotConcluida->id, 'solicitacao_produto_item_id' => $solicItemNotebook->id],
            ['produto_id' => $prodNotebook->id, 'quantidade_solicitada' => 2]
        );

        $conviteTech = CotacaoFornecedor::updateOrCreate(
            ['cotacao_id' => $cotConcluida->id, 'fornecedor_id' => $fornTech->id],
            [
                'token_acesso_hash' => hash('sha256', Str::random(40), true),
                'token_expira_em' => now()->addDays(30),
                'status_convite' => 'respondido',
                'data_envio' => now()->subDays(9),
                'data_resposta' => now()->subDays(8),
                'numero_envios' => 1,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteTech->id, 'cotacao_item_id' => $cotItem1->id],
            [
                'disponivel' => true,
                'quantidade_disponivel' => 2,
                'preco_unitario' => 4500.00,
                'valor_impostos' => 900.00,
                'valor_frete' => 0.00,
                'prazo_entrega' => 5,
                'modelo_ofertado' => 'Dell Latitude 3520',
            ]
        );

        // Cotação Aberta com Resposta
        $cotAberta = Cotacao::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 20260002],
            [
                'solicitacao_produto_id' => $solicCotacao->id,
                'comprador_responsavel_id' => $comprador->id,
                'data_abertura' => now()->subDays(3),
                'data_encerramento' => now()->addDays(4),
                'status' => 'aberto',
                'observacao' => 'Cotação de monitores e kits de periféricos',
            ]
        );
        $cotItemMonitor = CotacaoItem::updateOrCreate(
            ['cotacao_id' => $cotAberta->id, 'solicitacao_produto_item_id' => $solicItemMonitor->id],
            ['produto_id' => $prodMonitor->id, 'quantidade_solicitada' => 4]
        );
        $cotItemPerif = CotacaoItem::updateOrCreate(
            ['cotacao_id' => $cotAberta->id, 'solicitacao_produto_item_id' => $solicItemPerif->id],
            ['produto_id' => $prodPerifericos->id, 'quantidade_solicitada' => 4]
        );

        $conviteMonitor = CotacaoFornecedor::updateOrCreate(
            ['cotacao_id' => $cotAberta->id, 'fornecedor_id' => $fornTech->id],
            [
                'token_acesso_hash' => hash('sha256', Str::random(40), true),
                'token_expira_em' => now()->addDays(15),
                'status_convite' => 'respondido',
                'data_envio' => now()->subDays(3),
                'data_resposta' => now()->subDays(1),
                'numero_envios' => 1,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteMonitor->id, 'cotacao_item_id' => $cotItemMonitor->id],
            [
                'disponivel' => true,
                'quantidade_disponivel' => 4,
                'preco_unitario' => 950.00,
                'valor_impostos' => 380.00,
                'valor_frete' => 50.00,
                'prazo_entrega' => 3,
                'modelo_ofertado' => 'LG 27MP400',
            ]
        );

        // 6. Condições de Pagamento e Frete
        $condicao = CondicaoPagamento::first() ?? CondicaoPagamento::create([
            'codigo' => '30DD',
            'descricao' => '30 dias direto',
            'prazo_medio_dias' => 30,
            'status' => true,
        ]);
        $frete = ModalidadeFrete::first();

        // 7. Ordens de Compra
        $ocConcluida = OrdemCompra::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 20260001],
            [
                'cotacao_id' => $cotConcluida->id,
                'solicitacao_produto_id' => $solicConcluida->id,
                'fornecedor_id' => $fornTech->id,
                'comprador_responsavel_id' => $comprador->id,
                'aprovador_id' => $gerenteCompras->id,
                'condicao_pagamento_id' => $condicao->id,
                'modalidade_frete_id' => $frete?->id,
                'prazo_entrega' => 5,
                'valor_produtos' => 9000.00,
                'valor_impostos' => 900.00,
                'valor_frete' => 0.00,
                'valor_total' => 9900.00,
                'status' => 'concluido',
                'data_emissao' => now()->subDays(7),
                'data_autorizacao' => now()->subDays(7),
                'data_envio' => now()->subDays(6),
                'aceite_fornecedor' => true,
                'data_aceite_fornecedor' => now()->subDays(6),
                'observacao' => 'Pedido de fornecimento de notebooks aprovado',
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

        $ocAutorizada = OrdemCompra::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 20260002],
            [
                'cotacao_id' => $cotAberta->id,
                'solicitacao_produto_id' => $solicCotacao->id,
                'fornecedor_id' => $fornTech->id,
                'comprador_responsavel_id' => $comprador->id,
                'aprovador_id' => $gerenteCompras->id,
                'condicao_pagamento_id' => $condicao->id,
                'modalidade_frete_id' => $frete?->id,
                'prazo_entrega' => 3,
                'valor_produtos' => 3800.00,
                'valor_impostos' => 380.00,
                'valor_frete' => 50.00,
                'valor_total' => 4230.00,
                'status' => 'autorizado',
                'data_emissao' => now()->subDays(1),
                'data_autorizacao' => now()->subDays(1),
                'data_envio' => null,
                'aceite_fornecedor' => false,
                'observacao' => 'Aprovado pelo comitê. Pronto para despacho.',
            ]
        );
        $ocItem2 = OrdemCompraItem::updateOrCreate(
            ['ordem_compra_id' => $ocAutorizada->id, 'produto_id' => $prodMonitor->id],
            [
                'quantidade' => 4,
                'preco_unitario' => 950.00,
                'status' => 'pendente',
            ]
        );

        // 8. Notas Fiscais de Entrada
        $chaveAcesso = '35261012345678000195550010000012451001234567';
        $dummyXml1 = '<nfeProc versao="4.00"><NFe><infNFe Id="NFe'.$chaveAcesso.'"><ide><nNF>1245</nNF></ide></infNFe></nfeProc>';
        $nfLancada = NotaFiscal::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 1245],
            [
                'chave_acesso' => $chaveAcesso,
                'serie' => '1',
                'fornecedor_id' => $fornTech->id,
                'usuario_responsavel_id' => $contabilidade->id,
                'data_emissao' => now()->subDays(4),
                'data_entrada' => now()->subDays(3),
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
                'observacao' => 'Recebimento físico e fiscal dos notebooks conferido com a OC #20260001',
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

        $chaveAcessoPendente = '35261098765432000110550010000028901009876543';
        $dummyXml2 = '<nfeProc versao="4.00"><NFe><infNFe Id="NFe'.$chaveAcessoPendente.'"><ide><nNF>2890</nNF></ide></infNFe></nfeProc>';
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
                'observacao' => 'Material de escritório entregue na portaria. Aguarda lançamento fiscal.',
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

        // 9. Notificações Reais para o Usuário Root e Equipe
        $notificacoesDemonstrativas = [
            [
                'destinatario' => $root->id,
                'categoria' => 'solicitacao',
                'assunto' => 'Solicitação #20260003 aguardando autorização',
                'mensagem' => 'Juliana Costa abriu a solicitação #20260003 (Reposição de caixas de papel sulfite) e ela aguarda sua análise.',
                'lida' => false,
                'data' => now()->subHours(2),
            ],
            [
                'destinatario' => $root->id,
                'categoria' => 'cotacao',
                'assunto' => 'Nova proposta na cotação #20260002',
                'mensagem' => 'Tech Sul Distribuidora respondeu ao convite e enviou proposta comercial para a cotação #20260002.',
                'lida' => false,
                'data' => now()->subHours(5),
            ],
            [
                'destinatario' => $root->id,
                'categoria' => 'ordem',
                'assunto' => 'Ordem de compra #20260002 autorizada',
                'mensagem' => 'A ordem de compra #20260002 (R$ 4.230,00) foi autorizada e pode ser despachada para Tech Sul Distribuidora.',
                'lida' => false,
                'data' => now()->subHours(8),
            ],
            [
                'destinatario' => $root->id,
                'categoria' => 'nota',
                'assunto' => 'NF-e 2890/1 aguardando lançamento',
                'mensagem' => 'A NF-e 2890/1 de Alpha Papelaria Corporativa (R$ 1.680,00) foi recebida e aguarda conferência contábil.',
                'lida' => false,
                'data' => now()->subHours(12),
            ],
            [
                'destinatario' => $root->id,
                'categoria' => 'alerta',
                'assunto' => 'Prazo de entrega da OC #20260002',
                'mensagem' => 'O fornecedor Tech Sul confirmou o despacho dos monitores com previsão de entrega em 3 dias úteis.',
                'lida' => true,
                'data' => now()->subDays(1),
            ],
            [
                'destinatario' => $root->id,
                'categoria' => 'sistema',
                'assunto' => 'Boas-vindas ao SCOPI AQUISIO',
                'mensagem' => 'Ambiente multi-empresa configurado com sucesso para a Matriz AQUISIO. Todos os módulos estão ativos.',
                'lida' => true,
                'data' => now()->subDays(2),
            ],
        ];

        foreach ($notificacoesDemonstrativas as $nData) {
            Notificacao::updateOrCreate(
                [
                    'usuario_destinatario_id' => $nData['destinatario'],
                    'assunto' => $nData['assunto'],
                ],
                [
                    'estabelecimento_id' => $matriz->id,
                    'mensagem' => $nData['mensagem'],
                    'categoria' => $nData['categoria'],
                    'lida' => $nData['lida'],
                    'data' => $nData['data'],
                ]
            );
        }
    }
}

<?php

namespace Database\Seeders;

use App\Enums\ClienteSaasStatus;
use App\Enums\PerfilUsuario;
use App\Enums\PlanoSaas;
use App\Models\Categoria;
use App\Models\Cfop;
use App\Models\ClienteSaas;
use App\Models\ClienteSaasContato;
use App\Models\ClienteSaasFaturamento;
use App\Models\CondicaoPagamento;
use App\Models\ConfiguracaoSistema;
use App\Models\Cotacao;
use App\Models\CotacaoFornecedor;
use App\Models\CotacaoItem;
use App\Models\CotacaoItemOrigem;
use App\Models\CotacaoProposta;
use App\Models\CotacaoPropostaHistorico;
use App\Models\Cst;
use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Endereco;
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
use App\Support\CodigoPadrao;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $empresa = Empresa::where('cnpj', '00000000000191')->first() ?? Empresa::firstOrFail();
        $matriz = Estabelecimento::where('empresa_id', $empresa->id)->where('matriz', true)->firstOrFail();
        $filial = Estabelecimento::where('empresa_id', $empresa->id)->where('matriz', false)->first() ?? $matriz;

        // 0. Limpeza de registros órfãos / lixo de testes E2E anteriores
        $this->limparRegistrosLegadosEOrfaos($empresa, $matriz, $filial);

        // 1. Governança Global SaaS (ClienteSaas, Contatos, Faturamento, Endereços e Configurações)
        $clienteSaas = $this->seedGovernancaSaas($empresa, $matriz, $filial);

        // 2. Departamentos
        $depTI = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'TI')->firstOrFail();
        $depAdm = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'ADM')->firstOrFail();
        $depCompras = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'COM')->firstOrFail();
        $depFinanceiro = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'FIN')->firstOrFail();
        $depContabil = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'CTB')->firstOrFail();
        $depOperacoes = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'OPE')->firstOrFail();
        $depRH = Departamento::where('empresa_id', $empresa->id)->where('codigo', 'RH')->firstOrFail();

        $root = Usuario::where('email', 'root@aquisio.com')->first()
            ?? Usuario::where('email', 'root@scopi.com')->firstOrFail();
        $rootPassword = env('AQUISIO_ROOT_PASSWORD', 'Admin_Aquisio123');
        $defaultPassword = Hash::make($rootPassword);

        $root->forceFill([
            'matricula' => 'ROOT001',
            'nome' => 'Root AQUISIO',
            'email' => 'root@aquisio.com',
            'contato' => '(11) 99999-9999',
            'status' => true,
            'tentativas_falhas' => 0,
            'ultima_tentativa' => null,
            'senha' => $defaultPassword,
        ])->save();

        // 3. Usuários Corporativos (US001 a US008 cobrindo todos os departamentos e perfis)
        $usuariosData = [
            [
                'matricula' => 'US001',
                'nome' => 'Carlos Silva',
                'email' => 'carlos.compras@aquisio.com',
                'contato' => '(11) 98765-4321',
                'departamento_id' => $depCompras->id,
                'perfil' => PerfilUsuario::Comprador->value,
                'estabelecimento_id' => $matriz->id,
            ],
            [
                'matricula' => 'US002',
                'nome' => 'Mariana Souza',
                'email' => 'mariana.gerente@aquisio.com',
                'contato' => '(11) 98765-4322',
                'departamento_id' => $depCompras->id,
                'perfil' => PerfilUsuario::Gerente->value,
                'estabelecimento_id' => $matriz->id,
            ],
            [
                'matricula' => 'US003',
                'nome' => 'Roberto Mendes',
                'email' => 'roberto.ti@aquisio.com',
                'contato' => '(11) 98765-4323',
                'departamento_id' => $depTI->id,
                'perfil' => PerfilUsuario::Gerente->value,
                'estabelecimento_id' => $matriz->id,
            ],
            [
                'matricula' => 'US004',
                'nome' => 'Juliana Costa',
                'email' => 'juliana.fiscal@aquisio.com',
                'contato' => '(11) 98765-4324',
                'departamento_id' => $depFinanceiro->id,
                'perfil' => PerfilUsuario::Contabilidade->value,
                'estabelecimento_id' => $matriz->id,
            ],
            [
                'matricula' => 'US005',
                'nome' => 'Fernando Dias',
                'email' => 'fernando.operacoes@aquisio.com',
                'contato' => '(11) 98765-4325',
                'departamento_id' => $depOperacoes->id,
                'perfil' => PerfilUsuario::Usuario->value,
                'estabelecimento_id' => $filial->id,
            ],
            [
                'matricula' => 'US006',
                'nome' => 'Ana Beatriz Lima',
                'email' => 'testes.aquisio@gmail.com',
                'contato' => '(11) 98765-4326',
                'departamento_id' => $depAdm->id,
                'perfil' => PerfilUsuario::Administrador->value,
                'estabelecimento_id' => $matriz->id,
            ],
            [
                'matricula' => 'US007',
                'nome' => 'Eduardo Martins',
                'email' => 'eduardo.contabil@aquisio.com',
                'contato' => '(11) 98765-4327',
                'departamento_id' => $depContabil->id,
                'perfil' => PerfilUsuario::Gerente->value,
                'estabelecimento_id' => $matriz->id,
            ],
            [
                'matricula' => 'US008',
                'nome' => 'Patrícia Almeida',
                'email' => 'patricia.rh@aquisio.com',
                'contato' => '(11) 98765-4328',
                'departamento_id' => $depRH->id,
                'perfil' => PerfilUsuario::Gerente->value,
                'estabelecimento_id' => $matriz->id,
            ],
        ];

        $users = [];
        // Libera matrículas temporariamente para evitar colisão de unique key ao reordenar US001..US008
        foreach ($usuariosData as $uData) {
            DB::table('usuario')
                ->where('empresa_id', $empresa->id)
                ->where('matricula', $uData['matricula'])
                ->where('email', '!=', $uData['email'])
                ->update(['matricula' => DB::raw("CONCAT('TMP', id)")]);
        }

        foreach ($usuariosData as $uData) {
            $estId = $uData['estabelecimento_id'];
            unset($uData['estabelecimento_id']);

            $user = Usuario::withTrashed()->firstOrNew(['email' => $uData['email']]);
            if ($user->trashed()) {
                $user->restore();
            }
            $user->fill([
                'matricula' => $uData['matricula'],
                'departamento_id' => $uData['departamento_id'],
                'empresa_id' => $empresa->id,
                'cliente_saas_id' => $clienteSaas->id,
                'nome' => $uData['nome'],
                'email' => $uData['email'],
                'contato' => $uData['contato'],
                'perfil' => $uData['perfil'],
                'status' => true,
                'tentativas_falhas' => 0,
                'ultima_tentativa' => null,
            ]);
            $user->senha = $defaultPassword;
            $user->save();

            // Vincula aos estabelecimentos ativos (Matriz e Filial) com flag principal
            foreach ([$matriz->id, $filial->id] as $estabId) {
                $user->estabelecimentos()->syncWithoutDetaching([
                    $estabId => [
                        'departamento_id' => $uData['departamento_id'],
                        'perfil' => $uData['perfil'],
                        'principal' => $estabId === $estId,
                        'status' => true,
                    ],
                ]);
            }

            $users[$uData['matricula']] = $user;
        }

        // Garante que qualquer outro usuário remanescente tenha contato, departamento e cliente_saas_id preenchidos
        Usuario::where('empresa_id', $empresa->id)->get()->each(function (Usuario $u) use ($clienteSaas, $depAdm, $matriz): void {
            $u->forceFill([
                'cliente_saas_id' => $u->cliente_saas_id ?: $clienteSaas->id,
                'departamento_id' => $u->departamento_id ?: $depAdm->id,
                'contato' => $u->contato ?: '(11) 98888-0000',
                'tentativas_falhas' => 0,
                'ultima_tentativa' => null,
            ])->save();

            DB::table('usuario_estabelecimento')
                ->where('usuario_id', $u->id)
                ->whereNull('departamento_id')
                ->update(['departamento_id' => $u->departamento_id ?: $depAdm->id]);

            if (! DB::table('usuario_estabelecimento')->where('usuario_id', $u->id)->exists()) {
                $u->estabelecimentos()->syncWithoutDetaching([
                    $matriz->id => [
                        'departamento_id' => $u->departamento_id ?: $depAdm->id,
                        'perfil' => $u->perfil,
                        'principal' => true,
                        'status' => true,
                    ],
                ]);
            }
        });

        $comprador = $users['US001'];
        $gerenteCompras = $users['US002'];
        $gerenteTI = $users['US003'];
        $contabilidade = $users['US004'];
        $solicitante = $users['US005'];
        $adminEmpresa = $users['US006'];

        // 4. Fornecedores e Transportadora (FOR001 a FOR005, onde FOR004 é Transportadora e FOR005 é filial de FOR001)
        $catTransportadora = Categoria::where('nome', 'Transportadora')->firstOrFail();
        $catEscritorio = Categoria::where('nome', 'Material de Escritório')->first() ?? Categoria::first();
        $catInformatica = Categoria::where('nome', 'Informática e Tecnologia')->first() ?? Categoria::first();
        $catMobiliario = Categoria::where('nome', 'Mobiliário e Decoração')->first() ?? $catEscritorio;
        $catIndustrial = Categoria::where('nome', 'Equipamentos Industriais')->first() ?? Categoria::first();

        $fornecedoresData = [
            [
                'codigo' => 'FOR001',
                'cnpj' => '12345678000195',
                'razao_social' => 'TECH SUL DISTRIBUIDORA DE INFORMATICA LTDA',
                'nome_fantasia' => 'Tech Sul Distribuidora',
                'inscricao_estadual' => '110042490114',
                'email' => 'vendas@techsul.com.br',
                'telefone' => '(11) 3456-7890',
                'nome_responsavel' => 'Marcos Vinicius',
                'categorias' => [$catInformatica->id],
                'logradouro' => 'Avenida Engenheiro Luís Carlos Berrini',
                'numero' => '1748',
                'complemento' => 'Conjunto 1402',
                'bairro' => 'Itaim Bibi',
                'cidade' => 'São Paulo',
                'estado' => 'SP',
                'cep' => '04571000',
            ],
            [
                'codigo' => 'FOR002',
                'cnpj' => '98765432000198',
                'razao_social' => 'PAPELARIA E SUPRIMENTOS ALPHA S/A',
                'nome_fantasia' => 'Alpha Papelaria Corporativa',
                'inscricao_estadual' => '244890112119',
                'email' => 'corporativo@alphapapelaria.com.br',
                'telefone' => '(19) 3234-5678',
                'nome_responsavel' => 'Renata Barros',
                'categorias' => [$catEscritorio->id, $catMobiliario->id],
                'logradouro' => 'Avenida Francisco Glicério',
                'numero' => '980',
                'complemento' => 'Andar 5',
                'bairro' => 'Centro',
                'cidade' => 'Campinas',
                'estado' => 'SP',
                'cep' => '13012100',
            ],
            [
                'codigo' => 'FOR003',
                'cnpj' => '55443322000105',
                'razao_social' => 'METALURGICA E PECAS BRASIL LTDA',
                'nome_fantasia' => 'MetalBrasil Equipamentos',
                'inscricao_estadual' => '535112890110',
                'email' => 'contato@metalbrasil.ind.br',
                'telefone' => '(19) 3876-5432',
                'nome_responsavel' => 'Paulo Henrique',
                'categorias' => [$catIndustrial->id, $catMobiliario->id],
                'logradouro' => 'Rodovia Luiz de Queiroz',
                'numero' => '4500',
                'complemento' => 'Galpão B2',
                'bairro' => 'Distrito Industrial Unileste',
                'cidade' => 'Piracicaba',
                'estado' => 'SP',
                'cep' => '13422000',
            ],
            [
                'codigo' => 'FOR004',
                'cnpj' => '33221144000127',
                'razao_social' => 'EXPRESSO RAPIDO TRANSPORTES RODOVIARIOS LTDA',
                'nome_fantasia' => 'Expresso Rápido Logística',
                'inscricao_estadual' => '336901445112',
                'email' => 'operacoes@expressorapido.com.br',
                'telefone' => '(11) 4004-9988',
                'nome_responsavel' => 'Carlos Alberto',
                'categorias' => [$catTransportadora->id],
                'logradouro' => 'Rodovia Presidente Dutra',
                'numero' => '21500',
                'complemento' => 'Terminal de Cargas Bloco C',
                'bairro' => 'Cumbica',
                'cidade' => 'Guarulhos',
                'estado' => 'SP',
                'cep' => '07180000',
            ],
            [
                'codigo' => 'FOR005',
                'cnpj' => '11222333000181',
                'razao_social' => 'AQUISIO FORNECEDOR TESTES LTDA',
                'nome_fantasia' => 'Aquisio Fornecedor Homologado',
                'inscricao_estadual' => '110223344550',
                'email' => 'testes.aquisio@gmail.com',
                'telefone' => '(11) 98888-7777',
                'nome_responsavel' => 'Consultor Comercial AQUISIO',
                'categorias' => [$catInformatica->id, $catEscritorio->id],
                'logradouro' => 'Avenida Paulista',
                'numero' => '1000',
                'complemento' => 'Andar 15',
                'bairro' => 'Bela Vista',
                'cidade' => 'São Paulo',
                'estado' => 'SP',
                'cep' => '01310100',
            ],
        ];

        $fornecedores = [];
        // Libera códigos FOR001..FOR005 temporariamente para evitar colisão de unique key ao reordenar por CNPJ
        foreach ($fornecedoresData as $fData) {
            DB::table('fornecedor')
                ->where('empresa_id', $empresa->id)
                ->where('codigo', $fData['codigo'])
                ->where('cnpj', '!=', $fData['cnpj'])
                ->update(['codigo' => DB::raw("CONCAT('TMPF', id)")]);
        }

        foreach ($fornecedoresData as $fData) {
            $catIds = $fData['categorias'];
            $enderecoData = [
                'pais' => 'Brasil',
                'cep' => $fData['cep'],
                'logradouro' => $fData['logradouro'],
                'numero' => $fData['numero'],
                'complemento' => $fData['complemento'],
                'bairro' => $fData['bairro'],
                'cidade' => $fData['cidade'],
                'estado' => $fData['estado'],
            ];
            unset(
                $fData['categorias'],
                $fData['cep'],
                $fData['logradouro'],
                $fData['numero'],
                $fData['complemento'],
                $fData['bairro'],
                $fData['cidade'],
                $fData['estado'],
            );

            $f = Fornecedor::withTrashed()->firstOrNew(['empresa_id' => $empresa->id, 'cnpj' => $fData['cnpj']]);
            if ($f->trashed()) {
                $f->restore();
            }
            $f->fill(array_merge($fData, [
                'empresa_id' => $empresa->id,
                'tipo_documento' => 'cnpj',
                'status' => true,
            ]));
            $f->save();

            $f->categorias()->sync($catIds);
            CodigoPadrao::sincronizarTransportadora($f);

            $f->endereco()->updateOrCreate(
                ['enderecavel_type' => Fornecedor::class, 'enderecavel_id' => $f->id],
                $enderecoData
            );

            $fornecedores[$f->cnpj] = $f;
        }

        // Garante que qualquer outro fornecedor existente tenha endereço com complemento e categorias
        Fornecedor::where('empresa_id', $empresa->id)->get()->each(function (Fornecedor $forn) use ($catInformatica): void {
            if (! $forn->categorias()->exists()) {
                $forn->categorias()->sync([$catInformatica->id]);
            }
            $forn->endereco()->updateOrCreate(
                ['enderecavel_type' => Fornecedor::class, 'enderecavel_id' => $forn->id],
                [
                    'pais' => 'Brasil',
                    'cep' => $forn->endereco?->cep ?: '01310100',
                    'logradouro' => $forn->endereco?->logradouro ?: 'Avenida Paulista',
                    'numero' => $forn->endereco?->numero ?: '1000',
                    'complemento' => $forn->endereco?->complemento ?: 'Conjunto 101',
                    'bairro' => $forn->endereco?->bairro ?: 'Bela Vista',
                    'cidade' => $forn->endereco?->cidade ?: 'São Paulo',
                    'estado' => $forn->endereco?->estado ?: 'SP',
                ]
            );
            CodigoPadrao::sincronizarTransportadora($forn);
        });

        $fornTech = $fornecedores['12345678000195'];
        $fornAlpha = $fornecedores['98765432000198'];
        $fornMetal = $fornecedores['55443322000105'];
        $fornTransp = $fornecedores['33221144000127'];
        $fornTeste = $fornecedores['11222333000181'];
        $transportadoraId = (int) $fornTransp->transportadora()->value('id');

        // 5. Produtos (PRD001 a PRD005 com dimensões, peso, unidades e fiscal 100% preenchidos)
        $unidadeUN = UnidadeMedida::where('sigla', 'UN')->first() ?? UnidadeMedida::firstOrFail();
        $unidadeCX = UnidadeMedida::where('sigla', 'CX')->first() ?? $unidadeUN;
        $unidadeKG = UnidadeMedida::where('sigla', 'KG')->first() ?? $unidadeUN;
        $unidadeM = UnidadeMedida::where('sigla', 'M')->first() ?? $unidadeUN;
        $cfopPadrao = Cfop::where('codigo', '1551')->first() ?? Cfop::firstOrFail();
        $cfopConsumo = Cfop::where('codigo', '1556')->first() ?? $cfopPadrao;
        $cstPadrao = Cst::where('codigo', '000')->first() ?? Cst::firstOrFail();

        $produtosData = [
            [
                'codigo' => 'PRD001',
                'nome' => 'Notebook Corporativo Core i7 16GB 512GB SSD',
                'descricao' => 'Notebook empresarial de alta performance com tela 15.6" Full HD Antirreflexo e Windows 11 Pro',
                'categoria_id' => $catInformatica->id,
                'ncm' => '84713019',
                'unidade_id' => $unidadeUN->id,
                'cfop_codigo' => $cfopPadrao->codigo,
                'largura' => 0.3580,
                'comprimento' => 0.2420,
                'profundidade' => 0.0199,
                'peso_liquido' => 1.7800,
                'peso_bruto' => 2.4500,
            ],
            [
                'codigo' => 'PRD002',
                'nome' => 'Monitor LED 27 Polegadas Full HD HDMI DisplayPort',
                'descricao' => 'Monitor profissional IPS 75Hz com ajuste ergonômico de altura, inclinação e rotação',
                'categoria_id' => $catInformatica->id,
                'ncm' => '85285220',
                'unidade_id' => $unidadeUN->id,
                'cfop_codigo' => $cfopPadrao->codigo,
                'largura' => 0.6120,
                'comprimento' => 0.4540,
                'profundidade' => 0.1850,
                'peso_liquido' => 4.3000,
                'peso_bruto' => 5.8000,
            ],
            [
                'codigo' => 'PRD003',
                'nome' => 'Teclado e Mouse Sem Fio USB ABNT2',
                'descricao' => 'Kit periféricos sem fio 2.4GHz padrão ABNT2 com receptor nano USB e pilhas alcalinas',
                'categoria_id' => $catInformatica->id,
                'ncm' => '84716053',
                'unidade_id' => $unidadeUN->id,
                'cfop_codigo' => $cfopConsumo->codigo,
                'largura' => 0.4450,
                'comprimento' => 0.1580,
                'profundidade' => 0.0420,
                'peso_liquido' => 0.6800,
                'peso_bruto' => 0.8500,
            ],
            [
                'codigo' => 'PRD004',
                'nome' => 'Papel Sulfite A4 75g Caixa com 10 Resmas (5000 Folhas)',
                'descricao' => 'Caixa com 10 resmas de 500 folhas de papel sulfite alcalino branco de alta alvura formato A4',
                'categoria_id' => $catEscritorio->id,
                'ncm' => '48025610',
                'unidade_id' => $unidadeCX->id,
                'cfop_codigo' => $cfopConsumo->codigo,
                'largura' => 0.3150,
                'comprimento' => 0.4350,
                'profundidade' => 0.2400,
                'peso_liquido' => 23.5000,
                'peso_bruto' => 24.2000,
            ],
            [
                'codigo' => 'PRD005',
                'nome' => 'Cadeira de Escritório Ergonômica Presidente NR17',
                'descricao' => 'Cadeira giratória ergonômica com encosto em tela mesh, apoio lombar e braços 3D certificada NR17',
                'categoria_id' => $catMobiliario->id,
                'ncm' => '94013000',
                'unidade_id' => $unidadeUN->id,
                'cfop_codigo' => $cfopPadrao->codigo,
                'largura' => 0.6600,
                'comprimento' => 0.6400,
                'profundidade' => 1.1800,
                'peso_liquido' => 14.5000,
                'peso_bruto' => 16.8000,
            ],
        ];

        $produtos = [];
        foreach ($produtosData as $pData) {
            $unidadeId = $pData['unidade_id'];
            $cfopCodigo = $pData['cfop_codigo'];
            $dimensoes = [
                'fator_conversao' => 1.000000,
                'largura' => $pData['largura'],
                'comprimento' => $pData['comprimento'],
                'profundidade' => $pData['profundidade'],
                'peso_liquido' => $pData['peso_liquido'],
                'peso_bruto' => $pData['peso_bruto'],
                'unidade_dimensao_id' => $unidadeM->id,
                'unidade_peso_id' => $unidadeKG->id,
                'principal' => true,
            ];
            unset(
                $pData['unidade_id'],
                $pData['cfop_codigo'],
                $pData['largura'],
                $pData['comprimento'],
                $pData['profundidade'],
                $pData['peso_liquido'],
                $pData['peso_bruto'],
            );

            $p = Produto::withTrashed()->firstOrNew(['empresa_id' => $empresa->id, 'codigo' => $pData['codigo']]);
            if ($p->trashed()) {
                $p->restore();
            }
            $p->fill(array_merge($pData, [
                'empresa_id' => $empresa->id,
                'status' => true,
            ]));
            $p->save();

            // Remove unidades duplicadas antigas do mesmo produto para manter apenas a principal padronizada
            DB::table('produto_unidade')
                ->where('produto_id', $p->id)
                ->where('unidade_medida_id', '!=', $unidadeId)
                ->delete();

            ProdutoUnidade::updateOrCreate(
                ['produto_id' => $p->id, 'unidade_medida_id' => $unidadeId],
                $dimensoes
            );

            ProdutoFiscal::updateOrCreate(
                ['produto_id' => $p->id],
                ['cfop_codigo' => $cfopCodigo, 'cst_codigo' => $cstPadrao->codigo]
            );

            $produtos[$p->codigo] = $p;
        }

        $prodNotebook = $produtos['PRD001'];
        $prodMonitor = $produtos['PRD002'];
        $prodPerifericos = $produtos['PRD003'];
        $prodPapel = $produtos['PRD004'];
        $prodCadeira = $produtos['PRD005'];

        // 6. Condições de Pagamento e Modalidades de Frete
        $condicao30D = CondicaoPagamento::where('codigo', '30D')->first() ?? CondicaoPagamento::firstOrFail();
        $condicao28D = CondicaoPagamento::where('codigo', '28D')->first() ?? $condicao30D;
        $condicao45D = CondicaoPagamento::where('codigo', '45D')->first() ?? $condicao30D;
        $freteCIF = ModalidadeFrete::where('codigo', '0')->first() ?? ModalidadeFrete::firstOrFail();
        $freteFOB = ModalidadeFrete::where('codigo', '1')->first() ?? $freteCIF;

        // 7. Solicitações de Produto (MATRIZ: SOL20260001..SOL20260006 | FIL001: SOL20260001..SOL20260002)
        $exercicio = (int) now()->year;

        // SOL20260001 (Matriz) -> Ciclo 100% Concluído (Solicitação -> Cotação COT20260001 -> Ordem OC20260001 -> NF-e 001245)
        $solic1 = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 1],
            [
                'departamento_solicitante_id' => $depTI->id,
                'usuario_solicitante_id' => $gerenteTI->id,
                'gerente_responsavel_id' => $gerenteCompras->id,
                'justificativa' => 'Aquisição de notebooks corporativos para expansão da equipe de engenharia de software',
                'status' => 'concluido',
                'data_autorizacao' => now()->subDays(12),
            ]
        );
        $solic1ItemNotebook = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solic1->id, 'produto_id' => $prodNotebook->id],
            ['quantidade' => 2, 'observacao' => 'Configuração Core i7 16GB RAM 512GB SSD NVMe com garantia corporativa de 36 meses']
        );

        // SOL20260002 (Matriz) -> Em Cotação (Vinculada à COT20260002 e OC20260002 autorizada)
        $solic2 = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 2],
            [
                'departamento_solicitante_id' => $depCompras->id,
                'usuario_solicitante_id' => $comprador->id,
                'gerente_responsavel_id' => $gerenteCompras->id,
                'justificativa' => 'Aquisição de monitores 27" IPS e kits de periféricos sem fio para novas estações de trabalho',
                'status' => 'em_cotacao',
                'data_autorizacao' => now()->subDays(7),
            ]
        );
        $solic2ItemMonitor = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solic2->id, 'produto_id' => $prodMonitor->id],
            ['quantidade' => 4, 'observacao' => 'Monitores 27 polegadas Full HD IPS com ajuste de altura e conexões HDMI/DisplayPort']
        );
        $solic2ItemPerif = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solic2->id, 'produto_id' => $prodPerifericos->id],
            ['quantidade' => 4, 'observacao' => 'Kits teclado e mouse sem fio padrão ABNT2']
        );

        // SOL20260003 (Matriz) -> Aberta (Aguardando autorização da gerência)
        $solic3 = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 3],
            [
                'departamento_solicitante_id' => $depFinanceiro->id,
                'usuario_solicitante_id' => $contabilidade->id,
                'gerente_responsavel_id' => $gerenteCompras->id,
                'justificativa' => 'Reposição trimestral de caixas de papel sulfite A4 para faturamento e arquivo contábil',
                'status' => 'aberto',
                'data_autorizacao' => null,
            ]
        );
        SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solic3->id, 'produto_id' => $prodPapel->id],
            ['quantidade' => 10, 'observacao' => 'Caixas fechadas com 10 resmas de 500 folhas 75g/m²']
        );

        // SOL20260004 (Matriz) -> Aberta (Aguardando autorização do gerente de TI)
        $solic4 = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 4],
            [
                'departamento_solicitante_id' => $depTI->id,
                'usuario_solicitante_id' => $solicitante->id,
                'gerente_responsavel_id' => $gerenteTI->id,
                'justificativa' => 'Substituição de cadeiras por modelo ergonômico NR17 para a sala de desenvolvimento',
                'status' => 'aberto',
                'data_autorizacao' => null,
            ]
        );
        SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solic4->id, 'produto_id' => $prodCadeira->id],
            ['quantidade' => 5, 'observacao' => 'Cadeiras ergonômicas com laudo NR17 e apoio de braço 3D']
        );

        // SOL20260005 (Matriz) -> Autorizada (Pronta para ser importada em nova Cotação ou OC)
        $solic5 = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 5],
            [
                'departamento_solicitante_id' => $depAdm->id,
                'usuario_solicitante_id' => $adminEmpresa->id,
                'gerente_responsavel_id' => $gerenteCompras->id,
                'justificativa' => 'Renovação de periféricos e mobiliário para a recepção executiva da Matriz',
                'status' => 'autorizado',
                'data_autorizacao' => now()->subDays(2),
            ]
        );
        $solic5ItemPerif = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solic5->id, 'produto_id' => $prodPerifericos->id],
            ['quantidade' => 6, 'observacao' => 'Kits wireless ABNT2 para bancada de atendimento']
        );
        $solic5ItemCadeira = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solic5->id, 'produto_id' => $prodCadeira->id],
            ['quantidade' => 3, 'observacao' => 'Cadeiras presidente NR17 preta']
        );

        // SOL20260006 (Matriz) -> Em Cotação (Vinculada à COT20260003 aberta com convite ativo no Portal do Fornecedor)
        $solic6 = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 6],
            [
                'departamento_solicitante_id' => $depTI->id,
                'usuario_solicitante_id' => $gerenteTI->id,
                'gerente_responsavel_id' => $gerenteCompras->id,
                'justificativa' => 'Aquisição planejada de notebooks e monitores para o núcleo de infraestrutura e suporte',
                'status' => 'em_cotacao',
                'data_autorizacao' => now()->subDays(4),
            ]
        );
        $solic6ItemNotebook = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solic6->id, 'produto_id' => $prodNotebook->id],
            ['quantidade' => 3, 'observacao' => 'Processador Core i7 16GB RAM 512GB SSD NVMe']
        );
        $solic6ItemMonitor = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solic6->id, 'produto_id' => $prodMonitor->id],
            ['quantidade' => 5, 'observacao' => 'Painel IPS Full HD 27" com ajuste ergonômico']
        );

        // Solicitações da Filial 01 (FIL001): SOL20260001 e SOL20260002
        $solicFilial1 = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $filial->id, 'exercicio' => $exercicio, 'numero' => 1],
            [
                'departamento_solicitante_id' => $depOperacoes->id,
                'usuario_solicitante_id' => $solicitante->id,
                'gerente_responsavel_id' => $gerenteCompras->id,
                'justificativa' => 'Reposição de suprimentos operacionais e papelaria para expedição da Filial 01',
                'status' => 'concluido',
                'data_autorizacao' => now()->subDays(9),
            ]
        );
        $solicFilial1ItemPapel = SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solicFilial1->id, 'produto_id' => $prodPapel->id],
            ['quantidade' => 5, 'observacao' => 'Entrega direta na doca da Filial 01']
        );

        $solicFilial2 = SolicitacaoProduto::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $filial->id, 'exercicio' => $exercicio, 'numero' => 2],
            [
                'departamento_solicitante_id' => $depTI->id,
                'usuario_solicitante_id' => $gerenteTI->id,
                'gerente_responsavel_id' => $gerenteCompras->id,
                'justificativa' => 'Monitores e periféricos para bancada de atendimento técnico da Filial 01',
                'status' => 'autorizado',
                'data_autorizacao' => now()->subDays(2),
            ]
        );
        SolicitacaoProdutoItem::updateOrCreate(
            ['solicitacao_produto_id' => $solicFilial2->id, 'produto_id' => $prodMonitor->id],
            ['quantidade' => 2, 'observacao' => 'Monitores Full HD 27 polegadas']
        );

        // 8. Cotações (COT20260001 a COT20260003 na Matriz e COT20260001 na Filial 01)
        // COT20260001 (Matriz) -> Concluída com vencedor definido (Tech Sul) e histórico de negociação
        $cot1 = Cotacao::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 1],
            [
                'solicitacao_produto_id' => $solic1->id,
                'comprador_responsavel_id' => $comprador->id,
                'data_abertura' => now()->subDays(11),
                'data_encerramento' => now()->subDays(8),
                'status' => 'concluido',
                'observacao' => 'Cotação de notebooks homologada pelo menor preço global e pronta entrega da Tech Sul',
            ]
        );
        DB::table('cotacao_solicitacao_produto')->updateOrInsert(
            ['cotacao_id' => $cot1->id, 'solicitacao_produto_id' => $solic1->id],
            ['criado_em' => now()->subDays(11)]
        );
        $cot1Item1 = CotacaoItem::updateOrCreate(
            ['cotacao_id' => $cot1->id, 'solicitacao_produto_item_id' => $solic1ItemNotebook->id],
            [
                'produto_id' => $prodNotebook->id,
                'quantidade_solicitada' => 2,
                'condicao_pagamento_sugerida_id' => $condicao30D->id,
                'prazo_entrega_sugerido' => 5,
            ]
        );
        CotacaoItemOrigem::updateOrCreate(
            ['cotacao_item_id' => $cot1Item1->id, 'solicitacao_produto_item_id' => $solic1ItemNotebook->id],
            ['quantidade_aplicada' => 2]
        );

        $conviteCot1Tech = CotacaoFornecedor::updateOrCreate(
            ['cotacao_id' => $cot1->id, 'fornecedor_id' => $fornTech->id],
            [
                'token_acesso_hash' => hash('sha256', 'seed_cot1_forn_tech_token_oficial', true),
                'token_expira_em' => now()->addDays(15),
                'status_convite' => 'respondido',
                'data_envio' => now()->subDays(11),
                'data_visualizacao' => now()->subDays(10),
                'data_resposta' => now()->subDays(9),
                'transportadora_id' => $transportadoraId,
                'modalidade_frete_id' => $freteCIF->id,
                'validade_proposta' => now()->addDays(20)->toDateString(),
                'numero_envios' => 2,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteCot1Tech->id, 'cotacao_item_id' => $cot1Item1->id],
            [
                'disponivel' => true,
                'quantidade_disponivel' => 2,
                'preco_unitario' => 4500.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 900.00,
                'taxas_adicionais' => 0.00,
                'valor_frete' => 0.00,
                'condicao_pagamento_ofertada_id' => $condicao30D->id,
                'prazo_entrega' => 5,
                'garantia' => '36 meses ProSupport on-site',
                'observacao' => 'Equipamentos em estoque para faturamento imediato com frete CIF incluso',
                'vencedora' => true,
            ]
        );
        // Histórico de rodada anterior da proposta (1º envio antes do desconto negociado)
        CotacaoPropostaHistorico::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteCot1Tech->id, 'cotacao_item_id' => $cot1Item1->id, 'numero_envio' => 1],
            [
                'modelo_ofertado' => 'Dell Latitude 3540 Core i7 16GB 512GB SSD',
                'quantidade_disponivel' => 2,
                'disponivel' => true,
                'preco_unitario' => 4850.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 970.00,
                'taxas_adicionais' => 0.00,
                'valor_frete' => 120.00,
                'condicao_pagamento_ofertada_id' => $condicao28D->id,
                'prazo_entrega' => 7,
                'garantia' => '24 meses padrão fabricante',
                'observacao' => 'Proposta inicial antes da rodada de negociação comercial',
                'vencedora' => false,
                'data_arquivamento' => now()->subDays(10),
            ]
        );
        // Atualiza modelo ofertado na proposta vencedora atual
        CotacaoProposta::where('cotacao_fornecedor_id', $conviteCot1Tech->id)
            ->where('cotacao_item_id', $cot1Item1->id)
            ->update(['modelo_ofertado' => 'Dell Latitude 3540 Core i7 16GB 512GB SSD']);

        $conviteCot1Alpha = CotacaoFornecedor::updateOrCreate(
            ['cotacao_id' => $cot1->id, 'fornecedor_id' => $fornAlpha->id],
            [
                'token_acesso_hash' => hash('sha256', 'seed_cot1_forn_alpha_token_oficial', true),
                'token_expira_em' => now()->addDays(15),
                'status_convite' => 'respondido',
                'data_envio' => now()->subDays(11),
                'data_visualizacao' => now()->subDays(10),
                'data_resposta' => now()->subDays(9),
                'transportadora_id' => $transportadoraId,
                'modalidade_frete_id' => $freteFOB->id,
                'validade_proposta' => now()->addDays(15)->toDateString(),
                'numero_envios' => 1,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteCot1Alpha->id, 'cotacao_item_id' => $cot1Item1->id],
            [
                'modelo_ofertado' => 'Lenovo ThinkPad E14 Gen 5 Core i7 16GB 512GB',
                'disponivel' => true,
                'quantidade_disponivel' => 2,
                'preco_unitario' => 4790.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 958.00,
                'taxas_adicionais' => 0.00,
                'valor_frete' => 150.00,
                'condicao_pagamento_ofertada_id' => $condicao28D->id,
                'prazo_entrega' => 8,
                'garantia' => '24 meses fábrica',
                'observacao' => 'Disponibilidade sob encomenda do centro de distribuição Campinas',
                'vencedora' => false,
            ]
        );

        // COT20260002 (Matriz) -> Concluída (Monitores e Periféricos -> Gerou OC20260002)
        $cot2 = Cotacao::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 2],
            [
                'solicitacao_produto_id' => $solic2->id,
                'comprador_responsavel_id' => $comprador->id,
                'data_abertura' => now()->subDays(6),
                'data_encerramento' => now()->subDays(3),
                'status' => 'concluido',
                'observacao' => 'Cotação de monitores 27" e kits de periféricos adjudicada para Tech Sul Distribuidora',
            ]
        );
        DB::table('cotacao_solicitacao_produto')->updateOrInsert(
            ['cotacao_id' => $cot2->id, 'solicitacao_produto_id' => $solic2->id],
            ['criado_em' => now()->subDays(6)]
        );
        $cot2ItemMonitor = CotacaoItem::updateOrCreate(
            ['cotacao_id' => $cot2->id, 'solicitacao_produto_item_id' => $solic2ItemMonitor->id],
            [
                'produto_id' => $prodMonitor->id,
                'quantidade_solicitada' => 4,
                'condicao_pagamento_sugerida_id' => $condicao30D->id,
                'prazo_entrega_sugerido' => 3,
            ]
        );
        CotacaoItemOrigem::updateOrCreate(
            ['cotacao_item_id' => $cot2ItemMonitor->id, 'solicitacao_produto_item_id' => $solic2ItemMonitor->id],
            ['quantidade_aplicada' => 4]
        );
        $cot2ItemPerif = CotacaoItem::updateOrCreate(
            ['cotacao_id' => $cot2->id, 'solicitacao_produto_item_id' => $solic2ItemPerif->id],
            [
                'produto_id' => $prodPerifericos->id,
                'quantidade_solicitada' => 4,
                'condicao_pagamento_sugerida_id' => $condicao30D->id,
                'prazo_entrega_sugerido' => 3,
            ]
        );
        CotacaoItemOrigem::updateOrCreate(
            ['cotacao_item_id' => $cot2ItemPerif->id, 'solicitacao_produto_item_id' => $solic2ItemPerif->id],
            ['quantidade_aplicada' => 4]
        );

        $conviteCot2Tech = CotacaoFornecedor::updateOrCreate(
            ['cotacao_id' => $cot2->id, 'fornecedor_id' => $fornTech->id],
            [
                'token_acesso_hash' => hash('sha256', 'seed_cot2_forn_tech_token_oficial', true),
                'token_expira_em' => now()->addDays(15),
                'status_convite' => 'respondido',
                'data_envio' => now()->subDays(6),
                'data_visualizacao' => now()->subDays(5),
                'data_resposta' => now()->subDays(4),
                'transportadora_id' => $transportadoraId,
                'modalidade_frete_id' => $freteCIF->id,
                'validade_proposta' => now()->addDays(20)->toDateString(),
                'numero_envios' => 1,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteCot2Tech->id, 'cotacao_item_id' => $cot2ItemMonitor->id],
            [
                'modelo_ofertado' => 'LG 27MP400 Full HD IPS 75Hz HDMI',
                'disponivel' => true,
                'quantidade_disponivel' => 4,
                'preco_unitario' => 950.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 380.00,
                'taxas_adicionais' => 0.00,
                'valor_frete' => 50.00,
                'condicao_pagamento_ofertada_id' => $condicao30D->id,
                'prazo_entrega' => 3,
                'garantia' => '12 meses balcão e troca expressa',
                'observacao' => 'Lote corporativo com cabo HDMI incluso',
                'vencedora' => true,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteCot2Tech->id, 'cotacao_item_id' => $cot2ItemPerif->id],
            [
                'modelo_ofertado' => 'Logitech MK235 Wireless ABNT2',
                'disponivel' => true,
                'quantidade_disponivel' => 4,
                'preco_unitario' => 180.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 72.00,
                'taxas_adicionais' => 0.00,
                'valor_frete' => 0.00,
                'condicao_pagamento_ofertada_id' => $condicao30D->id,
                'prazo_entrega' => 3,
                'garantia' => '12 meses fabricante',
                'observacao' => 'Embalagem lacrada com pilhas Duracell',
                'vencedora' => true,
            ]
        );

        // COT20260003 (Matriz) -> Aberta para demonstração ao vivo (3 fornecedores convidados: 2 respondidos + 1 aguardando resposta via Portal)
        $cot3 = Cotacao::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 3],
            [
                'solicitacao_produto_id' => $solic6->id,
                'comprador_responsavel_id' => $comprador->id,
                'data_abertura' => now()->subDays(2),
                'data_encerramento' => now()->addDays(7),
                'status' => 'aberto',
                'observacao' => 'Cotação aberta para comparação de propostas de notebooks e monitores da equipe de infraestrutura',
            ]
        );
        DB::table('cotacao_solicitacao_produto')->updateOrInsert(
            ['cotacao_id' => $cot3->id, 'solicitacao_produto_id' => $solic6->id],
            ['criado_em' => now()->subDays(2)]
        );
        $cot3Item1 = CotacaoItem::updateOrCreate(
            ['cotacao_id' => $cot3->id, 'solicitacao_produto_item_id' => $solic6ItemNotebook->id],
            [
                'produto_id' => $prodNotebook->id,
                'quantidade_solicitada' => 3,
                'condicao_pagamento_sugerida_id' => $condicao30D->id,
                'prazo_entrega_sugerido' => 7,
            ]
        );
        CotacaoItemOrigem::updateOrCreate(
            ['cotacao_item_id' => $cot3Item1->id, 'solicitacao_produto_item_id' => $solic6ItemNotebook->id],
            ['quantidade_aplicada' => 3]
        );
        $cot3Item2 = CotacaoItem::updateOrCreate(
            ['cotacao_id' => $cot3->id, 'solicitacao_produto_item_id' => $solic6ItemMonitor->id],
            [
                'produto_id' => $prodMonitor->id,
                'quantidade_solicitada' => 5,
                'condicao_pagamento_sugerida_id' => $condicao30D->id,
                'prazo_entrega_sugerido' => 5,
            ]
        );
        CotacaoItemOrigem::updateOrCreate(
            ['cotacao_item_id' => $cot3Item2->id, 'solicitacao_produto_item_id' => $solic6ItemMonitor->id],
            ['quantidade_aplicada' => 5]
        );

        $tokenPortalDemo = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
        CotacaoFornecedor::updateOrCreate(
            ['cotacao_id' => $cot3->id, 'fornecedor_id' => $fornTeste->id],
            [
                'token_acesso_hash' => hash('sha256', strtolower($tokenPortalDemo), true),
                'token_expira_em' => now()->addDays(15),
                'status_convite' => 'visualizado',
                'data_envio' => now()->subHours(6),
                'data_visualizacao' => now()->subHours(2),
                'data_resposta' => null,
                'transportadora_id' => $transportadoraId,
                'modalidade_frete_id' => $freteCIF->id,
                'validade_proposta' => now()->addDays(15)->toDateString(),
                'numero_envios' => 1,
            ]
        );

        $conviteCot3Tech = CotacaoFornecedor::updateOrCreate(
            ['cotacao_id' => $cot3->id, 'fornecedor_id' => $fornTech->id],
            [
                'token_acesso_hash' => hash('sha256', 'b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90a1', true),
                'token_expira_em' => now()->addDays(15),
                'status_convite' => 'respondido',
                'data_envio' => now()->subDays(2),
                'data_visualizacao' => now()->subDay(),
                'data_resposta' => now()->subHours(6),
                'transportadora_id' => $transportadoraId,
                'modalidade_frete_id' => $freteCIF->id,
                'validade_proposta' => now()->addDays(20)->toDateString(),
                'numero_envios' => 1,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteCot3Tech->id, 'cotacao_item_id' => $cot3Item1->id],
            [
                'modelo_ofertado' => 'Dell Latitude 3540 Core i7 16GB 512GB',
                'disponivel' => true,
                'quantidade_disponivel' => 3,
                'preco_unitario' => 4450.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 1335.00,
                'taxas_adicionais' => 0.00,
                'valor_frete' => 0.00,
                'condicao_pagamento_ofertada_id' => $condicao30D->id,
                'prazo_entrega' => 6,
                'garantia' => '36 meses Dell ProSupport',
                'observacao' => 'Preço especial para faturamento no exercício vigente',
                'vencedora' => false,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteCot3Tech->id, 'cotacao_item_id' => $cot3Item2->id],
            [
                'modelo_ofertado' => 'LG 27MP400 Full HD IPS 75Hz',
                'disponivel' => true,
                'quantidade_disponivel' => 5,
                'preco_unitario' => 890.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 445.00,
                'taxas_adicionais' => 0.00,
                'valor_frete' => 60.00,
                'condicao_pagamento_ofertada_id' => $condicao30D->id,
                'prazo_entrega' => 4,
                'garantia' => '12 meses fabricante',
                'observacao' => 'Pronta entrega',
                'vencedora' => false,
            ]
        );

        $conviteCot3Alpha = CotacaoFornecedor::updateOrCreate(
            ['cotacao_id' => $cot3->id, 'fornecedor_id' => $fornAlpha->id],
            [
                'token_acesso_hash' => hash('sha256', 'c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2', true),
                'token_expira_em' => now()->addDays(15),
                'status_convite' => 'respondido',
                'data_envio' => now()->subDays(2),
                'data_visualizacao' => now()->subDay(),
                'data_resposta' => now()->subHours(10),
                'transportadora_id' => $transportadoraId,
                'modalidade_frete_id' => $freteFOB->id,
                'validade_proposta' => now()->addDays(15)->toDateString(),
                'numero_envios' => 1,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteCot3Alpha->id, 'cotacao_item_id' => $cot3Item1->id],
            [
                'modelo_ofertado' => 'Lenovo ThinkPad E14 Gen 5 Core i7 16GB',
                'disponivel' => true,
                'quantidade_disponivel' => 3,
                'preco_unitario' => 4680.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 1404.00,
                'taxas_adicionais' => 0.00,
                'valor_frete' => 80.00,
                'condicao_pagamento_ofertada_id' => $condicao45D->id,
                'prazo_entrega' => 10,
                'garantia' => '24 meses Lenovo On-site',
                'observacao' => 'Condição especial 45 dias',
                'vencedora' => false,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteCot3Alpha->id, 'cotacao_item_id' => $cot3Item2->id],
            [
                'modelo_ofertado' => 'Samsung 27" T350 IPS Full HD',
                'disponivel' => true,
                'quantidade_disponivel' => 5,
                'preco_unitario' => 920.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 460.00,
                'taxas_adicionais' => 0.00,
                'valor_frete' => 40.00,
                'condicao_pagamento_ofertada_id' => $condicao45D->id,
                'prazo_entrega' => 6,
                'garantia' => '12 meses Samsung Brasil',
                'observacao' => 'Estoque imediato em Campinas',
                'vencedora' => false,
            ]
        );

        // COT20260001 (Filial 01) -> Concluída para suprimentos da Filial 01
        $cotFilial1 = Cotacao::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $filial->id, 'exercicio' => $exercicio, 'numero' => 1],
            [
                'solicitacao_produto_id' => $solicFilial1->id,
                'comprador_responsavel_id' => $comprador->id,
                'data_abertura' => now()->subDays(8),
                'data_encerramento' => now()->subDays(6),
                'status' => 'concluido',
                'observacao' => 'Cotação de papelaria e suprimentos para a Filial 01 concluída com Alpha Papelaria',
            ]
        );
        DB::table('cotacao_solicitacao_produto')->updateOrInsert(
            ['cotacao_id' => $cotFilial1->id, 'solicitacao_produto_id' => $solicFilial1->id],
            ['criado_em' => now()->subDays(8)]
        );
        $cotFilial1Item = CotacaoItem::updateOrCreate(
            ['cotacao_id' => $cotFilial1->id, 'solicitacao_produto_item_id' => $solicFilial1ItemPapel->id],
            [
                'produto_id' => $prodPapel->id,
                'quantidade_solicitada' => 5,
                'condicao_pagamento_sugerida_id' => $condicao30D->id,
                'prazo_entrega_sugerido' => 4,
            ]
        );
        CotacaoItemOrigem::updateOrCreate(
            ['cotacao_item_id' => $cotFilial1Item->id, 'solicitacao_produto_item_id' => $solicFilial1ItemPapel->id],
            ['quantidade_aplicada' => 5]
        );
        $conviteFilialAlpha = CotacaoFornecedor::updateOrCreate(
            ['cotacao_id' => $cotFilial1->id, 'fornecedor_id' => $fornAlpha->id],
            [
                'token_acesso_hash' => hash('sha256', 'seed_cot_filial1_alpha_token', true),
                'token_expira_em' => now()->addDays(15),
                'status_convite' => 'respondido',
                'data_envio' => now()->subDays(8),
                'data_visualizacao' => now()->subDays(7),
                'data_resposta' => now()->subDays(6),
                'transportadora_id' => $transportadoraId,
                'modalidade_frete_id' => $freteCIF->id,
                'validade_proposta' => now()->addDays(15)->toDateString(),
                'numero_envios' => 1,
            ]
        );
        CotacaoProposta::updateOrCreate(
            ['cotacao_fornecedor_id' => $conviteFilialAlpha->id, 'cotacao_item_id' => $cotFilial1Item->id],
            [
                'modelo_ofertado' => 'Chamex Office A4 75g Caixa 10x500 fls',
                'disponivel' => true,
                'quantidade_disponivel' => 5,
                'preco_unitario' => 280.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 140.00,
                'taxas_adicionais' => 0.00,
                'valor_frete' => 30.00,
                'condicao_pagamento_ofertada_id' => $condicao30D->id,
                'prazo_entrega' => 4,
                'garantia' => 'Garantia contra defeito de fabricação',
                'observacao' => 'Entrega programada para a Filial 01',
                'vencedora' => true,
            ]
        );

        // 9. Ordens de Compra (OC20260001..OC20260003 na Matriz e OC20260001 na Filial 01)
        // OC20260001 (Matriz) -> Concluída e 100% atendida pela NF-e 001245
        $oc1 = OrdemCompra::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 1],
            [
                'cotacao_id' => $cot1->id,
                'solicitacao_produto_id' => $solic1->id,
                'fornecedor_id' => $fornTech->id,
                'comprador_responsavel_id' => $comprador->id,
                'aprovador_id' => $gerenteCompras->id,
                'condicao_pagamento_id' => $condicao30D->id,
                'modalidade_frete_id' => $freteCIF->id,
                'transportadora_id' => $transportadoraId,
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
                'observacao' => 'Pedido de fornecimento de notebooks aprovado, entregue e faturado integralmente na NF-e 001245',
            ]
        );
        DB::table('ordem_compra_item')
            ->where('ordem_compra_id', $oc1->id)
            ->where('produto_id', '!=', $prodNotebook->id)
            ->delete();
        $oc1Item1 = OrdemCompraItem::updateOrCreate(
            ['ordem_compra_id' => $oc1->id, 'produto_id' => $prodNotebook->id],
            [
                'quantidade' => 2,
                'preco_unitario' => 4500.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 900.00,
                'cfop' => '1551',
                'complemento' => 'Dell Latitude 3540 Core i7 16GB 512GB SSD — Garantia 36 meses ProSupport',
                'condicao_pagamento_confirmada_id' => $condicao30D->id,
                'prazo_entrega' => 5,
                'data_entrega_prevista' => now()->subDays(2)->toDateString(),
                'status' => 'atendido',
            ]
        );

        // OC20260002 (Matriz) -> Enviada e Aceita pelo fornecedor (Aguardando chegada da NF-e dos monitores/periféricos)
        $oc2 = OrdemCompra::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 2],
            [
                'cotacao_id' => $cot2->id,
                'solicitacao_produto_id' => $solic2->id,
                'fornecedor_id' => $fornTech->id,
                'comprador_responsavel_id' => $comprador->id,
                'aprovador_id' => $gerenteCompras->id,
                'condicao_pagamento_id' => $condicao30D->id,
                'modalidade_frete_id' => $freteCIF->id,
                'transportadora_id' => $transportadoraId,
                'prazo_entrega' => 3,
                'valor_produtos' => 4520.00,
                'valor_impostos' => 452.00,
                'valor_frete' => 50.00,
                'valor_total' => 5022.00,
                'status' => 'enviado',
                'data_emissao' => now()->subDays(3),
                'data_autorizacao' => now()->subDays(2),
                'data_envio' => now()->subDay(),
                'aceite_fornecedor' => true,
                'data_aceite_fornecedor' => now()->subHours(18),
                'observacao' => 'Pedido aprovado pela gerência e confirmado pela Tech Sul. Transporte via Expresso Rápido (FOR004).',
            ]
        );
        DB::table('ordem_compra_item')
            ->where('ordem_compra_id', $oc2->id)
            ->whereNotIn('produto_id', [$prodMonitor->id, $prodPerifericos->id])
            ->delete();
        $oc2ItemMonitor = OrdemCompraItem::updateOrCreate(
            ['ordem_compra_id' => $oc2->id, 'produto_id' => $prodMonitor->id],
            [
                'quantidade' => 4,
                'preco_unitario' => 950.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 380.00,
                'cfop' => '1551',
                'complemento' => 'Monitor LG 27MP400 Full HD IPS 75Hz com cabo HDMI',
                'condicao_pagamento_confirmada_id' => $condicao30D->id,
                'prazo_entrega' => 3,
                'data_entrega_prevista' => now()->addDays(2)->toDateString(),
                'status' => 'pendente',
            ]
        );
        $oc2ItemPerif = OrdemCompraItem::updateOrCreate(
            ['ordem_compra_id' => $oc2->id, 'produto_id' => $prodPerifericos->id],
            [
                'quantidade' => 4,
                'preco_unitario' => 180.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 72.00,
                'cfop' => '1556',
                'complemento' => 'Kit Teclado e Mouse Logitech MK235 Wireless ABNT2',
                'condicao_pagamento_confirmada_id' => $condicao30D->id,
                'prazo_entrega' => 3,
                'data_entrega_prevista' => now()->addDays(2)->toDateString(),
                'status' => 'pendente',
            ]
        );

        // OC20260003 (Matriz) -> Autorizada (Emitida para Alpha Papelaria, vinculada à NF-e 002890 que já chegou na portaria aguardando lançamento)
        $oc3 = OrdemCompra::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 3],
            [
                'cotacao_id' => $cot2->id,
                'solicitacao_produto_id' => $solic5->id,
                'fornecedor_id' => $fornAlpha->id,
                'comprador_responsavel_id' => $comprador->id,
                'aprovador_id' => $gerenteCompras->id,
                'condicao_pagamento_id' => $condicao30D->id,
                'modalidade_frete_id' => $freteCIF->id,
                'transportadora_id' => $transportadoraId,
                'prazo_entrega' => 4,
                'valor_produtos' => 1400.00,
                'valor_impostos' => 140.00,
                'valor_frete' => 30.00,
                'valor_total' => 1570.00,
                'status' => 'autorizado',
                'data_emissao' => now()->subDays(2),
                'data_autorizacao' => now()->subDays(2),
                'data_envio' => now()->subDay(),
                'aceite_fornecedor' => true,
                'data_aceite_fornecedor' => now()->subDay(),
                'observacao' => 'Fornecimento de caixas de papel sulfite A4. Mercadoria recebida na portaria com a NF-e 002890.',
            ]
        );
        DB::table('ordem_compra_item')
            ->where('ordem_compra_id', $oc3->id)
            ->where('produto_id', '!=', $prodPapel->id)
            ->delete();
        $oc3ItemPapel = OrdemCompraItem::updateOrCreate(
            ['ordem_compra_id' => $oc3->id, 'produto_id' => $prodPapel->id],
            [
                'quantidade' => 5,
                'preco_unitario' => 280.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 140.00,
                'cfop' => '1556',
                'complemento' => 'Caixa Papel Sulfite Chamex A4 75g com 10 resmas (5000 folhas)',
                'condicao_pagamento_confirmada_id' => $condicao30D->id,
                'prazo_entrega' => 4,
                'data_entrega_prevista' => now()->toDateString(),
                'status' => 'pendente',
            ]
        );

        // OC20260004 (Matriz) -> Aberta (Aguardando autorização da gerência na tela de Autorizações de Compras)
        $oc4 = OrdemCompra::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'exercicio' => $exercicio, 'numero' => 4],
            [
                'cotacao_id' => $cot2->id,
                'solicitacao_produto_id' => $solic5->id,
                'fornecedor_id' => $fornMetal->id,
                'comprador_responsavel_id' => $comprador->id,
                'aprovador_id' => $gerenteCompras->id,
                'condicao_pagamento_id' => $condicao45D->id,
                'modalidade_frete_id' => $freteFOB->id,
                'transportadora_id' => $transportadoraId,
                'prazo_entrega' => 7,
                'valor_produtos' => 3450.00,
                'valor_impostos' => 345.00,
                'valor_frete' => 120.00,
                'valor_total' => 3915.00,
                'status' => 'aberto',
                'data_emissao' => now()->subHours(6),
                'data_autorizacao' => null,
                'data_envio' => null,
                'aceite_fornecedor' => false,
                'data_aceite_fornecedor' => null,
                'observacao' => 'Aquisição de cadeiras ergonômicas presidente NR17 aguardando liberação da gerência de compras',
            ]
        );
        DB::table('ordem_compra_item')
            ->where('ordem_compra_id', $oc4->id)
            ->where('produto_id', '!=', $prodCadeira->id)
            ->delete();
        OrdemCompraItem::updateOrCreate(
            ['ordem_compra_id' => $oc4->id, 'produto_id' => $prodCadeira->id],
            [
                'quantidade' => 3,
                'preco_unitario' => 1150.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 345.00,
                'cfop' => '1551',
                'complemento' => 'Cadeira Ergonômica Presidente NR17 com apoio lombar e braços 3D',
                'condicao_pagamento_confirmada_id' => $condicao45D->id,
                'prazo_entrega' => 7,
                'data_entrega_prevista' => now()->addDays(7)->toDateString(),
                'status' => 'pendente',
            ]
        );

        // OC20260001 (Filial 01) -> Concluída na Filial 01
        $ocFilial1 = OrdemCompra::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $filial->id, 'exercicio' => $exercicio, 'numero' => 1],
            [
                'cotacao_id' => $cotFilial1->id,
                'solicitacao_produto_id' => $solicFilial1->id,
                'fornecedor_id' => $fornAlpha->id,
                'comprador_responsavel_id' => $comprador->id,
                'aprovador_id' => $gerenteCompras->id,
                'condicao_pagamento_id' => $condicao30D->id,
                'modalidade_frete_id' => $freteCIF->id,
                'transportadora_id' => $transportadoraId,
                'prazo_entrega' => 4,
                'valor_produtos' => 1400.00,
                'valor_impostos' => 140.00,
                'valor_frete' => 30.00,
                'valor_total' => 1570.00,
                'status' => 'concluido',
                'data_emissao' => now()->subDays(5),
                'data_autorizacao' => now()->subDays(5),
                'data_envio' => now()->subDays(4),
                'aceite_fornecedor' => true,
                'data_aceite_fornecedor' => now()->subDays(4),
                'observacao' => 'Pedido de papelaria da Filial 01 entregue e escriturado na NF-e 003150',
            ]
        );
        $ocFilial1Item = OrdemCompraItem::updateOrCreate(
            ['ordem_compra_id' => $ocFilial1->id, 'produto_id' => $prodPapel->id],
            [
                'quantidade' => 5,
                'preco_unitario' => 280.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 140.00,
                'cfop' => '1556',
                'complemento' => 'Caixa Papel Sulfite Chamex A4 75g com 10 resmas — Filial 01',
                'condicao_pagamento_confirmada_id' => $condicao30D->id,
                'prazo_entrega' => 4,
                'data_entrega_prevista' => now()->subDays(1)->toDateString(),
                'status' => 'atendido',
            ]
        );

        // 10. Notas Fiscais de Entrada (com XML real gravado em Storage::disk('local') para download funcionar!)
        // NF-e 001245 (Matriz - Lançada e conciliada com OC20260001)
        $chave1245 = '35261012345678000195550010000012451001234567';
        $xml1245 = $this->gerarXmlNfeReal(
            chave: $chave1245,
            numero: 1245,
            serie: '1',
            dataEmissao: now()->subDays(4)->format('Y-m-d\TH:i:sP'),
            naturezaOperacao: 'VENDA DE MERCADORIA ADQUIRIDA DE TERCEIROS',
            fornecedor: $fornTech,
            destinatarioCnpj: $matriz->cnpj,
            destinatarioNome: $empresa->razao_social,
            protocolo: '135260012459871',
            valorProdutos: 9000.00,
            valorImpostos: 900.00,
            valorFrete: 0.00,
            valorDesconto: 0.00,
            valorTotal: 9900.00,
            itens: [
                [
                    'nItem' => 1,
                    'codigo' => 'PRD001',
                    'descricao' => 'Notebook Corporativo Core i7 16GB 512GB SSD',
                    'ncm' => '84713019',
                    'cfop' => '1551',
                    'cst' => '000',
                    'uCom' => 'UN',
                    'qCom' => 2.0,
                    'vUnCom' => 4500.00,
                    'vProd' => 9000.00,
                    'pICMS' => 12.00,
                    'pIPI' => 10.00,
                    'vImpostos' => 900.00,
                ],
            ]
        );
        $path1245 = "nfe/{$chave1245}.xml";
        Storage::disk('local')->put($path1245, $xml1245);

        $nf1245 = NotaFiscal::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 1245],
            [
                'chave_acesso' => $chave1245,
                'serie' => '1',
                'fornecedor_id' => $fornTech->id,
                'usuario_responsavel_id' => $contabilidade->id,
                'data_emissao' => now()->subDays(4),
                'data_entrada' => now()->subDays(3),
                'modalidade_frete_id' => $freteCIF->id,
                'transportadora_id' => $transportadoraId,
                'peso' => 4.900,
                'natureza_operacao' => 'VENDA DE MERCADORIA ADQUIRIDA DE TERCEIROS',
                'valor_produtos' => 9000.00,
                'valor_desconto' => 0.00,
                'valor_impostos' => 900.00,
                'valor_frete' => 0.00,
                'valor_seguro' => 0.00,
                'taxas_adicionais' => 0.00,
                'valor_total' => 9900.00,
                'status' => 'lancada',
                'xml_path' => $path1245,
                'xml_conteudo' => $xml1245,
                'xml_hash_sha256' => hash('sha256', $xml1245, true),
                'xml_tamanho_bytes' => strlen($xml1245),
                'protocolo_autorizacao' => '135260012459871',
                'observacao' => "Recebimento físico e fiscal dos notebooks conferido 100% com a {$oc1->codigo}",
            ]
        );
        NotaFiscalItem::updateOrCreate(
            ['nota_fiscal_id' => $nf1245->id, 'numero_item_xml' => 1],
            [
                'produto_id' => $prodNotebook->id,
                'descricao' => 'Notebook Corporativo Core i7 16GB 512GB SSD',
                'quantidade' => 2,
                'unidade_id' => $unidadeUN->id,
                'unidade_comercial' => 'UN',
                'preco_unitario' => 4500.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 900.00,
                'subtotal' => 9000.00,
                'ncm' => '84713019',
                'cfop' => '1551',
                'cst' => '000',
                'ordem_compra_item_id' => $oc1Item1->id,
            ]
        );
        DB::table('nota_fiscal_ordem_compra')->updateOrInsert(
            ['nota_fiscal_id' => $nf1245->id, 'ordem_compra_id' => $oc1->id]
        );

        // NF-e 002890 (Matriz - Não Lançada / Aguardando conferência e lançamento na OC20260003)
        $chave2890 = '35261098765432000198550010000028901009876543';
        $xml2890 = $this->gerarXmlNfeReal(
            chave: $chave2890,
            numero: 2890,
            serie: '1',
            dataEmissao: now()->subDay()->format('Y-m-d\TH:i:sP'),
            naturezaOperacao: 'VENDA DE SUPRIMENTOS CORPORATIVOS',
            fornecedor: $fornAlpha,
            destinatarioCnpj: $matriz->cnpj,
            destinatarioNome: $empresa->razao_social,
            protocolo: '135260028904412',
            valorProdutos: 1400.00,
            valorImpostos: 140.00,
            valorFrete: 30.00,
            valorDesconto: 0.00,
            valorTotal: 1570.00,
            itens: [
                [
                    'nItem' => 1,
                    'codigo' => 'PRD004',
                    'descricao' => 'Papel Sulfite A4 75g Caixa com 10 Resmas (5000 Folhas)',
                    'ncm' => '48025610',
                    'cfop' => '1556',
                    'cst' => '000',
                    'uCom' => 'CX',
                    'qCom' => 5.0,
                    'vUnCom' => 280.00,
                    'vProd' => 1400.00,
                    'pICMS' => 12.00,
                    'pIPI' => 10.00,
                    'vImpostos' => 140.00,
                ],
            ]
        );
        $path2890 = "nfe/{$chave2890}.xml";
        Storage::disk('local')->put($path2890, $xml2890);

        $nf2890 = NotaFiscal::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $matriz->id, 'numero' => 2890],
            [
                'chave_acesso' => $chave2890,
                'serie' => '1',
                'fornecedor_id' => $fornAlpha->id,
                'usuario_responsavel_id' => $contabilidade->id,
                'data_emissao' => now()->subDay(),
                'data_entrada' => now(),
                'modalidade_frete_id' => $freteCIF->id,
                'transportadora_id' => $transportadoraId,
                'peso' => 121.000,
                'natureza_operacao' => 'VENDA DE SUPRIMENTOS CORPORATIVOS',
                'valor_produtos' => 1400.00,
                'valor_desconto' => 0.00,
                'valor_impostos' => 140.00,
                'valor_frete' => 30.00,
                'valor_seguro' => 0.00,
                'taxas_adicionais' => 0.00,
                'valor_total' => 1570.00,
                'status' => 'nao_lancada',
                'xml_path' => $path2890,
                'xml_conteudo' => $xml2890,
                'xml_hash_sha256' => hash('sha256', $xml2890, true),
                'xml_tamanho_bytes' => strlen($xml2890),
                'protocolo_autorizacao' => '135260028904412',
                'observacao' => "Material entregue na portaria. Vinculada à {$oc3->codigo} aguardando lançamento fiscal.",
            ]
        );
        NotaFiscalItem::updateOrCreate(
            ['nota_fiscal_id' => $nf2890->id, 'numero_item_xml' => 1],
            [
                'produto_id' => $prodPapel->id,
                'descricao' => 'Papel Sulfite A4 75g Caixa com 10 Resmas (5000 Folhas)',
                'quantidade' => 5,
                'unidade_id' => $unidadeCX->id,
                'unidade_comercial' => 'CX',
                'preco_unitario' => 280.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 140.00,
                'subtotal' => 1400.00,
                'ncm' => '48025610',
                'cfop' => '1556',
                'cst' => '000',
                'ordem_compra_item_id' => null,
            ]
        );
        DB::table('nota_fiscal_ordem_compra')->updateOrInsert(
            ['nota_fiscal_id' => $nf2890->id, 'ordem_compra_id' => $oc3->id]
        );

        // NF-e 003150 (Filial 01 - Lançada e conciliada com OC20260001 da Filial 01)
        $chave3150 = '35261098765432000198550010000031501009876544';
        $xml3150 = $this->gerarXmlNfeReal(
            chave: $chave3150,
            numero: 3150,
            serie: '1',
            dataEmissao: now()->subDays(2)->format('Y-m-d\TH:i:sP'),
            naturezaOperacao: 'VENDA DE MERCADORIA PARA USO OU CONSUMO',
            fornecedor: $fornAlpha,
            destinatarioCnpj: $filial->cnpj,
            destinatarioNome: $empresa->razao_social.' - FILIAL 01',
            protocolo: '135260031507789',
            valorProdutos: 1400.00,
            valorImpostos: 140.00,
            valorFrete: 30.00,
            valorDesconto: 0.00,
            valorTotal: 1570.00,
            itens: [
                [
                    'nItem' => 1,
                    'codigo' => 'PRD004',
                    'descricao' => 'Papel Sulfite A4 75g Caixa com 10 Resmas (5000 Folhas)',
                    'ncm' => '48025610',
                    'cfop' => '1556',
                    'cst' => '000',
                    'uCom' => 'CX',
                    'qCom' => 5.0,
                    'vUnCom' => 280.00,
                    'vProd' => 1400.00,
                    'pICMS' => 12.00,
                    'pIPI' => 10.00,
                    'vImpostos' => 140.00,
                ],
            ]
        );
        $path3150 = "nfe/{$chave3150}.xml";
        Storage::disk('local')->put($path3150, $xml3150);

        $nf3150 = NotaFiscal::updateOrCreate(
            ['empresa_id' => $empresa->id, 'estabelecimento_id' => $filial->id, 'numero' => 3150],
            [
                'chave_acesso' => $chave3150,
                'serie' => '1',
                'fornecedor_id' => $fornAlpha->id,
                'usuario_responsavel_id' => $contabilidade->id,
                'data_emissao' => now()->subDays(2),
                'data_entrada' => now()->subDay(),
                'modalidade_frete_id' => $freteCIF->id,
                'transportadora_id' => $transportadoraId,
                'peso' => 121.000,
                'natureza_operacao' => 'VENDA DE MERCADORIA PARA USO OU CONSUMO',
                'valor_produtos' => 1400.00,
                'valor_desconto' => 0.00,
                'valor_impostos' => 140.00,
                'valor_frete' => 30.00,
                'valor_seguro' => 0.00,
                'taxas_adicionais' => 0.00,
                'valor_total' => 1570.00,
                'status' => 'lancada',
                'xml_path' => $path3150,
                'xml_conteudo' => $xml3150,
                'xml_hash_sha256' => hash('sha256', $xml3150, true),
                'xml_tamanho_bytes' => strlen($xml3150),
                'protocolo_autorizacao' => '135260031507789',
                'observacao' => "Entrega conferida e escriturada na Filial 01 referente à {$ocFilial1->codigo}",
            ]
        );
        NotaFiscalItem::updateOrCreate(
            ['nota_fiscal_id' => $nf3150->id, 'numero_item_xml' => 1],
            [
                'produto_id' => $prodPapel->id,
                'descricao' => 'Papel Sulfite A4 75g Caixa com 10 Resmas (5000 Folhas)',
                'quantidade' => 5,
                'unidade_id' => $unidadeCX->id,
                'unidade_comercial' => 'CX',
                'preco_unitario' => 280.00,
                'aliquota_icms' => 12.00,
                'aliquota_ipi' => 10.00,
                'valor_impostos' => 140.00,
                'subtotal' => 1400.00,
                'ncm' => '48025610',
                'cfop' => '1556',
                'cst' => '000',
                'ordem_compra_item_id' => $ocFilial1Item->id,
            ]
        );
        DB::table('nota_fiscal_ordem_compra')->updateOrInsert(
            ['nota_fiscal_id' => $nf3150->id, 'ordem_compra_id' => $ocFilial1->id]
        );

        // 11. Sincroniza tabela numeracao_documento com os registros semeados (Matriz e Filial)
        foreach ([$matriz->id, $filial->id] as $estabId) {
            foreach (['solicitacao' => 'solicitacao_produto', 'cotacao' => 'cotacao', 'ordem_compra' => 'ordem_compra'] as $tipo => $tabela) {
                $maxNumero = (int) DB::table($tabela)
                    ->where('empresa_id', $empresa->id)
                    ->where('estabelecimento_id', $estabId)
                    ->where('exercicio', $exercicio)
                    ->max('numero');
                if ($maxNumero > 0) {
                    DB::table('numeracao_documento')->updateOrInsert(
                        [
                            'empresa_id' => $empresa->id,
                            'estabelecimento_id' => $estabId,
                            'tipo' => $tipo,
                            'exercicio' => $exercicio,
                        ],
                        ['proximo_numero' => $maxNumero + 1]
                    );
                }
            }
        }

        // 12. Histórico de Alteração (Audit Trail Real e Completo para todos os Cadastros, Documentos e Itens)
        $this->seedHistoricoCompleto(
            root: $root,
            adminEmpresa: $adminEmpresa,
            comprador: $comprador,
            gerenteCompras: $gerenteCompras,
            gerenteTI: $gerenteTI,
            contabilidade: $contabilidade,
            solicitante: $solicitante,
            departamentos: [$depTI, $depAdm, $depCompras, $depFinanceiro, $depContabil, $depOperacoes, $depRH],
            usuarios: array_values($users),
            fornecedores: [$fornTech, $fornAlpha, $fornMetal, $fornTransp, $fornTeste],
            produtos: array_values($produtos),
            solicitacoes: [$solic1, $solic2, $solic3, $solic4, $solic5, $solic6, $solicFilial1, $solicFilial2],
            cotacoes: [$cot1, $cot2, $cot3, $cotFilial1],
            ordens: [$oc1, $oc2, $oc3, $oc4, $ocFilial1],
            notas: [$nf1245, $nf2890, $nf3150],
        );

        // 13. Notificações Corporativas Reais para Todos os Perfis
        $this->seedNotificacoesCorporativas(
            matrizId: $matriz->id,
            filialId: $filial->id,
            root: $root,
            adminEmpresa: $adminEmpresa,
            comprador: $comprador,
            gerenteCompras: $gerenteCompras,
            gerenteTI: $gerenteTI,
            contabilidade: $contabilidade,
            solicitante: $solicitante,
            solic3: $solic3,
            solic4: $solic4,
            cot3: $cot3,
            oc2: $oc2,
            oc3: $oc3,
            oc4: $oc4,
            nf2890: $nf2890,
        );
    }

    private function limparRegistrosLegadosEOrfaos(Empresa $empresa, Estabelecimento $matriz, Estabelecimento $filial): void
    {
        // Remove tabela órfã de experimentos caso exista
        Schema::dropIfExists('experimentos');

        // Remove arquivos XML antigos com CNPJ legado antes de regerar os XMLs válidos
        Storage::disk('local')->delete([
            'nfe/35261098765432000110550010000028901009876543.xml',
            'nfe/35261098765432000110550010000031501009876544.xml',
        ]);

        // Unifica conta ROOT001 em root@aquisio.com caso exista duplicata root@scopi.com
        $rootAquisio = DB::table('usuario')->where('email', 'root@aquisio.com')->first();
        $rootScopi = DB::table('usuario')->where('email', 'root@scopi.com')->first();
        if ($rootAquisio && $rootScopi && $rootAquisio->id !== $rootScopi->id) {
            DB::table('configuracao_sistema')->where('atualizado_por', $rootScopi->id)->update(['atualizado_por' => $rootAquisio->id]);
            DB::table('usuario_estabelecimento')->where('usuario_id', $rootScopi->id)->delete();
            DB::table('notificacao')->where('usuario_destinatario_id', $rootScopi->id)->delete();
            DB::table('historico_alteracao')->where('usuario_responsavel_id', $rootScopi->id)->update(['usuario_responsavel_id' => $rootAquisio->id]);
            DB::table('personal_access_tokens')->where('tokenable_id', $rootScopi->id)->delete();
            DB::table('recuperacao_senha')->where('usuario_id', $rootScopi->id)->delete();
            DB::table('usuario')->where('id', $rootScopi->id)->delete();
        }

        // Remove empresas/estabelecimentos temporários de testes ("TESTE" / 00000000000999)
        $empresasTesteIds = DB::table('empresa')
            ->where('id', '!=', $empresa->id)
            ->where('cnpj', '00000000000999')
            ->pluck('id');
        if ($empresasTesteIds->isNotEmpty()) {
            DB::table('estabelecimento')->whereIn('empresa_id', $empresasTesteIds)->delete();
            DB::table('empresa')->whereIn('id', $empresasTesteIds)->delete();
        }

        // Remove usuários de teste/pessoais (mantendo intocada a conta testes.aquisio@gmail.com)
        $usuariosLixoIds = DB::table('usuario')
            ->where('email', 'like', 'marcos.%@aquisio.com.br')
            ->orWhere('email', 'like', '%@gmailcom')
            ->orWhere('matricula', 'like', 'TMP%')
            ->orWhereIn('email', [
                'comprador@aquisio.com',
                'gerente@aquisio.com',
                'solicitante@aquisio.com',
                'eleniltonfns3@gmail.com',
                'Eleniltonfns3@gmail.com',
                'eleniltonfs3@gmail.com',
            ])
            ->pluck('id');

        // Remove solicitações, cotações, ordens e notas antigas/órfãs fora da numeração limpa do seeder
        DB::table('nota_fiscal_ordem_compra')->delete();
        DB::table('nota_fiscal_item')->delete();
        DB::table('nota_fiscal')->delete();

        DB::table('ordem_compra_item')->delete();
        DB::table('ordem_compra')->delete();

        DB::table('cotacao_proposta_historico')->delete();
        DB::table('cotacao_proposta')->delete();
        DB::table('cotacao_fornecedor')->delete();
        DB::table('cotacao_item_origem')->delete();
        DB::table('cotacao_item')->delete();
        DB::table('cotacao_solicitacao_produto')->delete();
        DB::table('cotacao')->delete();

        DB::table('solicitacao_produto_item')->delete();
        DB::table('solicitacao_produto')->delete();

        if ($usuariosLixoIds->isNotEmpty()) {
            DB::table('usuario_estabelecimento')->whereIn('usuario_id', $usuariosLixoIds)->delete();
            DB::table('notificacao')->whereIn('usuario_destinatario_id', $usuariosLixoIds)->delete();
            DB::table('historico_alteracao')->whereIn('usuario_responsavel_id', $usuariosLixoIds)->delete();
            DB::table('personal_access_tokens')->whereIn('tokenable_id', $usuariosLixoIds)->delete();
            DB::table('recuperacao_senha')->whereIn('usuario_id', $usuariosLixoIds)->delete();
            DB::table('usuario')->whereIn('id', $usuariosLixoIds)->delete();
        }

        // Migra CNPJs legados dos fornecedores homologados para os CNPJs com dígito verificador válido
        $mapaCnpjsValidos = [
            '98765432000110' => '98765432000198',
            '55443322000188' => '55443322000105',
            '33221144000177' => '33221144000127',
            '11222333000144' => '11222333000181',
        ];
        foreach ($mapaCnpjsValidos as $cnpjAntigo => $cnpjValido) {
            if (! DB::table('fornecedor')->where('empresa_id', $empresa->id)->where('cnpj', $cnpjValido)->exists()) {
                DB::table('fornecedor')
                    ->where('empresa_id', $empresa->id)
                    ->where('cnpj', $cnpjAntigo)
                    ->update(['cnpj' => $cnpjValido]);
            }
            if (! DB::table('transportadora')->where('empresa_id', $empresa->id)->where('cnpj', $cnpjValido)->exists()) {
                DB::table('transportadora')
                    ->where('empresa_id', $empresa->id)
                    ->where('cnpj', $cnpjAntigo)
                    ->update(['cnpj' => $cnpjValido]);
            }
        }

        // Remove fornecedores duplicados antigos que não fazem parte dos 5 fornecedores homologados
        $cnpjsOficiais = ['12345678000195', '98765432000198', '55443322000105', '33221144000127', '11222333000181'];
        $fornAntigosIds = DB::table('fornecedor')
            ->where('empresa_id', $empresa->id)
            ->whereNotIn('cnpj', $cnpjsOficiais)
            ->pluck('id');
        if ($fornAntigosIds->isNotEmpty()) {
            DB::table('fornecedor_categoria')->whereIn('fornecedor_id', $fornAntigosIds)->delete();
            DB::table('endereco')
                ->where('enderecavel_type', Fornecedor::class)
                ->whereIn('enderecavel_id', $fornAntigosIds)
                ->delete();
            DB::table('transportadora')->whereIn('fornecedor_id', $fornAntigosIds)->delete();
            DB::table('fornecedor')->whereIn('id', $fornAntigosIds)->delete();
        }

        // Reatribui e remove categorias duplicadas por empresa ou globais com mesmo código (ex.: CAT007 Serviços Gerais vs Serviços)
        $globaisPorNome = DB::table('categoria')->whereNull('empresa_id')->pluck('id', 'nome');
        $duplicadas = DB::table('categoria')
            ->whereNotNull('empresa_id')
            ->whereIn('nome', $globaisPorNome->keys())
            ->get(['id', 'nome']);

        foreach ($duplicadas as $dup) {
            $globalId = $globaisPorNome[$dup->nome] ?? null;
            if ($globalId) {
                DB::table('produto')->where('categoria_id', $dup->id)->update(['categoria_id' => $globalId]);
                DB::table('fornecedor_categoria')->where('categoria_id', $dup->id)->delete();
                DB::table('categoria')->where('id', $dup->id)->delete();
            }
        }

        $categoriasGlobais = DB::table('categoria')->whereNull('empresa_id')->orderBy('id')->get(['id', 'codigo', 'nome']);
        $vistosPorCodigo = [];
        foreach ($categoriasGlobais as $catGlobal) {
            if (! $catGlobal->codigo) {
                continue;
            }
            if (! isset($vistosPorCodigo[$catGlobal->codigo])) {
                $vistosPorCodigo[$catGlobal->codigo] = $catGlobal->id;
            } else {
                $canonicoId = $vistosPorCodigo[$catGlobal->codigo];
                DB::table('produto')->where('categoria_id', $catGlobal->id)->update(['categoria_id' => $canonicoId]);
                DB::table('fornecedor_categoria')->where('categoria_id', $catGlobal->id)->delete();
                DB::table('categoria')->where('id', $catGlobal->id)->delete();
            }
        }
    }

    private function seedGovernancaSaas(Empresa $empresa, Estabelecimento $matriz, Estabelecimento $filial): ClienteSaas
    {
        $clienteSaas = ClienteSaas::withTrashed()->firstOrNew(['documento' => '00000000000191']);
        if ($clienteSaas->trashed()) {
            $clienteSaas->restore();
        }
        $clienteSaas->fill([
            'tipo_pessoa' => 'PJ',
            'documento' => '00000000000191',
            'razao_social' => 'AQUISIO TECNOLOGIA E GESTAO DE SUPRIMENTOS LTDA',
            'nome_fantasia' => 'Grupo AQUISIO Corporativo',
            'email' => 'governanca@aquisio.com',
            'telefone' => '1130034000',
            'status' => ClienteSaasStatus::Ativo,
            'plano' => PlanoSaas::Enterprise,
            'observacoes' => 'Contrato corporativo Enterprise multi-estabelecimento com integração SEFAZ NF-e e Portal do Fornecedor.',
            'max_empresas' => 5,
            'max_matrizes' => 5,
            'max_filiais' => 20,
            'max_usuarios' => 100,
        ]);
        $clienteSaas->save();

        ClienteSaasContato::updateOrCreate(
            ['cliente_saas_id' => $clienteSaas->id, 'email' => 'diretoria@aquisio.com'],
            [
                'nome' => 'Ana Beatriz Lima',
                'cargo' => 'Diretora de Operações e Suprimentos',
                'telefone' => '11987654326',
                'principal' => true,
                'status' => true,
            ]
        );

        ClienteSaasContato::updateOrCreate(
            ['cliente_saas_id' => $clienteSaas->id, 'email' => 'financeiro.corp@aquisio.com'],
            [
                'nome' => 'Juliana Costa',
                'cargo' => 'Coordenadora Fiscal e Contábil',
                'telefone' => '11987654324',
                'principal' => false,
                'status' => true,
            ]
        );

        ClienteSaasFaturamento::updateOrCreate(
            ['cliente_saas_id' => $clienteSaas->id],
            [
                'tipo_pessoa' => 'PJ',
                'documento' => '00000000000191',
                'razao_social' => 'AQUISIO TECNOLOGIA E GESTAO DE SUPRIMENTOS LTDA',
                'nome_fantasia' => 'Grupo AQUISIO Corporativo',
                'email' => 'faturamento@aquisio.com',
                'inscricao_municipal' => '4589201-8',
                'observacoes' => 'Emissão de NFS-e no dia 05 de cada mês com vencimento para 30 dias.',
            ]
        );

        Endereco::updateOrCreate(
            ['enderecavel_type' => ClienteSaas::class, 'enderecavel_id' => $clienteSaas->id],
            [
                'pais' => 'Brasil',
                'cep' => '01310100',
                'logradouro' => 'Avenida Paulista',
                'numero' => '1578',
                'complemento' => 'Andar 18 — Edifício Corporativo',
                'bairro' => 'Bela Vista',
                'cidade' => 'São Paulo',
                'estado' => 'SP',
            ]
        );

        $empresa->forceFill(['cliente_saas_id' => $clienteSaas->id])->save();

        Endereco::updateOrCreate(
            ['enderecavel_type' => Estabelecimento::class, 'enderecavel_id' => $matriz->id],
            [
                'pais' => 'Brasil',
                'cep' => '01310100',
                'logradouro' => 'Avenida Paulista',
                'numero' => '1578',
                'complemento' => 'Andar 18 — Sede Matriz',
                'bairro' => 'Bela Vista',
                'cidade' => 'São Paulo',
                'estado' => 'SP',
            ]
        );

        if ($filial->id !== $matriz->id) {
            Endereco::updateOrCreate(
                ['enderecavel_type' => Estabelecimento::class, 'enderecavel_id' => $filial->id],
                [
                    'pais' => 'Brasil',
                    'cep' => '13015904',
                    'logradouro' => 'Avenida Norte-Sul',
                    'numero' => '2500',
                    'complemento' => 'Bloco Operacional B — Filial 01',
                    'bairro' => 'Cambuí',
                    'cidade' => 'Campinas',
                    'estado' => 'SP',
                ]
            );
        }

        // Configurações globais do sistema (Console Superadmin)
        $rootId = Usuario::whereIn('email', ['root@scopi.com', 'root@aquisio.com'])->value('id');
        $configs = [
            [
                'chave' => 'app.ambiente_operacional',
                'valor' => ['modo' => 'producao', 'versao_erp' => '2026.11', 'multi_estabelecimento' => true],
                'descricao' => 'Parâmetros gerais de operação multi-tenant do SCOPI AQUISIO',
            ],
            [
                'chave' => 'security.politica_acesso',
                'valor' => ['senha_min_caracteres' => 12, 'bloqueio_tentativas' => 5, 'expiracao_token_minutos' => 60],
                'descricao' => 'Política corporativa de autenticação, bloqueio e expiração de sessão',
            ],
            [
                'chave' => 'features.portal_fornecedor',
                'valor' => ['habilitado' => true, 'validade_convite_dias' => 15, 'exigir_confirmacao_cnpj' => true],
                'descricao' => 'Regras de envio e resposta de propostas no Portal Público do Fornecedor',
            ],
            [
                'chave' => 'integrations.sefaz_nfe',
                'valor' => ['validar_chave_44_digitos' => true, 'armazenamento_xml' => 'local_encrypted', 'tolerancia_divergencia_centavos' => 1],
                'descricao' => 'Parâmetros de validação e conciliação física/fiscal na importação de XML NF-e',
            ],
        ];

        foreach ($configs as $cfg) {
            ConfiguracaoSistema::updateOrCreate(
                ['chave' => $cfg['chave']],
                [
                    'valor' => $cfg['valor'],
                    'descricao' => $cfg['descricao'],
                    'atualizado_em' => now(),
                    'atualizado_por' => $rootId,
                ]
            );
        }

        return $clienteSaas;
    }

    /**
     * Gera um XML de NF-e 4.00 completo e compatível com o NFeXmlParser para gravação em disco e download.
     */
    private function gerarXmlNfeReal(
        string $chave,
        int $numero,
        string $serie,
        string $dataEmissao,
        string $naturezaOperacao,
        Fornecedor $fornecedor,
        string $destinatarioCnpj,
        string $destinatarioNome,
        string $protocolo,
        float $valorProdutos,
        float $valorImpostos,
        float $valorFrete,
        float $valorDesconto,
        float $valorTotal,
        array $itens,
    ): string {
        $vProd = number_format($valorProdutos, 2, '.', '');
        $vImp = number_format($valorImpostos, 2, '.', '');
        $vFrete = number_format($valorFrete, 2, '.', '');
        $vDesc = number_format($valorDesconto, 2, '.', '');
        $vNF = number_format($valorTotal, 2, '.', '');
        $emitCnpj = preg_replace('/\D/', '', (string) $fornecedor->cnpj);
        $emitNome = htmlspecialchars($fornecedor->razao_social, ENT_XML1);
        $emitFant = htmlspecialchars((string) ($fornecedor->nome_fantasia ?: $fornecedor->razao_social), ENT_XML1);
        $destCnpj = preg_replace('/\D/', '', $destinatarioCnpj);
        $destNome = htmlspecialchars($destinatarioNome, ENT_XML1);
        $natOp = htmlspecialchars($naturezaOperacao, ENT_XML1);

        $detXml = '';
        foreach ($itens as $it) {
            $nItem = (int) $it['nItem'];
            $cProd = htmlspecialchars((string) $it['codigo'], ENT_XML1);
            $xProd = htmlspecialchars((string) $it['descricao'], ENT_XML1);
            $ncm = (string) $it['ncm'];
            $cfop = (string) $it['cfop'];
            $cst = (string) $it['cst'];
            $uCom = htmlspecialchars((string) $it['uCom'], ENT_XML1);
            $qCom = number_format((float) $it['qCom'], 4, '.', '');
            $vUnCom = number_format((float) $it['vUnCom'], 4, '.', '');
            $vProdItem = number_format((float) $it['vProd'], 2, '.', '');
            $pICMS = number_format((float) $it['pICMS'], 2, '.', '');
            $pIPI = number_format((float) $it['pIPI'], 2, '.', '');
            $vIpiItem = number_format((float) $it['vImpostos'], 2, '.', '');

            $detXml .= "<det nItem=\"{$nItem}\">"
                ."<prod><cProd>{$cProd}</cProd><xProd>{$xProd}</xProd><NCM>{$ncm}</NCM><CFOP>{$cfop}</CFOP><uCom>{$uCom}</uCom><qCom>{$qCom}</qCom><vUnCom>{$vUnCom}</vUnCom><vProd>{$vProdItem}</vProd></prod>"
                ."<imposto><ICMS><ICMS00><orig>0</orig><CST>{$cst}</CST><pICMS>{$pICMS}</pICMS><vICMS>0.00</vICMS></ICMS00></ICMS><IPI><IPITrib><CST>50</CST><pIPI>{$pIPI}</pIPI><vIPI>{$vIpiItem}</vIPI></IPITrib></IPI></imposto>"
                .'</det>';
        }

        return '<?xml version="1.0" encoding="UTF-8"?>'
            .'<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">'
            .'<NFe><infNFe Id="NFe'.$chave.'" versao="4.00">'
            ."<ide><cUF>35</cUF><natOp>{$natOp}</natOp><mod>55</mod><serie>{$serie}</serie><nNF>{$numero}</nNF><dhEmi>{$dataEmissao}</dhEmi><tpNF>1</tpNF><idDest>1</idDest><tpImp>1</tpImp><tpEmis>1</tpEmis><finNFe>1</finNFe><indFinal>1</indFinal><indPres>1</indPres></ide>"
            ."<emit><CNPJ>{$emitCnpj}</CNPJ><xNome>{$emitNome}</xNome><xFant>{$emitFant}</xFant><IE>{$fornecedor->inscricao_estadual}</IE><CRT>3</CRT></emit>"
            ."<dest><CNPJ>{$destCnpj}</CNPJ><xNome>{$destNome}</xNome><indIEDest>1</indIEDest></dest>"
            .$detXml
            ."<total><ICMSTot><vBC>{$vProd}</vBC><vICMS>0.00</vICMS><vST>0.00</vST><vProd>{$vProd}</vProd><vFrete>{$vFrete}</vFrete><vSeg>0.00</vSeg><vDesc>{$vDesc}</vDesc><vIPI>{$vImp}</vIPI><vPIS>0.00</vPIS><vCOFINS>0.00</vCOFINS><vOutro>0.00</vOutro><vNF>{$vNF}</vNF></ICMSTot></total>"
            .'</infNFe></NFe>'
            ."<protNFe versao=\"4.00\"><infProt><tpAmb>1</tpAmb><chNFe>{$chave}</chNFe><dhRecbto>{$dataEmissao}</dhRecbto><nProt>{$protocolo}</nProt><cStat>100</cStat><xMotivo>Autorizado o uso da NF-e</xMotivo></infProt></protNFe>"
            .'</nfeProc>';
    }

    private function seedHistoricoCompleto(
        Usuario $root,
        Usuario $adminEmpresa,
        Usuario $comprador,
        Usuario $gerenteCompras,
        Usuario $gerenteTI,
        Usuario $contabilidade,
        Usuario $solicitante,
        array $departamentos,
        array $usuarios,
        array $fornecedores,
        array $produtos,
        array $solicitacoes,
        array $cotacoes,
        array $ordens,
        array $notas,
    ): void {
        DB::table('historico_alteracao')->delete();

        $eventos = [];
        $push = function (
            string $entidade,
            int $entidadeId,
            int $usuarioId,
            string $evento,
            string $campo,
            ?string $anterior,
            ?string $atual,
            string $acao,
            $dataHora,
        ) use (&$eventos): void {
            $eventos[] = [
                'entidade' => $entidade,
                'entidade_id' => $entidadeId,
                'usuario_responsavel_id' => $usuarioId,
                'evento' => $evento,
                'campo_alterado' => $campo,
                'valor_anterior' => $anterior,
                'valor_atual' => $atual,
                'detalhes' => json_encode(['acao' => $acao, 'campo' => $campo], JSON_UNESCAPED_UNICODE),
                'data_hora' => $dataHora,
            ];
        };

        // 1. Histórico de Departamentos
        foreach ($departamentos as $dep) {
            $push('departamento', $dep->id, $adminEmpresa->id, 'criacao', 'codigo', '—', $dep->codigo, "Cadastro inicial do departamento {$dep->codigo} - {$dep->nome}", now()->subDays(30));
        }

        // 2. Histórico de Usuários
        foreach ($usuarios as $u) {
            $push('usuario', $u->id, $adminEmpresa->id, 'criacao', 'matricula', '—', (string) $u->matricula, "Cadastro corporativo do usuário {$u->matricula} - {$u->nome} ({$u->perfil})", now()->subDays(28));
        }
        $push('usuario', $root->id, $root->id, 'criacao', 'matricula', '—', 'ROOT001', 'Provisionamento da conta superadministradora global ROOT001', now()->subDays(35));

        // 3. Histórico de Categorias, Unidades e Condições
        foreach (Categoria::all() as $cat) {
            $push('categoria', $cat->id, $adminEmpresa->id, 'criacao', 'codigo', '—', (string) $cat->codigo, "Homologação da categoria {$cat->codigo} - {$cat->nome}", now()->subDays(29));
        }
        foreach (UnidadeMedida::all() as $um) {
            $push('unidade_medida', $um->id, $adminEmpresa->id, 'criacao', 'codigo', '—', (string) $um->codigo, "Cadastro da unidade de medida {$um->codigo} ({$um->sigla})", now()->subDays(29));
        }
        foreach (CondicaoPagamento::all() as $cp) {
            $push('condicao_pagamento', $cp->id, $adminEmpresa->id, 'criacao', 'codigo', '—', (string) $cp->codigo, "Cadastro da condição comercial {$cp->codigo} - {$cp->descricao}", now()->subDays(29));
        }

        // 4. Histórico de Fornecedores
        foreach ($fornecedores as $f) {
            $push('fornecedor', $f->id, $comprador->id, 'criacao', 'codigo', '—', (string) $f->codigo, "Homologação cadastral e fiscal do fornecedor {$f->codigo} - {$f->razao_social}", now()->subDays(25));
            $push('fornecedor', $f->id, $comprador->id, 'edicao', 'inscricao_estadual', 'Isento', (string) $f->inscricao_estadual, 'Validação de Inscrição Estadual e consulta cadastral SEFAZ', now()->subDays(24));
        }

        // 5. Histórico de Produtos
        foreach ($produtos as $p) {
            $push('produto', $p->id, $comprador->id, 'criacao', 'codigo', '—', (string) $p->codigo, "Cadastro técnico do item {$p->codigo} - {$p->nome}", now()->subDays(22));
            $push('produto', $p->id, $contabilidade->id, 'edicao', 'ncm', '00000000', (string) $p->ncm, "Revisão de classificação fiscal NCM {$p->ncm} e parâmetros CFOP/CST", now()->subDays(21));
        }

        // 6. Histórico de Solicitações e seus Itens
        foreach ($solicitacoes as $sol) {
            $push('solicitacao_produto', $sol->id, $sol->usuario_solicitante_id, 'criacao', 'numero', '—', $sol->codigo, "Abertura da solicitação de compra {$sol->codigo}", now()->subDays(14));
            if ($sol->status !== 'aberto') {
                $push('solicitacao_produto', $sol->id, $sol->gerente_responsavel_id ?: $gerenteCompras->id, 'edicao', 'status', 'aberto', 'autorizado', "Autorização gerencial da solicitação {$sol->codigo} para atendimento pelo setor de compras", $sol->data_autorizacao ?: now()->subDays(10));
            }
            if (in_array($sol->status, ['em_cotacao', 'concluido'], true)) {
                $push('solicitacao_produto', $sol->id, $comprador->id, 'edicao', 'status', 'autorizado', $sol->status, "Atualização automática de estágio da solicitação {$sol->codigo} no fluxo de suprimentos", now()->subDays(8));
            }
            foreach ($sol->itens as $itemSol) {
                $push('solicitacao_produto_item', $itemSol->id, $sol->usuario_solicitante_id, 'criacao', 'quantidade', '0', (string) (float) $itemSol->quantidade, "Inclusão do item na solicitação {$sol->codigo}", now()->subDays(14));
            }
        }

        // 7. Histórico de Cotações e seus Itens
        foreach ($cotacoes as $cot) {
            $push('cotacao', $cot->id, $cot->comprador_responsavel_id, 'criacao', 'numero', '—', $cot->codigo, "Abertura do processo de cotação {$cot->codigo} a partir das requisições aprovadas", $cot->data_abertura ?: now()->subDays(10));
            $push('cotacao', $cot->id, $cot->comprador_responsavel_id, 'edicao', 'observacao', 'Aguardando envio de convites', (string) $cot->observacao, "Disparo de convites criptografados e recepção de propostas comerciais na {$cot->codigo}", now()->subDays(7));
            if ($cot->status === 'concluido') {
                $push('cotacao', $cot->id, $cot->comprador_responsavel_id, 'edicao', 'status', 'aberto', 'concluido', "Homologação do mapa comparativo de preços e encerramento da cotação {$cot->codigo}", $cot->data_encerramento ?: now()->subDays(6));
            }
            foreach ($cot->itens as $itemCot) {
                $push('cotacao_item', $itemCot->id, $cot->comprador_responsavel_id, 'criacao', 'quantidade_solicitada', '0', (string) (float) $itemCot->quantidade_solicitada, "Importação do item para o mapa da cotação {$cot->codigo}", $cot->data_abertura ?: now()->subDays(10));
            }
        }

        // 8. Histórico de Ordens de Compra e seus Itens
        foreach ($ordens as $oc) {
            $push('ordem_compra', $oc->id, $oc->comprador_responsavel_id, 'criacao', 'numero', '—', $oc->codigo, "Emissão da Ordem de Compra {$oc->codigo}", $oc->data_emissao ?: now()->subDays(7));
            if ($oc->status !== 'aberto') {
                $push('ordem_compra', $oc->id, $oc->aprovador_id ?: $gerenteCompras->id, 'edicao', 'status', 'aberto', 'autorizado', "Aprovação financeira e liberação de alçada da Ordem de Compra {$oc->codigo}", $oc->data_autorizacao ?: now()->subDays(6));
            }
            if ($oc->aceite_fornecedor) {
                $push('ordem_compra', $oc->id, $oc->comprador_responsavel_id, 'edicao', 'aceite_fornecedor', '0', '1', "Confirmação de aceite comercial e agendamento de entrega pelo fornecedor na {$oc->codigo}", $oc->data_aceite_fornecedor ?: now()->subDays(5));
            }
            if ($oc->status === 'concluido') {
                $push('ordem_compra', $oc->id, $contabilidade->id, 'edicao', 'status', 'autorizado', 'concluido', "Atendimento integral confirmado após lançamento e conciliação da NF-e vinculada à {$oc->codigo}", now()->subDays(3));
            }
            foreach ($oc->itens as $itemOc) {
                $push('ordem_compra_item', $itemOc->id, $oc->comprador_responsavel_id, 'criacao', 'preco_unitario', '0', (string) (float) $itemOc->preco_unitario, "Inclusão e precificação do item na Ordem de Compra {$oc->codigo}", $oc->data_emissao ?: now()->subDays(7));
                if ($itemOc->status === 'atendido') {
                    $push('ordem_compra_item', $itemOc->id, $contabilidade->id, 'edicao', 'status', 'pendente', 'atendido', 'Liquidação de saldo do item após conferência física/fiscal de entrada', now()->subDays(3));
                }
            }
        }

        // 9. Histórico de Notas Fiscais e seus Itens
        foreach ($notas as $nf) {
            $numFormatado = str_pad((string) $nf->numero, 6, '0', STR_PAD_LEFT);
            $push('nota_fiscal', $nf->id, $contabilidade->id, 'criacao', 'numero', '—', $numFormatado, "Importação e validação estrutural do arquivo XML da NF-e {$numFormatado} (Protocolo {$nf->protocolo_autorizacao})", $nf->data_emissao ?: now()->subDays(4));
            if ($nf->status === 'lancada') {
                $push('nota_fiscal', $nf->id, $contabilidade->id, 'edicao', 'status', 'nao_lancada', 'lancada', 'Conferência física/fiscal concluída e lançamento definitivo dos itens contra a Ordem de Compra', $nf->data_entrada ?: now()->subDays(3));
            }
            foreach ($nf->itens as $itemNf) {
                $push('nota_fiscal_item', $itemNf->id, $contabilidade->id, 'criacao', 'subtotal', '0', (string) (float) $itemNf->subtotal, "Extração do item {$itemNf->numero_item_xml} do XML da NF-e {$numFormatado}", $nf->data_emissao ?: now()->subDays(4));
                if ($itemNf->ordem_compra_item_id) {
                    $push('nota_fiscal_item', $itemNf->id, $contabilidade->id, 'edicao', 'ordem_compra_item_id', 'Não vinculado', (string) $itemNf->ordem_compra_item_id, "Conciliação e lançamento do item da NF-e {$numFormatado} no item {$itemNf->ordem_compra_item_id} da Ordem de Compra", $nf->data_entrada ?: now()->subDays(3));
                }
            }
        }

        foreach (array_chunk($eventos, 50) as $lote) {
            DB::table('historico_alteracao')->insert($lote);
        }
    }

    private function seedNotificacoesCorporativas(
        int $matrizId,
        int $filialId,
        Usuario $root,
        Usuario $adminEmpresa,
        Usuario $comprador,
        Usuario $gerenteCompras,
        Usuario $gerenteTI,
        Usuario $contabilidade,
        Usuario $solicitante,
        SolicitacaoProduto $solic3,
        SolicitacaoProduto $solic4,
        Cotacao $cot3,
        OrdemCompra $oc2,
        OrdemCompra $oc3,
        OrdemCompra $oc4,
        NotaFiscal $nf2890,
    ): void {
        DB::table('notificacao')->delete();

        $destinatariosGestao = array_unique([$root->id, $adminEmpresa->id, $gerenteCompras->id, $comprador->id]);
        $notificacoes = [];

        foreach ($destinatariosGestao as $uid) {
            $notificacoes[] = [
                'usuario_destinatario_id' => $uid,
                'estabelecimento_id' => $matrizId,
                'categoria' => 'solicitacao',
                'assunto' => "Solicitação {$solic3->codigo} aguardando autorização",
                'mensagem' => "Juliana Costa registrou a solicitação {$solic3->codigo} (Reposição trimestral de papel sulfite A4) e aguarda aprovação gerencial.",
                'lida' => false,
                'data_leitura' => null,
                'data' => now()->subHours(2),
            ];
            $notificacoes[] = [
                'usuario_destinatario_id' => $uid,
                'estabelecimento_id' => $matrizId,
                'categoria' => 'cotacao',
                'assunto' => "Duas propostas recebidas na cotação {$cot3->codigo}",
                'mensagem' => "Tech Sul Distribuidora e Alpha Papelaria já enviaram propostas comerciais para a cotação {$cot3->codigo}. Falta apenas 1 convidado.",
                'lida' => false,
                'data_leitura' => null,
                'data' => now()->subHours(4),
            ];
            $notificacoes[] = [
                'usuario_destinatario_id' => $uid,
                'estabelecimento_id' => $matrizId,
                'categoria' => 'ordem',
                'assunto' => "Ordem de Compra {$oc4->codigo} aguardando autorização",
                'mensagem' => "A Ordem de Compra {$oc4->codigo} (R$ 3.915,00 — MetalBrasil Equipamentos) foi emitida e aguarda liberação de alçada.",
                'lida' => false,
                'data_leitura' => null,
                'data' => now()->subHours(5),
            ];
            $notificacoes[] = [
                'usuario_destinatario_id' => $uid,
                'estabelecimento_id' => $matrizId,
                'categoria' => 'nota',
                'assunto' => 'NF-e 002890/1 aguardando lançamento fiscal',
                'mensagem' => "A NF-e 002890/1 de Alpha Papelaria Corporativa (R$ 1.570,00) referente à {$oc3->codigo} foi recebida e aguarda lançamento dos itens.",
                'lida' => false,
                'data_leitura' => null,
                'data' => now()->subHours(7),
            ];
            $notificacoes[] = [
                'usuario_destinatario_id' => $uid,
                'estabelecimento_id' => $matrizId,
                'categoria' => 'alerta',
                'assunto' => "Aceite confirmado pelo fornecedor na {$oc2->codigo}",
                'mensagem' => "Tech Sul Distribuidora confirmou o aceite da {$oc2->codigo} (R$ 5.022,00) com entrega via Expresso Rápido (FOR004).",
                'lida' => true,
                'data_leitura' => now()->subHours(10),
                'data' => now()->subHours(16),
            ];
        }

        // Notificações específicas para Gerente de TI, Contabilidade e Solicitante da Filial
        $notificacoes[] = [
            'usuario_destinatario_id' => $gerenteTI->id,
            'estabelecimento_id' => $matrizId,
            'categoria' => 'solicitacao',
            'assunto' => "Solicitação {$solic4->codigo} aberta pela equipe de TI",
            'mensagem' => "Fernando Dias abriu a solicitação {$solic4->codigo} (Cadeiras ergonômicas NR17) vinculada ao departamento de TI.",
            'lida' => false,
            'data_leitura' => null,
            'data' => now()->subHours(3),
        ];

        $notificacoes[] = [
            'usuario_destinatario_id' => $contabilidade->id,
            'estabelecimento_id' => $matrizId,
            'categoria' => 'nota',
            'assunto' => "Conferência pendente: NF-e 002890 ({$oc3->codigo})",
            'mensagem' => "O XML da NF-e 002890 (Chave {$nf2890->chave_acesso}) está disponível para conciliação automática com a {$oc3->codigo}.",
            'lida' => false,
            'data_leitura' => null,
            'data' => now()->subHours(1),
        ];

        $notificacoes[] = [
            'usuario_destinatario_id' => $solicitante->id,
            'estabelecimento_id' => $filialId,
            'categoria' => 'solicitacao',
            'assunto' => 'Entrega concluída na Filial 01 (NF-e 003150)',
            'mensagem' => 'Os itens da sua solicitação SOL20260001 na Filial 01 foram entregues e escriturados com sucesso.',
            'lida' => true,
            'data_leitura' => now()->subHours(12),
            'data' => now()->subDay(),
        ];

        foreach ($notificacoes as $n) {
            Notificacao::create($n);
        }
    }
}

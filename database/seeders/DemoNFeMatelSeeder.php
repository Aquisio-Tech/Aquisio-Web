<?php

namespace Database\Seeders;

use App\Models\Categoria;
use App\Models\CondicaoPagamento;
use App\Models\Cotacao;
use App\Models\CotacaoFornecedor;
use App\Models\CotacaoItem;
use App\Models\CotacaoProposta;
use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Fornecedor;
use App\Models\OrdemCompra;
use App\Models\OrdemCompraItem;
use App\Models\Produto;
use App\Models\ProdutoUnidade;
use App\Models\SolicitacaoProduto;
use App\Models\SolicitacaoProdutoItem;
use App\Models\UnidadeMedida;
use App\Models\Usuario;
use App\Support\CodigoPadrao;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DemoNFeMatelSeeder extends Seeder
{
    /**
     * Popula de forma idempotente a cadeia completa (Fornecedor MATEL, Produto,
     * Solicitação, Cotação e Ordem de Compra) para importação da NF-e 4112.
     */
    public function run(): void
    {
        $empresa = Empresa::query()->where('status', true)->orderBy('id')->first();
        if (! $empresa) {
            return;
        }

        $estabelecimento = Estabelecimento::query()
            ->where('empresa_id', $empresa->id)
            ->where('status', true)
            ->orderByDesc('matriz')
            ->orderBy('id')
            ->first();

        if (! $estabelecimento) {
            return;
        }

        $categoria = Categoria::query()->where('status', true)->orderBy('id')->first();
        $unidade = UnidadeMedida::query()->where('sigla', 'UN')->first()
            ?? UnidadeMedida::query()->where('status', true)->orderBy('id')->first();
        $condicao = CondicaoPagamento::query()->where('status', true)->orderBy('id')->first();
        $departamento = Departamento::query()->where('status', true)->orderBy('id')->first();
        $solicitante = Usuario::query()->where('empresa_id', $empresa->id)->where('status', true)->orderBy('id')->first();

        if (! $categoria || ! $unidade || ! $condicao || ! $departamento || ! $solicitante) {
            return;
        }

        $gerente = Usuario::query()
            ->where('empresa_id', $empresa->id)
            ->whereIn('perfil', ['gerente', 'administrador', 'superadmin'])
            ->where('status', true)
            ->first() ?? $solicitante;

        $comprador = Usuario::query()
            ->where('empresa_id', $empresa->id)
            ->where('perfil', 'comprador')
            ->where('status', true)
            ->first() ?? $gerente;

        DB::transaction(function () use (
            $empresa,
            $estabelecimento,
            $categoria,
            $unidade,
            $condicao,
            $departamento,
            $solicitante,
            $gerente,
            $comprador
        ): void {
            $empresaId = (int) $empresa->id;
            $estabelecimentoId = (int) $estabelecimento->id;
            $exercicio = 2026;

            $fornecedor = Fornecedor::query()
                ->where('empresa_id', $empresaId)
                ->where('cnpj', '30487259000170')
                ->first();

            if (! $fornecedor) {
                $fornecedor = Fornecedor::create([
                    'empresa_id' => $empresaId,
                    'codigo' => CodigoPadrao::proximoSequencial('fornecedor', 'codigo', 'FOR', $empresaId),
                    'tipo_documento' => 'cnpj',
                    'razao_social' => 'MATEL COMERCIO AGRO E INDUSTRIA LTDA',
                    'nome_fantasia' => 'MATEL SOLUCOES AGRO E INDUSTRIA',
                    'cnpj' => '30487259000170',
                    'inscricao_estadual' => '0031953830021',
                    'telefone' => '34998667890',
                    'email' => 'testes.aquisio@gmail.com',
                    'status' => true,
                ]);
                $fornecedor->salvarEndereco([
                    'cep' => '38414531',
                    'logradouro' => 'AVENIDA JOSE FONSECA E SILVA',
                    'numero' => '4041',
                    'bairro' => 'JARDIM EUROPA',
                    'cidade' => 'UBERLANDIA',
                    'estado' => 'MG',
                    'pais' => 'Brasil',
                ]);
                $fornecedor->categorias()->sync([$categoria->id]);
            }

            $produto = Produto::query()
                ->where('empresa_id', $empresaId)
                ->where('ncm', '85168010')
                ->first();

            if (! $produto) {
                $produto = Produto::create([
                    'empresa_id' => $empresaId,
                    'codigo' => CodigoPadrao::proximoSequencial('produto', 'codigo', 'PRD', $empresaId),
                    'nome' => 'Resistência Elétrica Aquecedor 10KW 220V',
                    'descricao' => 'Resistência elétrica para aquecedor industrial 10KW 220V (Cód. fabricante 2057955395505)',
                    'categoria_id' => $categoria->id,
                    'ncm' => '85168010',
                    'status' => true,
                ]);
            }

            ProdutoUnidade::updateOrCreate(
                ['produto_id' => $produto->id, 'unidade_medida_id' => $unidade->id],
                ['fator_conversao' => 1, 'principal' => true]
            );

            $jaExisteOc = OrdemCompra::query()
                ->where('empresa_id', $empresaId)
                ->where('fornecedor_id', $fornecedor->id)
                ->where('observacao', 'like', '%Pedido 145101%')
                ->exists();

            if ($jaExisteOc) {
                return;
            }

            $nextSol = ((int) SolicitacaoProduto::query()
                ->where('empresa_id', $empresaId)
                ->where('exercicio', $exercicio)
                ->max('numero')) + 1;

            $solicitacao = SolicitacaoProduto::create([
                'empresa_id' => $empresaId,
                'estabelecimento_id' => $estabelecimentoId,
                'exercicio' => $exercicio,
                'numero' => $nextSol,
                'codigo' => CodigoPadrao::documento('SOL', $nextSol, $exercicio),
                'departamento_solicitante_id' => $departamento->id,
                'usuario_solicitante_id' => $solicitante->id,
                'gerente_responsavel_id' => $gerente->id,
                'data_necessidade' => '2026-12-05',
                'data_autorizacao' => '2026-11-26',
                'justificativa' => 'Substituição de resistência elétrica queimada no aquecedor industrial 10KW 220V.',
                'status' => 'concluido',
            ]);

            $solItem = SolicitacaoProdutoItem::create([
                'solicitacao_produto_id' => $solicitacao->id,
                'produto_id' => $produto->id,
                'quantidade' => 1,
                'especificacao' => '10KW 220V NCM 85168010',
            ]);

            $nextCot = ((int) Cotacao::query()
                ->where('empresa_id', $empresaId)
                ->where('exercicio', $exercicio)
                ->max('numero')) + 1;

            $cotacao = Cotacao::create([
                'empresa_id' => $empresaId,
                'estabelecimento_id' => $estabelecimentoId,
                'exercicio' => $exercicio,
                'numero' => $nextCot,
                'codigo' => CodigoPadrao::documento('COT', $nextCot, $exercicio),
                'comprador_responsavel_id' => $comprador->id,
                'solicitacao_produto_id' => $solicitacao->id,
                'data_abertura' => '2026-11-27',
                'data_encerramento' => '2026-11-28',
                'status' => 'concluido',
                'observacao' => 'Cotação para aquisição de resistência elétrica 10KW 220V.',
            ]);

            $cotItem = CotacaoItem::create([
                'cotacao_id' => $cotacao->id,
                'produto_id' => $produto->id,
                'solicitacao_produto_item_id' => $solItem->id,
                'quantidade_solicitada' => 1,
            ]);

            $cotForn = CotacaoFornecedor::create([
                'cotacao_id' => $cotacao->id,
                'fornecedor_id' => $fornecedor->id,
                'token_acesso_hash' => bin2hex(random_bytes(16)),
                'status_convite' => 'respondido',
                'data_envio' => '2026-11-27 09:00:00',
                'data_resposta' => '2026-11-27 14:30:00',
                'numero_envios' => 1,
            ]);

            CotacaoProposta::create([
                'cotacao_fornecedor_id' => $cotForn->id,
                'cotacao_item_id' => $cotItem->id,
                'quantidade_disponivel' => 1,
                'disponivel' => true,
                'preco_unitario' => 359.00,
                'condicao_pagamento_ofertada_id' => $condicao->id,
                'prazo_entrega' => 2,
                'vencedora' => true,
                'observacao' => 'Pedido 145101 — Pagamento via Depósito TED.',
            ]);

            $nextOc = ((int) OrdemCompra::query()
                ->where('empresa_id', $empresaId)
                ->where('exercicio', $exercicio)
                ->max('numero')) + 1;

            $oc = OrdemCompra::create([
                'empresa_id' => $empresaId,
                'estabelecimento_id' => $estabelecimentoId,
                'exercicio' => $exercicio,
                'numero' => $nextOc,
                'fornecedor_id' => $fornecedor->id,
                'comprador_responsavel_id' => $comprador->id,
                'aprovador_id' => $gerente->id,
                'cotacao_id' => $cotacao->id,
                'solicitacao_produto_id' => $solicitacao->id,
                'condicao_pagamento_id' => $condicao->id,
                'prazo_entrega' => 2,
                'data_emissao' => '2026-11-28',
                'data_autorizacao' => '2026-11-28',
                'data_envio' => '2026-11-29',
                'aceite_fornecedor' => true,
                'data_aceite_fornecedor' => '2026-11-29',
                'valor_produtos' => 359.00,
                'valor_impostos' => 0,
                'valor_frete' => 0,
                'valor_total' => 359.00,
                'status' => 'enviado',
                'observacao' => 'Pedido 145101 — Pagamento via Depósito TED. Aguardando NF-e 4112.',
            ]);

            OrdemCompraItem::create([
                'ordem_compra_id' => $oc->id,
                'produto_id' => $produto->id,
                'cotacao_item_id' => $cotItem->id,
                'quantidade' => 1,
                'quantidade_recebida' => 0,
                'preco_unitario' => 359.00,
                'valor_total' => 359.00,
            ]);
        });
    }
}

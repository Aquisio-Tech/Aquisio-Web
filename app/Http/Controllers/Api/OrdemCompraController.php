<?php

namespace App\Http\Controllers\Api;

use App\Mail\OrdemCompraEmitidaMail;
use App\Models\CondicaoPagamento;
use App\Models\Cotacao;
use App\Models\Fornecedor;
use App\Models\NotaFiscalItem;
use App\Models\OrdemCompra;
use App\Models\OrdemCompraItem;
use App\Models\Produto;
use App\Models\Usuario;
use App\Services\OrdemCompraPdfService;
use App\Support\CodigoPadrao;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrdemCompraController extends BaseApiController
{
    protected function model(): string
    {
        return OrdemCompra::class;
    }

    protected function orderColumn(): string
    {
        return 'numero';
    }

    protected function indexQuery(): Builder
    {
        return $this->newQuery()->with([
            'fornecedor',
            'compradorResponsavel',
            'aprovador',
            'cotacao:id,numero,exercicio,data_abertura,criado_em',
            'cotacoes:id,numero,exercicio,data_abertura,criado_em',
            'solicitacaoProduto:id,numero,exercicio,criado_em',
            'transportadora',
            'itens.produto',
        ]);
    }

    public function pdf(int|string $id, OrdemCompraPdfService $pdfService): Response
    {
        /** @var OrdemCompra $record */
        $record = $this->findOrFailById($id);
        $this->authorizeAction('view', $record);

        return $pdfService->toHttpResponse($record, inline: false);
    }

    /**
     * Envia (ou reenvia) a Ordem de Compra autorizada/enviada por e-mail ao fornecedor com PDF em anexo.
     */
    public function enviarEmail(int|string $id): JsonResponse
    {
        /** @var OrdemCompra $record */
        $record = $this->findOrFailById($id);
        $this->authorizeAction('update', $record);

        if (! in_array($record->status, ['autorizado', 'enviado', 'parcialmente_atendido', 'concluido'], true)) {
            return response()->json([
                'message' => 'Autorize a ordem de compra antes de enviá-la por e-mail ao fornecedor.',
            ], 422);
        }

        $record->loadMissing('fornecedor');
        $email = trim((string) ($record->fornecedor?->email ?? ''));
        if ($email === '') {
            return response()->json([
                'message' => 'O fornecedor desta ordem de compra não possui e-mail cadastrado.',
            ], 422);
        }

        Mail::to($email)->send(new OrdemCompraEmitidaMail($record));

        return response()->json([
            'message' => "Ordem de compra enviada por e-mail para {$email}.",
            'email' => $email,
        ]);
    }

    protected function storeRules(): array
    {
        $context = app(EmpresaContext::class);
        $exercicio = CodigoPadrao::resolverExercicio(request()->input('exercicio'), request()->input('data_emissao'));

        return [
            'exercicio' => ['sometimes', 'nullable', 'integer', 'min:1900', 'max:2100'],
            'numero' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::unique('ordem_compra', 'numero')
                    ->where('empresa_id', $context->empresaId())
                    ->where('estabelecimento_id', $context->estabelecimentoId())
                    ->where('exercicio', $exercicio)
                    ->whereNull('deletado_em'),
            ],
            'cotacao_id' => ['nullable', 'integer', 'exists:cotacao,id'],
            'solicitacao_produto_id' => ['sometimes', 'nullable', 'integer'],
            'fornecedor_id' => ['sometimes', 'nullable', 'integer'],
            'comprador_responsavel_id' => ['sometimes', 'nullable', 'integer'],
            'aprovador_id' => ['nullable', 'integer', 'exists:usuario,id'],
            'condicao_pagamento_id' => ['sometimes', 'nullable', 'integer'],
            'modalidade_frete_id' => ['nullable', 'integer', 'exists:modalidade_frete,id'],
            'transportadora_id' => ['nullable', 'integer', 'exists:transportadora,id'],
            'prazo_entrega' => ['nullable', 'integer', 'min:0'],
            'valor_produtos' => ['sometimes', 'numeric', 'min:0'],
            'valor_impostos' => ['sometimes', 'numeric', 'min:0'],
            'valor_frete' => ['sometimes', 'numeric', 'min:0'],
            'valor_total' => ['sometimes', 'numeric', 'min:0'],
            'status' => ['sometimes', 'string', 'in:aberto,autorizado,enviado,parcialmente_atendido,concluido,cancelado'],
            'data_emissao' => ['nullable', 'date'],
            'data_autorizacao' => ['nullable', 'date'],
            'data_envio' => ['nullable', 'date'],
            'aceite_fornecedor' => ['sometimes', 'boolean'],
            'data_aceite_fornecedor' => ['nullable', 'date'],
            'observacao' => ['nullable', 'string'],
            'itens' => ['sometimes', 'nullable', 'array'],
            'itens.*.produto_id' => ['sometimes', 'nullable'],
            'itens.*.quantidade' => ['sometimes', 'nullable'],
            'itens.*.preco_unitario' => ['sometimes', 'nullable'],
            'itens.*.aliquota_icms' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'itens.*.aliquota_ipi' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'itens.*.valor_impostos' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'itens.*.cfop' => ['sometimes', 'nullable', 'string', 'max:10'],
            'itens.*.complemento' => ['sometimes', 'nullable', 'string'],
            'itens.*.data_entrega_prevista' => ['sometimes', 'nullable', 'date'],
            'itens.*.condicao_pagamento_confirmada_id' => ['nullable', 'integer', 'exists:condicao_pagamento,id'],
            'itens.*.prazo_entrega' => ['nullable', 'integer', 'min:0'],
            'itens.*.status' => ['sometimes', 'string', 'in:pendente,parcial,atendido,cancelado'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'cotacao_id' => ['sometimes', 'nullable', 'integer', 'exists:cotacao,id'],
            'solicitacao_produto_id' => ['sometimes', 'nullable', 'integer'],
            'fornecedor_id' => ['sometimes', 'nullable', 'integer'],
            'comprador_responsavel_id' => ['sometimes', 'nullable', 'integer'],
            'aprovador_id' => ['sometimes', 'nullable', 'integer', 'exists:usuario,id'],
            'condicao_pagamento_id' => ['sometimes', 'nullable', 'integer'],
            'modalidade_frete_id' => ['sometimes', 'nullable', 'integer', 'exists:modalidade_frete,id'],
            'transportadora_id' => ['sometimes', 'nullable', 'integer', 'exists:transportadora,id'],
            'prazo_entrega' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'valor_produtos' => ['sometimes', 'numeric', 'min:0'],
            'valor_impostos' => ['sometimes', 'numeric', 'min:0'],
            'valor_frete' => ['sometimes', 'numeric', 'min:0'],
            'valor_total' => ['sometimes', 'numeric', 'min:0'],
            'status' => ['sometimes', 'string', 'in:aberto,autorizado,enviado,parcialmente_atendido,concluido,cancelado'],
            'data_emissao' => ['sometimes', 'nullable', 'date'],
            'data_autorizacao' => ['sometimes', 'nullable', 'date'],
            'data_envio' => ['sometimes', 'nullable', 'date'],
            'aceite_fornecedor' => ['sometimes', 'boolean'],
            'data_aceite_fornecedor' => ['sometimes', 'nullable', 'date'],
            'observacao' => ['sometimes', 'nullable', 'string'],
            'itens' => ['sometimes', 'nullable', 'array'],
            'itens.*.produto_id' => ['sometimes', 'nullable'],
            'itens.*.quantidade' => ['sometimes', 'nullable'],
            'itens.*.preco_unitario' => ['sometimes', 'nullable'],
            'itens.*.aliquota_icms' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'itens.*.aliquota_ipi' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'itens.*.valor_impostos' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'itens.*.cfop' => ['sometimes', 'nullable', 'string', 'max:10'],
            'itens.*.complemento' => ['sometimes', 'nullable', 'string'],
            'itens.*.data_entrega_prevista' => ['sometimes', 'nullable', 'date'],
            'itens.*.condicao_pagamento_confirmada_id' => ['nullable', 'integer', 'exists:condicao_pagamento,id'],
            'itens.*.prazo_entrega' => ['nullable', 'integer', 'min:0'],
            'itens.*.status' => ['sometimes', 'string', 'in:pendente,parcial,atendido,cancelado'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->mapCodigoParaNumero(parent::prepareData($data, $isUpdate), $isUpdate);

        if (! $isUpdate) {
            $data['exercicio'] = CodigoPadrao::resolverExercicio($data['exercicio'] ?? null, $data['data_emissao'] ?? null);
            if (empty($data['numero'])) {
                $data['numero'] = $this->nextNumero('ordem_compra', (int) $data['exercicio']);
            }
        }

        $empresaId = app(EmpresaContext::class)->empresaId();

        if (! $isUpdate && empty($data['comprador_responsavel_id'])) {
            $data['comprador_responsavel_id'] = auth()->id() ?? Usuario::where('empresa_id', $empresaId)->where('status', true)->first()?->id;
        }

        if (empty($data['fornecedor_id']) && ! empty($data['fornecedor'])) {
            $forn = Fornecedor::where('empresa_id', $empresaId)
                ->where(function ($q) use ($data) {
                    $q->where('razao_social', $data['fornecedor'])
                        ->orWhere('nome_fantasia', $data['fornecedor']);
                })
                ->first();
            if ($forn) {
                $data['fornecedor_id'] = $forn->id;
            }
        }

        // Herança automática da Cotação Vencedora quando cotacao_id for informado
        if (! $isUpdate && ! empty($data['cotacao_id']) && empty($data['itens'])) {
            $cotacaoId = (int) $data['cotacao_id'];
            $cotacao = Cotacao::find($cotacaoId);
            if ($cotacao) {
                $data['solicitacao_produto_id'] = $cotacao->solicitacao_produto_id;
                $data['comprador_responsavel_id'] = $cotacao->comprador_responsavel_id;

                $propostasVencedoras = DB::table('cotacao_proposta as cp')
                    ->join('cotacao_fornecedor as cf', 'cf.id', '=', 'cp.cotacao_fornecedor_id')
                    ->join('cotacao_item as ci', 'ci.id', '=', 'cp.cotacao_item_id')
                    ->join('produto as p', 'p.id', '=', 'ci.produto_id')
                    ->where('cf.cotacao_id', $cotacaoId)
                    ->where('cp.vencedora', true)
                    ->whereNull('cp.deletado_em')
                    ->whereNull('cf.deletado_em')
                    ->whereNull('ci.deletado_em')
                    ->whereNull('p.deletado_em')
                    ->select([
                        'cf.fornecedor_id',
                        'cp.condicao_pagamento_ofertada_id',
                        'cp.prazo_entrega',
                        'cp.valor_frete',
                        'ci.produto_id',
                        'ci.quantidade_solicitada',
                        'cp.preco_unitario',
                        'cp.aliquota_icms',
                        'cp.aliquota_ipi',
                        'cp.valor_impostos',
                    ])
                    ->get();

                if ($propostasVencedoras->isNotEmpty()) {
                    $primeira = $propostasVencedoras->first();
                    $data['fornecedor_id'] = $primeira->fornecedor_id;
                    if ($primeira->condicao_pagamento_ofertada_id) {
                        $data['condicao_pagamento_id'] = $primeira->condicao_pagamento_ofertada_id;
                    }
                    if ($primeira->prazo_entrega) {
                        $data['prazo_entrega'] = $primeira->prazo_entrega;
                    }
                    if ($primeira->valor_frete && empty($data['valor_frete'])) {
                        $data['valor_frete'] = (float) $primeira->valor_frete;
                    }

                    $data['itens'] = $propostasVencedoras->map(function ($pv) {
                        return [
                            'produto_id' => $pv->produto_id,
                            'quantidade' => (float) $pv->quantidade_solicitada,
                            'preco_unitario' => (float) ($pv->preco_unitario ?? 0),
                            'aliquota_icms' => (float) ($pv->aliquota_icms ?? 0),
                            'aliquota_ipi' => (float) ($pv->aliquota_ipi ?? 0),
                            'valor_impostos' => (float) ($pv->valor_impostos ?? 0),
                            'prazo_entrega' => $pv->prazo_entrega,
                        ];
                    })->all();
                }
            }
        }

        if (! $isUpdate && empty($data['fornecedor_id'])) {
            throw ValidationException::withMessages([
                'fornecedor_id' => ['Informe um fornecedor válido para emitir a ordem de compra.'],
            ]);
        }

        if (empty($data['condicao_pagamento_id']) && ! empty($data['condicao_pagamento'])) {
            $cp = CondicaoPagamento::where('descricao', $data['condicao_pagamento'])->first();
            if ($cp) {
                $data['condicao_pagamento_id'] = $cp->id;
            }
        }
        if (! $isUpdate && empty($data['condicao_pagamento_id'])) {
            $data['condicao_pagamento_id'] = CondicaoPagamento::query()
                ->where(fn ($q) => $q->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))
                ->where('status', true)
                ->orderBy('id')
                ->value('id') ?? CondicaoPagamento::orderBy('id')->value('id');
        }

        if (isset($data['aceite_fornecedor']) && is_string($data['aceite_fornecedor'])) {
            $data['aceite_fornecedor'] = in_array(mb_strtolower(trim($data['aceite_fornecedor'])), ['aceita', 'aceito', 'true', '1'], true);
        }

        if (isset($data['itens']) && is_array($data['itens'])) {
            $data['valor_total'] = round(
                collect($data['itens'])->sum(function ($item) {
                    $q = (float) ($item['quantidade'] ?? 0);
                    $p = (float) ($item['preco_unitario'] ?? $item['precoUnitario'] ?? $item['valor_unitario'] ?? $item['valorUnitario'] ?? 0);

                    return $q * $p;
                }),
                2
            );
        }

        return $data;
    }

    protected function afterStore(Model $record, Request $request): void
    {
        if (! empty($record->cotacao_id)) {
            DB::table('ordem_compra_cotacao')->insertOrIgnore([
                'ordem_compra_id' => $record->id,
                'cotacao_id' => (int) $record->cotacao_id,
                'criado_em' => now(),
            ]);
        }
        $this->replaceItens($record, (array) $request->input('itens', []));
        parent::afterStore($record, $request);
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($request->has('itens')) {
            // Gravar itens apaga e recria todos (ids novos). Fora de "aberto", ou com
            // item já lançado em nota, isso desfaria o vínculo com a nota fiscal.
            $itemEmNota = NotaFiscalItem::query()
                ->whereIn('ordem_compra_item_id', OrdemCompraItem::where('ordem_compra_id', $record->id)->select('id'))
                ->exists();
            if ($record->status !== 'aberto' || $itemEmNota) {
                throw ValidationException::withMessages([
                    'itens' => ['Os itens só podem ser alterados com a ordem Aberta e sem itens lançados em nota fiscal.'],
                ]);
            }
            $this->replaceItens($record, (array) $request->input('itens'));
        }

        if ($record->wasChanged('status') && $record->status === 'autorizado') {
            $temItensAtivos = OrdemCompraItem::query()
                ->where('ordem_compra_id', $record->id)
                ->where('status', '!=', 'cancelado')
                ->exists();
            if (! $temItensAtivos) {
                throw ValidationException::withMessages([
                    'status' => ['Inclua ao menos um produto na ordem de compra antes de autorizá-la.'],
                ]);
            }
        }

        parent::afterUpdate($record, $request);
    }

    protected function afterDestroy(Model $record): void
    {
        OrdemCompraItem::where('ordem_compra_id', $record->id)->get()->each->delete();
    }

    protected function replaceItens(Model $record, array $itens): void
    {
        $this->syncChildrenWithModel(
            OrdemCompraItem::class,
            'ordem_compra_id',
            (int) $record->id,
            collect($itens)
                ->map(function ($item) {
                    $produtoId = $item['produto_id'] ?? null;
                    if (! $produtoId && ! empty($item['produto_nome'])) {
                        $produtoId = Produto::where('nome', $item['produto_nome'])->value('id');
                    }
                    if (! $produtoId && ! empty($item['produtoNome'])) {
                        $produtoId = Produto::where('nome', $item['produtoNome'])->value('id');
                    }

                    $qtd = (float) ($item['quantidade'] ?? 1);
                    $preco = (float) ($item['preco_unitario'] ?? $item['precoUnitario'] ?? $item['valor_unitario'] ?? $item['valorUnitario'] ?? 0);
                    $aliquotaIcms = (float) ($item['aliquota_icms'] ?? 0);
                    $aliquotaIpi = (float) ($item['aliquota_ipi'] ?? 0);
                    $valorImpostos = isset($item['valor_impostos'])
                        ? (float) $item['valor_impostos']
                        : round($qtd * $preco * (($aliquotaIcms + $aliquotaIpi) / 100), 2);

                    return [
                        'produto_id' => $produtoId ?? Produto::first()?->id ?? 1,
                        'quantidade' => $qtd,
                        'preco_unitario' => $preco,
                        'aliquota_icms' => $aliquotaIcms,
                        'aliquota_ipi' => $aliquotaIpi,
                        'valor_impostos' => $valorImpostos,
                        'cfop' => $item['cfop'] ?? null,
                        'complemento' => $item['complemento'] ?? null,
                        'data_entrega_prevista' => $item['data_entrega_prevista'] ?? null,
                        'condicao_pagamento_confirmada_id' => $item['condicao_pagamento_confirmada_id'] ?? null,
                        'prazo_entrega' => $item['prazo_entrega'] ?? null,
                        'status' => $item['status'] ?? 'pendente',
                    ];
                })
                ->all()
        );

        $valorProdutos = (float) OrdemCompraItem::where('ordem_compra_id', $record->id)
            ->sum(DB::raw('quantidade * preco_unitario'));
        $valorImpostos = (float) OrdemCompraItem::where('ordem_compra_id', $record->id)
            ->sum('valor_impostos');
        $valorFrete = (float) ($record->valor_frete ?? 0);
        $valorTotal = round($valorProdutos + $valorImpostos + $valorFrete, 2);

        $record->update([
            'valor_produtos' => $valorProdutos,
            'valor_impostos' => $valorImpostos,
            'valor_total' => $valorTotal,
        ]);
    }

    protected function loadRelations(Model $record): Model
    {
        $record->setRelation(
            'itens',
            OrdemCompraItem::with(['produto', 'condicaoPagamentoConfirmada'])->where('ordem_compra_id', $record->id)->get()
        );

        $record->load([
            'fornecedor',
            'compradorResponsavel',
            'aprovador',
            'condicaoPagamento',
            'modalidadeFrete',
            'transportadora',
            'cotacao:id,numero,exercicio,data_abertura,criado_em',
            'cotacoes:id,numero,exercicio,data_abertura,criado_em',
            'solicitacaoProduto:id,numero,exercicio,criado_em',
        ]);

        return $record;
    }
}

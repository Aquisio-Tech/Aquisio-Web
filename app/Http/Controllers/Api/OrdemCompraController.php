<?php

namespace App\Http\Controllers\Api;

use App\Models\OrdemCompra;
use App\Models\OrdemCompraItem;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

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
        return $this->newQuery()->with(['fornecedor', 'compradorResponsavel', 'aprovador']);
    }

    protected function storeRules(): array
    {
        return [
            'numero' => ['sometimes', 'nullable', 'integer', Rule::unique('ordem_compra', 'numero')->whereNull('deletado_em')],
            'cotacao_id' => ['nullable', 'integer', 'exists:cotacao,id'],
            'solicitacao_produto_id' => ['required', 'integer', 'exists:solicitacao_produto,id'],
            'fornecedor_id' => ['required', 'integer', 'exists:fornecedor,id'],
            'comprador_responsavel_id' => ['required', 'integer', 'exists:usuario,id'],
            'aprovador_id' => ['nullable', 'integer', 'exists:usuario,id'],
            'condicao_pagamento_id' => ['required', 'integer', 'exists:condicao_pagamento,id'],
            'modalidade_frete_id' => ['nullable', 'integer', 'exists:modalidade_frete,id'],
            'transportadora_id' => ['nullable', 'integer', 'exists:transportadora,id'],
            'prazo_entrega' => ['nullable', 'integer', 'min:0'],
            'valor_total' => ['sometimes', 'numeric', 'min:0'],
            'status' => ['sometimes', 'string', 'in:aberto,autorizado,enviado,parcialmente_atendido,concluido,cancelado'],
            'data_emissao' => ['nullable', 'date'],
            'data_autorizacao' => ['nullable', 'date'],
            'data_envio' => ['nullable', 'date'],
            'aceite_fornecedor' => ['sometimes', 'boolean'],
            'data_aceite_fornecedor' => ['nullable', 'date'],
            'observacao' => ['nullable', 'string'],
            'itens' => ['required', 'array', 'min:1'],
            'itens.*.produto_id' => ['required_with:itens', 'integer', 'exists:produto,id'],
            'itens.*.quantidade' => ['required_with:itens', 'numeric', 'gt:0'],
            'itens.*.preco_unitario' => ['required_with:itens', 'numeric', 'min:0'],
            'itens.*.condicao_pagamento_confirmada_id' => ['nullable', 'integer', 'exists:condicao_pagamento,id'],
            'itens.*.prazo_entrega' => ['nullable', 'integer', 'min:0'],
            'itens.*.status' => ['sometimes', 'string', 'in:pendente,parcial,atendido,cancelado'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'cotacao_id' => ['sometimes', 'nullable', 'integer', 'exists:cotacao,id'],
            'solicitacao_produto_id' => ['sometimes', 'integer', 'exists:solicitacao_produto,id'],
            'fornecedor_id' => ['sometimes', 'integer', 'exists:fornecedor,id'],
            'comprador_responsavel_id' => ['sometimes', 'integer', 'exists:usuario,id'],
            'aprovador_id' => ['sometimes', 'nullable', 'integer', 'exists:usuario,id'],
            'condicao_pagamento_id' => ['sometimes', 'integer', 'exists:condicao_pagamento,id'],
            'modalidade_frete_id' => ['sometimes', 'nullable', 'integer', 'exists:modalidade_frete,id'],
            'transportadora_id' => ['sometimes', 'nullable', 'integer', 'exists:transportadora,id'],
            'prazo_entrega' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'valor_total' => ['sometimes', 'numeric', 'min:0'],
            'status' => ['sometimes', 'string', 'in:aberto,autorizado,enviado,parcialmente_atendido,concluido,cancelado'],
            'data_emissao' => ['sometimes', 'nullable', 'date'],
            'data_autorizacao' => ['sometimes', 'nullable', 'date'],
            'data_envio' => ['sometimes', 'nullable', 'date'],
            'aceite_fornecedor' => ['sometimes', 'boolean'],
            'data_aceite_fornecedor' => ['sometimes', 'nullable', 'date'],
            'observacao' => ['sometimes', 'nullable', 'string'],
            'itens' => ['sometimes', 'array', 'min:1'],
            'itens.*.produto_id' => ['required_with:itens', 'integer', 'exists:produto,id'],
            'itens.*.quantidade' => ['required_with:itens', 'numeric', 'gt:0'],
            'itens.*.preco_unitario' => ['required_with:itens', 'numeric', 'min:0'],
            'itens.*.condicao_pagamento_confirmada_id' => ['nullable', 'integer', 'exists:condicao_pagamento,id'],
            'itens.*.prazo_entrega' => ['nullable', 'integer', 'min:0'],
            'itens.*.status' => ['sometimes', 'string', 'in:pendente,parcial,atendido,cancelado'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->mapCodigoParaNumero(parent::prepareData($data, $isUpdate), $isUpdate);

        if (! $isUpdate && empty($data['numero'])) {
            $data['numero'] = $this->nextNumero('ordem_compra');
        }

        if (isset($data['aceite_fornecedor']) && is_string($data['aceite_fornecedor'])) {
            $data['aceite_fornecedor'] = in_array(mb_strtolower(trim($data['aceite_fornecedor'])), ['aceita', 'aceito', 'true', '1'], true);
        }

        if (isset($data['itens']) && is_array($data['itens'])) {
            $data['valor_total'] = round(
                collect($data['itens'])->sum(fn ($item) => (float) ($item['quantidade'] ?? 0) * (float) ($item['preco_unitario'] ?? 0)),
                2
            );
        }

        return $data;
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $this->replaceItens($record, (array) $request->input('itens', []));
        parent::afterStore($record, $request);
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($request->has('itens')) {
            $this->replaceItens($record, (array) $request->input('itens'));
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
                ->map(fn ($item) => [
                    'produto_id' => $item['produto_id'],
                    'quantidade' => $item['quantidade'],
                    'preco_unitario' => $item['preco_unitario'],
                    'condicao_pagamento_confirmada_id' => $item['condicao_pagamento_confirmada_id'] ?? null,
                    'prazo_entrega' => $item['prazo_entrega'] ?? null,
                    'status' => $item['status'] ?? 'pendente',
                ])
                ->all()
        );
    }

    protected function loadRelations(Model $record): Model
    {
        $record->setRelation(
            'itens',
            OrdemCompraItem::with('produto')->where('ordem_compra_id', $record->id)->get()
        );

        return $record;
    }
}

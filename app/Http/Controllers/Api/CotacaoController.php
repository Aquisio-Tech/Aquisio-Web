<?php

namespace App\Http\Controllers\Api;

use App\Models\Cotacao;
use App\Models\CotacaoItem;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CotacaoController extends BaseApiController
{
    protected function model(): string
    {
        return Cotacao::class;
    }

    protected function orderColumn(): string
    {
        return 'cotacao.numero';
    }

    protected function indexQuery(): Builder
    {
        return $this->newQuery()
            ->select('cotacao.*')
            ->selectRaw('u.nome as comprador_nome')
            ->selectRaw('sp.numero as solicitacao_numero')
            ->withCount([
                // CotacaoFornecedor usa SoftDeletes: escopo global ja exclui removidos.
                'fornecedores as total_convidados',
                'fornecedores as total_respostas' => fn ($q) => $q->where('cotacao_fornecedor.status_convite', 'respondido'),
            ])
            ->leftJoin('usuario as u', 'u.id', '=', 'cotacao.comprador_responsavel_id')
            ->leftJoin('solicitacao_produto as sp', 'sp.id', '=', 'cotacao.solicitacao_produto_id');
    }

    protected function storeRules(): array
    {
        return [
            'numero' => ['sometimes', 'nullable', 'integer', Rule::unique('cotacao', 'numero')->whereNull('deletado_em')],
            'solicitacao_produto_id' => ['required', 'integer', 'exists:solicitacao_produto,id'],
            'comprador_responsavel_id' => ['required', 'integer', 'exists:usuario,id'],
            'data_abertura' => ['sometimes', 'nullable', 'date'],
            'data_encerramento' => ['nullable', 'date'],
            'status' => ['sometimes', 'string', 'in:aberto,fechado,concluido,cancelado'],
            'observacao' => ['nullable', 'string'],
            'fornecedores' => ['sometimes', 'array', 'min:1'],
            'fornecedores.*' => ['integer', 'exists:fornecedor,id'],
            'itens' => ['sometimes', 'array', 'min:1'],
            'itens.*.solicitacao_produto_item_id' => ['required_with:itens', 'integer', 'exists:solicitacao_produto_item,id'],
            'itens.*.produto_id' => ['required_with:itens', 'integer', 'exists:produto,id'],
            'itens.*.quantidade_solicitada' => ['required_with:itens', 'numeric', 'gt:0'],
            'itens.*.condicao_pagamento_sugerida_id' => ['nullable', 'integer', 'exists:condicao_pagamento,id'],
            'itens.*.prazo_entrega_sugerido' => ['nullable', 'integer', 'min:0'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'solicitacao_produto_id' => ['sometimes', 'integer', 'exists:solicitacao_produto,id'],
            'comprador_responsavel_id' => ['sometimes', 'integer', 'exists:usuario,id'],
            'data_abertura' => ['sometimes', 'nullable', 'date'],
            'data_encerramento' => ['sometimes', 'nullable', 'date'],
            'status' => ['sometimes', 'string', 'in:aberto,fechado,concluido,cancelado'],
            'observacao' => ['sometimes', 'nullable', 'string'],
            'fornecedores' => ['sometimes', 'array', 'min:1'],
            'fornecedores.*' => ['integer', 'exists:fornecedor,id'],
            'itens' => ['sometimes', 'array', 'min:1'],
            'itens.*.solicitacao_produto_item_id' => ['required_with:itens', 'integer', 'exists:solicitacao_produto_item,id'],
            'itens.*.produto_id' => ['required_with:itens', 'integer', 'exists:produto,id'],
            'itens.*.quantidade_solicitada' => ['required_with:itens', 'numeric', 'gt:0'],
            'itens.*.condicao_pagamento_sugerida_id' => ['nullable', 'integer', 'exists:condicao_pagamento,id'],
            'itens.*.prazo_entrega_sugerido' => ['nullable', 'integer', 'min:0'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->mapCodigoParaNumero(parent::prepareData($data, $isUpdate), $isUpdate);

        if (! $isUpdate && empty($data['numero'])) {
            $data['numero'] = $this->nextNumero('cotacao');
        }

        return $data;
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $this->replaceFornecedores($record, (array) $request->input('fornecedores', []));
        $this->replaceItens($record, (array) $request->input('itens', []));
        parent::afterStore($record, $request);
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($request->has('fornecedores')) {
            $this->replaceFornecedores($record, (array) $request->input('fornecedores'));
        }

        if ($request->has('itens')) {
            $this->replaceItens($record, (array) $request->input('itens'));
        }
        parent::afterUpdate($record, $request);
    }

    protected function afterDestroy(Model $record): void
    {
        foreach (['cotacao_fornecedor', 'cotacao_item'] as $table) {
            DB::table($table)
                ->where('cotacao_id', $record->id)
                ->whereNull('deletado_em')
                ->update(['deletado_em' => now(), 'modificado_em' => now()]);
        }
    }

    protected function replaceFornecedores(Model $record, array $fornecedores): void
    {
        $fornecedores = array_values(array_unique(array_map('intval', $fornecedores)));
        $tokens = [];

        $ativos = DB::table('cotacao_fornecedor')
            ->where('cotacao_id', $record->id)
            ->whereNull('deletado_em')
            ->pluck('fornecedor_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $removidos = array_diff($ativos, $fornecedores);

        if ($removidos !== []) {
            DB::table('cotacao_fornecedor')
                ->where('cotacao_id', $record->id)
                ->whereIn('fornecedor_id', $removidos)
                ->whereNull('deletado_em')
                ->update(['deletado_em' => now(), 'modificado_em' => now()]);
        }

        $existentes = DB::table('cotacao_fornecedor')
            ->where('cotacao_id', $record->id)
            ->whereIn('fornecedor_id', $fornecedores)
            ->get()
            ->keyBy(fn ($row) => (int) $row->fornecedor_id);

        foreach ($fornecedores as $fornecedorId) {
            if (isset($existentes[$fornecedorId])) {
                if ($existentes[$fornecedorId]->deletado_em !== null) {
                    DB::table('cotacao_fornecedor')
                        ->where('id', $existentes[$fornecedorId]->id)
                        ->update(['deletado_em' => null, 'modificado_em' => now()]);
                }

                continue;
            }

            $token = bin2hex(random_bytes(32));

            DB::table('cotacao_fornecedor')->insert([
                'cotacao_id' => $record->id,
                'fornecedor_id' => $fornecedorId,
                'token_acesso_hash' => hash('sha256', $token, true),
                'token_expira_em' => $record->data_encerramento?->copy()->endOfDay() ?? now()->addDays(7),
                'status_convite' => 'pendente',
                'data_envio' => now(),
                'numero_envios' => 0,
                'criado_em' => now(),
                'modificado_em' => now(),
            ]);

            $tokens[$fornecedorId] = $token;
        }

        if ($tokens !== []) {
            $record->setAttribute('tokens_convite', $tokens);
        }
    }

    protected function replaceItens(Model $record, array $itens): void
    {
        $this->syncChildrenWithModel(
            CotacaoItem::class,
            'cotacao_id',
            (int) $record->id,
            collect($itens)
                ->map(fn ($item) => [
                    'solicitacao_produto_item_id' => $item['solicitacao_produto_item_id'],
                    'produto_id' => $item['produto_id'],
                    'quantidade_solicitada' => $item['quantidade_solicitada'],
                    'condicao_pagamento_sugerida_id' => $item['condicao_pagamento_sugerida_id'] ?? null,
                    'prazo_entrega_sugerido' => $item['prazo_entrega_sugerido'] ?? null,
                ])
                ->all(),
            'solicitacao_produto_item_id'
        );
    }

    protected function loadRelations(Model $record): Model
    {
        $fornecedores = DB::table('cotacao_fornecedor as cf')
            ->join('fornecedor as f', 'f.id', '=', 'cf.fornecedor_id')
            ->where('cf.cotacao_id', $record->id)
            ->whereNull('cf.deletado_em')
            ->select('cf.id', 'cf.fornecedor_id', 'f.razao_social', 'f.nome_fantasia', 'cf.status_convite', 'cf.data_envio', 'cf.data_visualizacao', 'cf.data_resposta', 'cf.validade_proposta', 'cf.numero_envios')
            ->get();

        $itens = DB::table('cotacao_item as ci')
            ->join('produto as p', 'p.id', '=', 'ci.produto_id')
            ->where('ci.cotacao_id', $record->id)
            ->whereNull('ci.deletado_em')
            ->select('ci.id', 'ci.solicitacao_produto_item_id', 'ci.produto_id', 'p.codigo as produto_codigo', 'p.nome as produto_nome', 'ci.quantidade_solicitada', 'ci.condicao_pagamento_sugerida_id', 'ci.prazo_entrega_sugerido')
            ->get();

        $record->setRelation('fornecedores', $fornecedores);
        $record->setRelation('itens', $itens);

        return $record;
    }
}

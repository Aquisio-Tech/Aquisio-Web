<?php

namespace App\Http\Controllers\Api;

use App\Mail\CotacaoFornecedorMail;
use App\Models\Cotacao;
use App\Models\CotacaoItem;
use App\Models\CotacaoItemOrigem;
use App\Models\Fornecedor;
use App\Models\SolicitacaoProduto;
use App\Models\Usuario;
use App\Support\Tenancy\EmpresaContext;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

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
            'solicitacao_produto_id' => ['required_without_all:solicitacoes_produto_ids,solicitacao_produto_ids', 'nullable', 'integer', 'exists:solicitacao_produto,id'],
            'solicitacao_produto_ids' => ['sometimes', 'array', 'min:1'],
            'solicitacao_produto_ids.*' => ['integer', 'distinct', 'exists:solicitacao_produto,id'],
            'solicitacoes_produto_ids' => ['sometimes', 'array', 'min:1'],
            'solicitacoes_produto_ids.*' => ['integer', 'distinct', 'exists:solicitacao_produto,id'],
            'comprador_responsavel_id' => ['sometimes', 'nullable', 'integer', 'exists:usuario,id'],
            'data_abertura' => ['sometimes', 'nullable', 'date', 'after_or_equal:today'],
            'data_encerramento' => ['nullable', 'date', 'after:data_abertura', 'after:today'],
            'status' => ['sometimes', 'in:aberto'],
            'observacao' => ['nullable', 'string'],
            'fornecedores' => ['required', 'array', 'min:1'],
            'fornecedores.*' => ['integer', 'exists:fornecedor,id'],
            'itens' => ['sometimes', 'array', 'min:1'],
            'itens.*.solicitacao_produto_item_id' => ['required_with:itens', 'integer', 'distinct', 'exists:solicitacao_produto_item,id'],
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
            'solicitacao_produto_ids' => ['sometimes', 'array', 'min:1'],
            'solicitacao_produto_ids.*' => ['integer', 'distinct', 'exists:solicitacao_produto,id'],
            'solicitacoes_produto_ids' => ['sometimes', 'array', 'min:1'],
            'solicitacoes_produto_ids.*' => ['integer', 'distinct', 'exists:solicitacao_produto,id'],
            'comprador_responsavel_id' => ['sometimes', 'integer', 'exists:usuario,id'],
            'data_abertura' => ['sometimes', 'nullable', 'date', 'after_or_equal:today'],
            'data_encerramento' => ['sometimes', 'nullable', 'date', 'after:data_abertura', 'after:today'],
            'status' => ['sometimes', 'string', Rule::in($this->allowedStatusTransitions($id))],
            'observacao' => ['sometimes', 'nullable', 'string'],
            'fornecedores' => ['sometimes', 'array', 'min:1'],
            'fornecedores.*' => ['integer', 'exists:fornecedor,id'],
            'itens' => ['sometimes', 'array', 'min:1'],
            'itens.*.solicitacao_produto_item_id' => ['required_with:itens', 'integer', 'distinct', 'exists:solicitacao_produto_item,id'],
            'itens.*.produto_id' => ['required_with:itens', 'integer', 'exists:produto,id'],
            'itens.*.quantidade_solicitada' => ['required_with:itens', 'numeric', 'gt:0'],
            'itens.*.condicao_pagamento_sugerida_id' => ['nullable', 'integer', 'exists:condicao_pagamento,id'],
            'itens.*.prazo_entrega_sugerido' => ['nullable', 'integer', 'min:0'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        if (array_key_exists('solicitacao_produto_ids', $data) && ! array_key_exists('solicitacoes_produto_ids', $data)) {
            $data['solicitacoes_produto_ids'] = $data['solicitacao_produto_ids'];
        }
        unset($data['solicitacao_produto_ids']);
        $data = $this->mapCodigoParaNumero(parent::prepareData($data, $isUpdate), $isUpdate);

        if (! $isUpdate && empty($data['numero'])) {
            $data['numero'] = $this->nextNumero('cotacao');
        }

        if (! $isUpdate) {
            $requestIds = $this->requestIdsFromData($data);
            $data['solicitacoes_produto_ids'] = $requestIds;
            $data['solicitacao_produto_id'] = $requestIds[0] ?? null;
            if (! array_key_exists('comprador_responsavel_id', $data)) {
                $data['comprador_responsavel_id'] = $this->operationalResponsibleId();
            }
            if ($data['comprador_responsavel_id'] === null) {
                throw ValidationException::withMessages([
                    'comprador_responsavel_id' => ['Informe um comprador pertencente à empresa selecionada.'],
                ]);
            }
            $data['status'] = 'aberto';
        }

        $this->validateBuyer($data);
        $this->validateDates($data);

        return $data;
    }

    private function operationalResponsibleId(): int
    {
        $user = Auth::user();
        $context = app(EmpresaContext::class);
        $candidate = $user?->empresa_id === $context->empresaId() ? $user : null;

        if ($candidate?->status) {
            return (int) $candidate->id;
        }

        $candidate = Usuario::query()
            ->where('empresa_id', $context->empresaId())
            ->where('status', true)
            ->whereIn('perfil', ['administrador', 'comprador', 'gerente'])
            ->when($context->estabelecimentoId() !== null, fn ($query) => $query->whereHas('estabelecimentos', fn ($estabelecimentos) => $estabelecimentos
                ->whereKey($context->estabelecimentoId())
                ->where('usuario_estabelecimento.status', true)))
            ->orderByRaw("FIELD(perfil, 'administrador', 'comprador', 'gerente')")
            ->orderBy('id')
            ->first();

        if ($candidate === null) {
            throw ValidationException::withMessages([
                'comprador_responsavel_id' => ['Não existe um responsável operacional ativo na empresa selecionada.'],
            ]);
        }

        return (int) $candidate->id;
    }

    private function validateBuyer(array $data): void
    {
        if (! array_key_exists('comprador_responsavel_id', $data) || $data['comprador_responsavel_id'] === null) {
            return;
        }

        $context = app(EmpresaContext::class);
        $buyer = DB::table('usuario')->where('id', $data['comprador_responsavel_id'])
            ->where('empresa_id', $context->empresaId())->where('status', true)->whereNull('deletado_em')->first();
        if ($buyer === null) {
            throw ValidationException::withMessages(['comprador_responsavel_id' => ['O comprador deve pertencer à empresa selecionada e estar ativo.']]);
        }
        if ($context->estabelecimentoId() !== null && ! DB::table('usuario_estabelecimento')->where('usuario_id', $buyer->id)
            ->where('estabelecimento_id', $context->estabelecimentoId())->where('status', true)->exists()) {
            throw ValidationException::withMessages(['comprador_responsavel_id' => ['O comprador deve estar vinculado ao estabelecimento selecionado.']]);
        }
    }

    private function validateDates(array $data): void
    {
        $opening = isset($data['data_abertura']) ? Carbon::tryParse($data['data_abertura']) : null;
        $closing = isset($data['data_encerramento']) ? Carbon::tryParse($data['data_encerramento']) : null;
        if ($opening?->isBefore(today())) {
            throw ValidationException::withMessages(['data_abertura' => ['A data de abertura não pode estar no passado.']]);
        }
        if ($closing?->isBefore(now())) {
            throw ValidationException::withMessages(['data_encerramento' => ['A data de encerramento não pode estar no passado.']]);
        }
        if ($opening && $closing && $closing->lessThanOrEqualTo($opening)) {
            throw ValidationException::withMessages(['data_encerramento' => ['A data de encerramento deve ser posterior à abertura.']]);
        }
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $requestIds = $this->requestIdsFromData($request->all());
        if ($requestIds === []) {
            $requestIds = [(int) $record->solicitacao_produto_id];
        }
        $solicitacoes = SolicitacaoProduto::query()
            ->with('itens')
            ->whereIn('id', $requestIds)
            ->where('status', 'autorizado')
            ->when(app(EmpresaContext::class)->estabelecimentoId() !== null, fn ($query) => $query->where('estabelecimento_id', app(EmpresaContext::class)->estabelecimentoId()))
            ->get();
        $empresaId = app(EmpresaContext::class)->empresaId();
        if ($solicitacoes->count() !== count($requestIds)
            || $solicitacoes->contains(fn (SolicitacaoProduto $solicitacao): bool => (int) $solicitacao->empresa_id !== (int) $empresaId)) {
            throw ValidationException::withMessages([
                'solicitacoes_produto_ids' => ['Todas as solicitações devem pertencer à empresa e estar autorizadas.'],
            ]);
        }

        $fornecedorIds = array_values(array_unique(array_map('intval', (array) $request->input('fornecedores', []))));
        $fornecedores = Fornecedor::query()
            ->whereIn('id', $fornecedorIds)
            ->where('empresa_id', $empresaId)
            ->get();
        if ($fornecedores->count() !== count($fornecedorIds)) {
            throw ValidationException::withMessages([
                'fornecedores' => ['Todos os fornecedores devem pertencer à empresa selecionada.'],
            ]);
        }

        foreach ($requestIds as $requestId) {
            DB::table('cotacao_solicitacao_produto')->insertOrIgnore([
                'cotacao_id' => $record->id,
                'solicitacao_produto_id' => $requestId,
                'criado_em' => now(),
            ]);
        }

        $tokens = $this->replaceFornecedores($record, $fornecedorIds);
        $selectedItems = $request->has('itens') ? (array) $request->input('itens') : null;
        $this->replaceAggregatedItems($record, $solicitacoes, $selectedItems);

        DB::afterCommit(function () use ($record, $fornecedores, $tokens): void {
            foreach ($fornecedores as $fornecedor) {
                $token = $tokens[$fornecedor->id] ?? null;
                if ($token !== null && filled($fornecedor->email)) {
                    Mail::to($fornecedor->email)->send(new CotacaoFornecedorMail($record, $fornecedor, $token));
                }
            }
        });
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($request->has('data_encerramento')) {
            DB::table('cotacao_fornecedor')->where('cotacao_id', $record->id)->whereNull('deletado_em')->update([
                'token_expira_em' => $record->data_encerramento?->copy()->endOfDay() ?? now()->addDays(7),
                'modificado_em' => now(),
            ]);
        }

        if ($request->hasAny(['solicitacoes_produto_ids', 'solicitacao_produto_ids', 'solicitacao_produto_id', 'itens'])) {
            $requestIds = $this->requestIdsFromData($request->all());
            if ($requestIds === []) {
                $requestIds = [(int) $record->solicitacao_produto_id];
            }
            $solicitacoes = $this->approvedRequests($requestIds);
            $record->forceFill(['solicitacao_produto_id' => $requestIds[0]])->save();
            DB::table('cotacao_solicitacao_produto')->where('cotacao_id', $record->id)->delete();
            foreach ($requestIds as $requestId) {
                DB::table('cotacao_solicitacao_produto')->insert([
                    'cotacao_id' => $record->id,
                    'solicitacao_produto_id' => $requestId,
                    'criado_em' => now(),
                ]);
            }
            $this->replaceAggregatedItems($record, $solicitacoes, $request->has('itens') ? (array) $request->input('itens') : null);
        }

        if ($request->has('fornecedores')) {
            $fornecedorIds = array_values(array_unique(array_map('intval', (array) $request->input('fornecedores'))));
            $fornecedores = Fornecedor::whereIn('id', $fornecedorIds)->where('empresa_id', $record->empresa_id)->get();
            if ($fornecedores->count() !== count($fornecedorIds)) {
                throw ValidationException::withMessages(['fornecedores' => ['Todos os fornecedores devem pertencer à empresa selecionada.']]);
            }
            $tokens = $this->replaceFornecedores($record, $fornecedorIds);
            DB::afterCommit(function () use ($record, $fornecedores, $tokens): void {
                foreach ($fornecedores as $fornecedor) {
                    if (($token = $tokens[$fornecedor->id] ?? null) && filled($fornecedor->email)) {
                        Mail::to($fornecedor->email)->send(new CotacaoFornecedorMail($record, $fornecedor, $token));
                    }
                }
            });
        }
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

    protected function replaceFornecedores(Model $record, array $fornecedores): array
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
                    $token = bin2hex(random_bytes(32));
                    $statusConvite = DB::table('cotacao_proposta')
                        ->where('cotacao_fornecedor_id', $existentes[$fornecedorId]->id)
                        ->exists() ? 'respondido' : 'pendente';
                    DB::table('cotacao_fornecedor')
                        ->where('id', $existentes[$fornecedorId]->id)
                        ->update([
                            'deletado_em' => null,
                            'token_acesso_hash' => hash('sha256', $token, true),
                            'token_expira_em' => $record->data_encerramento ? $record->data_encerramento->copy()->endOfDay() : now()->addDays(7),
                            'status_convite' => $statusConvite,
                            'data_envio' => now(),
                            'modificado_em' => now(),
                        ]);
                    $tokens[$fornecedorId] = $token;
                }

                continue;
            }

            $token = bin2hex(random_bytes(32));

            DB::table('cotacao_fornecedor')->insert([
                'cotacao_id' => $record->id,
                'fornecedor_id' => $fornecedorId,
                'token_acesso_hash' => hash('sha256', $token, true),
                'token_expira_em' => $record->data_encerramento ? $record->data_encerramento->copy()->endOfDay() : now()->addDays(7),
                'status_convite' => 'pendente',
                'data_envio' => now(),
                'numero_envios' => 0,
                'criado_em' => now(),
                'modificado_em' => now(),
            ]);

            $tokens[$fornecedorId] = $token;
        }

        return $tokens;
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

    protected function replaceAggregatedItems(Cotacao $record, $solicitacoes, ?array $selectedItems = null): void
    {
        DB::table('cotacao_item_origem')->whereIn('cotacao_item_id', function ($query) use ($record): void {
            $query->select('id')->from('cotacao_item')->where('cotacao_id', $record->id);
        })->delete();
        CotacaoItem::where('cotacao_id', $record->id)->get()->each->delete();
        $sourceItems = $solicitacoes->flatMap->itens;
        $selectedById = collect($selectedItems ?? [])->keyBy(fn (array $item): int => (int) $item['solicitacao_produto_item_id']);
        if ($selectedItems !== null) {
            $sourceItemsById = $sourceItems->keyBy('id');
            $invalid = $selectedById->keys()->diff($sourceItemsById->keys());
            if ($invalid->isNotEmpty()) {
                throw ValidationException::withMessages([
                    'itens' => ['Todos os itens devem pertencer às solicitações autorizadas selecionadas.'],
                ]);
            }

            foreach ($selectedById as $itemId => $selectedItem) {
                if ((int) $selectedItem['produto_id'] !== (int) $sourceItemsById[$itemId]->produto_id) {
                    throw ValidationException::withMessages([
                        'itens' => ['O produto informado não corresponde ao item da solicitação autorizada.'],
                    ]);
                }

                if (! isset($selectedItem['quantidade_solicitada']) || (float) $selectedItem['quantidade_solicitada'] <= 0) {
                    throw ValidationException::withMessages([
                        'itens' => ['A quantidade de cada item deve ser maior que zero.'],
                    ]);
                }
            }

            $sourceItems = $sourceItems->filter(fn ($item): bool => $selectedById->has((int) $item->id));
        }

        $groups = $sourceItems->groupBy('produto_id');
        foreach ($groups as $produtoId => $origens) {
            $quantidades = $origens->mapWithKeys(function ($origem) use ($selectedById): array {
                $selected = $selectedById->get((int) $origem->id);

                return [$origem->id => $selected === null ? (float) $origem->quantidade : (float) $selected['quantidade_solicitada']];
            });

            $item = CotacaoItem::create([
                'cotacao_id' => $record->id,
                'solicitacao_produto_item_id' => $origens->first()->id,
                'produto_id' => $produtoId,
                'quantidade_solicitada' => $quantidades->sum(),
                'condicao_pagamento_sugerida_id' => collect($origens)->map(fn ($origem) => data_get($selectedById->get((int) $origem->id), 'condicao_pagamento_sugerida_id'))->filter()->first(),
                'prazo_entrega_sugerido' => collect($origens)->map(fn ($origem) => data_get($selectedById->get((int) $origem->id), 'prazo_entrega_sugerido'))->filter()->first(),
            ]);

            foreach ($origens as $origem) {
                CotacaoItemOrigem::create([
                    'cotacao_item_id' => $item->id,
                    'solicitacao_produto_item_id' => $origem->id,
                    'quantidade_aplicada' => $quantidades[$origem->id],
                ]);
            }
        }
    }

    protected function requestIdsFromData(array $data): array
    {
        $ids = array_merge(
            (array) ($data['solicitacoes_produto_ids'] ?? []),
            (array) ($data['solicitacao_produto_ids'] ?? [])
        );

        if ($ids === [] && isset($data['solicitacao_produto_id'])) {
            $ids = [$data['solicitacao_produto_id']];
        }

        $ids = array_values(array_filter(array_map('intval', $ids)));
        if (count($ids) !== count(array_unique($ids))) {
            throw ValidationException::withMessages([
                'solicitacoes_produto_ids' => ['Não informe a mesma solicitação mais de uma vez.'],
            ]);
        }

        return $ids;
    }

    protected function approvedRequests(array $requestIds)
    {
        $context = app(EmpresaContext::class);
        $solicitacoes = SolicitacaoProduto::with('itens')
            ->whereIn('id', $requestIds)
            ->where('empresa_id', $context->empresaId())
            ->where('status', 'autorizado')
            ->when($context->estabelecimentoId() !== null, fn ($query) => $query->where('estabelecimento_id', $context->estabelecimentoId()))
            ->get();
        if ($solicitacoes->count() !== count($requestIds)) {
            throw ValidationException::withMessages(['solicitacoes_produto_ids' => ['Todas as solicitações devem estar autorizadas e pertencer ao contexto atual.']]);
        }

        return $solicitacoes;
    }

    protected function allowedStatusTransitions(int $id): array
    {
        $status = (string) $this->findOrFailById($id)->status;

        return [
            'aberto' => ['aberto', 'fechado', 'cancelado'],
            'fechado' => ['fechado', 'concluido', 'cancelado'],
            'concluido' => ['concluido'],
            'cancelado' => ['cancelado'],
        ][$status] ?? [$status];
    }

    protected function loadRelations(Model $record): Model
    {
        $fornecedores = DB::table('cotacao_fornecedor as cf')
            ->join('fornecedor as f', 'f.id', '=', 'cf.fornecedor_id')
            ->where('cf.cotacao_id', $record->id)
            ->whereNull('cf.deletado_em')
            ->select('cf.id', 'cf.fornecedor_id', 'f.razao_social', 'f.nome_fantasia', 'f.email', 'cf.status_convite', 'cf.data_envio', 'cf.data_visualizacao', 'cf.data_resposta', 'cf.validade_proposta', 'cf.numero_envios')
            ->get();

        $itens = DB::table('cotacao_item as ci')
            ->join('produto as p', 'p.id', '=', 'ci.produto_id')
            ->where('ci.cotacao_id', $record->id)
            ->whereNull('ci.deletado_em')
            ->leftJoin('condicao_pagamento as cp', 'cp.id', '=', 'ci.condicao_pagamento_sugerida_id')
            ->select('ci.id', 'ci.solicitacao_produto_item_id', 'ci.produto_id', 'p.codigo as produto_codigo', 'p.nome as produto_nome', 'ci.quantidade_solicitada', 'ci.condicao_pagamento_sugerida_id', 'cp.descricao as condicao_pagamento_sugerida_label', 'ci.prazo_entrega_sugerido')
            ->get();

        $record->load(['compradorResponsavel', 'empresa', 'solicitacoesProdutoAprovadas']);
        $record->setAttribute('origens', DB::table('cotacao_item_origem')->whereIn('cotacao_item_id', $itens->pluck('id'))->get()->groupBy('cotacao_item_id'));
        $record->setRelation('fornecedores', $fornecedores);
        $record->setRelation('itens', $itens);

        return $record;
    }
}

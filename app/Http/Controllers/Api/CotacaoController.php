<?php

namespace App\Http\Controllers\Api;

use App\Mail\CotacaoFornecedorMail;
use App\Models\CondicaoPagamento;
use App\Models\Cotacao;
use App\Models\CotacaoItem;
use App\Models\CotacaoItemOrigem;
use App\Models\Fornecedor;
use App\Models\OrdemCompra;
use App\Models\OrdemCompraItem;
use App\Models\SolicitacaoProduto;
use App\Models\Usuario;
use App\Services\NotificacaoService;
use App\Support\CodigoPadrao;
use App\Support\Tenancy\EmpresaContext;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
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
            ->selectRaw('sp.exercicio as solicitacao_exercicio')
            ->selectRaw('(SELECT f2.razao_social FROM cotacao_proposta cp2 JOIN cotacao_fornecedor cf2 ON cf2.id = cp2.cotacao_fornecedor_id JOIN fornecedor f2 ON f2.id = cf2.fornecedor_id WHERE cf2.cotacao_id = cotacao.id AND cp2.vencedora = 1 AND cp2.deletado_em IS NULL LIMIT 1) as vencedor_nome')
            ->selectRaw('(SELECT f2.id FROM cotacao_proposta cp2 JOIN cotacao_fornecedor cf2 ON cf2.id = cp2.cotacao_fornecedor_id JOIN fornecedor f2 ON f2.id = cf2.fornecedor_id WHERE cf2.cotacao_id = cotacao.id AND cp2.vencedora = 1 AND cp2.deletado_em IS NULL LIMIT 1) as vencedor_id')
            ->selectRaw('(SELECT oc2.id FROM ordem_compra oc2 LEFT JOIN ordem_compra_cotacao occ2 ON occ2.ordem_compra_id = oc2.id WHERE (oc2.cotacao_id = cotacao.id OR occ2.cotacao_id = cotacao.id) AND oc2.deletado_em IS NULL LIMIT 1) as ordem_compra_id')
            ->withCount([
                'itens as total_itens',
                // CotacaoFornecedor usa SoftDeletes: escopo global ja exclui removidos.
                'fornecedores as total_convidados',
                'fornecedores as total_respostas' => fn ($q) => $q->where('cotacao_fornecedor.status_convite', 'respondido'),
            ])
            ->leftJoin('usuario as u', 'u.id', '=', 'cotacao.comprador_responsavel_id')
            ->leftJoin('solicitacao_produto as sp', 'sp.id', '=', 'cotacao.solicitacao_produto_id');
    }

    protected function storeRules(): array
    {
        $context = app(EmpresaContext::class);
        $exercicio = CodigoPadrao::resolverExercicio(request()->input('exercicio'), request()->input('data_abertura'));

        return [
            'exercicio' => ['sometimes', 'nullable', 'integer', 'min:1900', 'max:2100'],
            'numero' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::unique('cotacao', 'numero')
                    ->where('empresa_id', $context->empresaId())
                    ->where('estabelecimento_id', $context->estabelecimentoId())
                    ->where('exercicio', $exercicio)
                    ->whereNull('deletado_em'),
            ],
            'solicitacao_produto_id' => ['sometimes', 'nullable', 'integer', 'exists:solicitacao_produto,id'],
            'solicitacao_produto_ids' => ['sometimes', 'nullable', 'array'],
            'solicitacao_produto_ids.*' => ['integer', 'distinct', 'exists:solicitacao_produto,id'],
            'solicitacoes_produto_ids' => ['sometimes', 'nullable', 'array'],
            'solicitacoes_produto_ids.*' => ['integer', 'distinct', 'exists:solicitacao_produto,id'],
            'comprador_responsavel_id' => ['sometimes', 'nullable', 'integer', 'exists:usuario,id'],
            'data_abertura' => ['sometimes', 'nullable', 'date', 'after_or_equal:today'],
            'data_encerramento' => ['nullable', 'date', 'after:data_abertura', 'after:today'],
            'status' => ['sometimes', 'in:aberto'],
            'observacao' => ['nullable', 'string'],
            'fornecedores' => ['sometimes', 'nullable', 'array'],
            'fornecedores.*' => ['integer', 'exists:fornecedor,id'],
            'itens' => ['sometimes', 'nullable', 'array'],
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
            'solicitacao_produto_id' => ['sometimes', 'nullable', 'integer', 'exists:solicitacao_produto,id'],
            'solicitacao_produto_ids' => ['sometimes', 'nullable', 'array'],
            'solicitacao_produto_ids.*' => ['integer', 'distinct', 'exists:solicitacao_produto,id'],
            'solicitacoes_produto_ids' => ['sometimes', 'nullable', 'array'],
            'solicitacoes_produto_ids.*' => ['integer', 'distinct', 'exists:solicitacao_produto,id'],
            'comprador_responsavel_id' => ['sometimes', 'integer', 'exists:usuario,id'],
            'data_abertura' => ['sometimes', 'nullable', 'date', 'after_or_equal:today'],
            'data_encerramento' => ['sometimes', 'nullable', 'date', Rule::when($this->isClosingStatusTransition($id), ['after_or_equal:data_abertura', 'after_or_equal:today'], ['after:data_abertura', 'after:today'])],
            'status' => ['sometimes', 'string', Rule::in($this->allowedStatusTransitions($id))],
            'observacao' => ['sometimes', 'nullable', 'string'],
            'fornecedores' => ['sometimes', 'nullable', 'array'],
            'fornecedores.*' => ['integer', 'exists:fornecedor,id'],
            'itens' => ['sometimes', 'nullable', 'array'],
            'itens.*.solicitacao_produto_item_id' => ['required_with:itens', 'integer', 'exists:solicitacao_produto_item,id'],
            'itens.*.produto_id' => ['required_with:itens', 'integer', 'exists:produto,id'],
            'itens.*.quantidade_solicitada' => ['required_with:itens', 'numeric', 'gt:0'],
            'itens.*.condicao_pagamento_sugerida_id' => ['nullable', 'integer', 'exists:condicao_pagamento,id'],
            'itens.*.prazo_entrega_sugerido' => ['nullable', 'integer', 'min:0'],
        ];
    }

    private function isClosingStatusTransition(int $id): bool
    {
        $status = mb_strtolower(trim((string) request()->input('status', '')));
        $status = [
            'fechada' => 'fechado',
            'concluída' => 'concluido',
            'concluida' => 'concluido',
            'cancelada' => 'cancelado',
        ][$status] ?? $status;

        return in_array($status, ['fechado', 'concluido', 'cancelado'], true)
            && in_array($status, $this->allowedStatusTransitions($id), true);
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        if (! $isUpdate && app(EmpresaContext::class)->estabelecimentoId() === null) {
            throw ValidationException::withMessages(['estabelecimento_id' => ['Selecione um estabelecimento antes de criar uma cotação.']]);
        }
        if (array_key_exists('solicitacao_produto_ids', $data) && ! array_key_exists('solicitacoes_produto_ids', $data)) {
            $data['solicitacoes_produto_ids'] = $data['solicitacao_produto_ids'];
        }
        unset($data['solicitacao_produto_ids']);
        $data = $this->mapCodigoParaNumero(parent::prepareData($data, $isUpdate), $isUpdate);

        if (! empty($data['periodo']) && is_string($data['periodo'])) {
            $parts = explode(' a ', $data['periodo']);
            if (count($parts) === 2) {
                $data['data_abertura'] = $data['data_abertura'] ?? trim($parts[0]);
                $data['data_encerramento'] = $data['data_encerramento'] ?? trim($parts[1]);
            }
        }

        if (! $isUpdate) {
            $data['data_abertura'] ??= today()->toDateString();
            $data['data_encerramento'] ??= today()->addDays(10)->toDateString();
            $data['exercicio'] = CodigoPadrao::resolverExercicio($data['exercicio'] ?? null, $data['data_abertura']);
            if (empty($data['numero'])) {
                $data['numero'] = $this->nextNumero('cotacao', (int) $data['exercicio']);
            }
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

        if (! empty($data['status'])) {
            $st = mb_strtolower(trim($data['status']));
            $map = ['aberta' => 'aberto', 'fechada' => 'fechado', 'concluída' => 'concluido', 'concluida' => 'concluido', 'cancelada' => 'cancelado'];
            $data['status'] = $map[$st] ?? $st;
        }

        $this->validateBuyer($data);
        $this->validateDates($data);

        return $data;
    }

    private function operationalResponsibleId(): int
    {
        $user = Auth::user();
        $context = app(EmpresaContext::class);
        $candidate = $user?->status && ($user->empresa_id === $context->empresaId() || $user->isRoot()) ? $user : null;

        if ($candidate?->status && ($candidate->isRoot() || in_array($candidate->perfil, ['administrador', 'comprador', 'gerente'], true))) {
            return (int) $candidate->id;
        }

        $candidateQuery = Usuario::query()
            ->where('empresa_id', $context->empresaId())
            ->where('status', true)
            ->whereIn('perfil', ['administrador', 'comprador', 'gerente'])
            ->when($context->estabelecimentoId() !== null && ! $user?->hasPerfil(['administrador', 'superadmin']), fn ($query) => $query->whereHas('estabelecimentos', fn ($estabelecimentos) => $estabelecimentos
                ->whereKey($context->estabelecimentoId())
                ->where('usuario_estabelecimento.status', true)));
        $candidate = $candidateQuery->orderByRaw("FIELD(perfil, 'administrador', 'comprador', 'gerente')")->orderBy('id')->first();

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
        $buyer = Usuario::query()->whereKey($data['comprador_responsavel_id'])
            ->where('status', true)->whereNull('deletado_em')->first();
        $buyerBelongsToContext = $buyer?->empresa_id === $context->empresaId()
            || $buyer?->empresa_id === null
            || ($buyer?->isRoot() ?? false)
            || DB::table('usuario_estabelecimento')
                ->join('estabelecimento', 'estabelecimento.id', '=', 'usuario_estabelecimento.estabelecimento_id')
                ->where('usuario_estabelecimento.usuario_id', $buyer?->id)
                ->where('estabelecimento.empresa_id', $context->empresaId())
                ->where('usuario_estabelecimento.status', true)
                ->exists();
        if ($buyer === null || ! $buyerBelongsToContext) {
            throw ValidationException::withMessages(['comprador_responsavel_id' => ['O comprador deve pertencer à empresa selecionada e estar ativo.']]);
        }
        $hasEstablishmentLink = $context->estabelecimentoId() === null || DB::table('usuario_estabelecimento')->where('usuario_id', $buyer->id)
            ->where('estabelecimento_id', $context->estabelecimentoId())->where('status', true)->exists();
        $privilegedOperator = ($buyer->isRoot() && Auth::user()?->isRoot())
            || (Auth::user()?->hasPerfil(['administrador', 'superadmin'])
                && in_array($buyer->perfil, ['administrador', 'comprador', 'gerente'], true));

        if (! $hasEstablishmentLink && ! $privilegedOperator) {
            throw ValidationException::withMessages(['comprador_responsavel_id' => ['O comprador deve estar vinculado ao estabelecimento selecionado.']]);
        }
    }

    protected function assertTenantRelations(array $data, bool $requireContext = true): void
    {
        $rootBuyer = isset($data['comprador_responsavel_id'])
            && Usuario::query()->whereKey($data['comprador_responsavel_id'])->first()?->isRoot();

        if ($rootBuyer) {
            unset($data['comprador_responsavel_id']);
        }

        parent::assertTenantRelations($data, $requireContext);
    }

    private function validateDates(array $data): void
    {
        $opening = isset($data['data_abertura']) ? Carbon::parse($data['data_abertura']) : null;
        $closing = isset($data['data_encerramento']) ? Carbon::parse($data['data_encerramento']) : null;
        if ($opening?->isBefore(today())) {
            throw ValidationException::withMessages(['data_abertura' => ['A data de abertura não pode estar no passado.']]);
        }
        if ($closing?->isBefore(today())) {
            throw ValidationException::withMessages(['data_encerramento' => ['A data de encerramento não pode estar no passado.']]);
        }
        $status = mb_strtolower(trim((string) ($data['status'] ?? '')));
        $status = ['fechada' => 'fechado', 'concluída' => 'concluido', 'concluida' => 'concluido', 'cancelada' => 'cancelado'][$status] ?? $status;
        $isClosingStatus = in_array($status, ['fechado', 'concluido', 'cancelado'], true);
        if ($opening && $closing && ($isClosingStatus ? $closing->lessThan($opening) : $closing->lessThanOrEqualTo($opening))) {
            throw ValidationException::withMessages(['data_encerramento' => ['A data de encerramento deve ser posterior à abertura.']]);
        }
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $requestIds = $this->requestIdsFromData($request->all());
        if ($requestIds === [] && $record->solicitacao_produto_id) {
            $requestIds = [(int) $record->solicitacao_produto_id];
        }
        $empresaId = app(EmpresaContext::class)->empresaId();

        if ($requestIds !== []) {
            $solicitacoes = SolicitacaoProduto::query()
                ->with('itens')
                ->whereIn('id', $requestIds)
                ->where('status', 'autorizado')
                ->when(app(EmpresaContext::class)->estabelecimentoId() !== null, fn ($query) => $query->where('estabelecimento_id', app(EmpresaContext::class)->estabelecimentoId()))
                ->get();
            if ($solicitacoes->count() !== count($requestIds)
                || $solicitacoes->contains(fn (SolicitacaoProduto $solicitacao): bool => (int) $solicitacao->empresa_id !== (int) $empresaId)) {
                throw ValidationException::withMessages([
                    'solicitacoes_produto_ids' => ['Todas as solicitações devem pertencer à empresa e estar autorizadas.'],
                ]);
            }

            foreach ($requestIds as $requestId) {
                DB::table('cotacao_solicitacao_produto')->insertOrIgnore([
                    'cotacao_id' => $record->id,
                    'solicitacao_produto_id' => $requestId,
                    'criado_em' => now(),
                ]);
            }

            $selectedItems = $request->has('itens') ? (array) $request->input('itens') : null;
            $this->replaceAggregatedItems($record, $solicitacoes, $selectedItems);
        }

        $fornecedorIds = array_values(array_unique(array_map('intval', (array) $request->input('fornecedores', []))));
        if ($fornecedorIds !== []) {
            $fornecedores = $this->validarFornecedoresElegiveisParaCotacao($record, $fornecedorIds);
            $tokens = $this->replaceFornecedores($record, $fornecedorIds);

            DB::afterCommit(function () use ($record, $fornecedores, $tokens): void {
                foreach ($fornecedores as $fornecedor) {
                    $token = $tokens[$fornecedor->id] ?? null;
                    if ($token !== null && filled($fornecedor->email)) {
                        Mail::to($fornecedor->email)->send(new CotacaoFornecedorMail($record, $fornecedor, $token));
                    }
                }
            });
        }
        parent::afterStore($record, $request);
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($request->has('itens')) {
            // Gravar itens recria todos (ids novos) e as propostas recebidas ficariam órfãs.
            $temProposta = DB::table('cotacao_proposta as p')
                ->join('cotacao_item as i', 'i.id', '=', 'p.cotacao_item_id')
                ->where('i.cotacao_id', $record->id)
                ->whereNull('p.deletado_em')
                ->exists();
            if ($record->status !== 'aberto' || $temProposta) {
                throw ValidationException::withMessages([
                    'itens' => ['Os itens só podem ser alterados com a cotação aberta e sem propostas recebidas.'],
                ]);
            }
        }

        if ($request->has('data_encerramento')) {
            DB::table('cotacao_fornecedor')->where('cotacao_id', $record->id)->whereNull('deletado_em')->update([
                'token_expira_em' => $record->data_encerramento?->copy()->endOfDay() ?? now()->addDays(7),
                'modificado_em' => now(),
            ]);
        }

        if ($request->hasAny(['solicitacoes_produto_ids', 'solicitacao_produto_ids', 'solicitacao_produto_id', 'itens'])) {
            $requestIds = $this->requestIdsFromData($request->all());
            if ($requestIds === [] && $request->has('itens')) {
                $itemSourceIds = collect((array) $request->input('itens'))
                    ->pluck('solicitacao_produto_item_id')
                    ->filter()
                    ->all();
                if ($itemSourceIds !== []) {
                    $requestIds = DB::table('solicitacao_produto_item')
                        ->whereIn('id', $itemSourceIds)
                        ->pluck('solicitacao_produto_id')
                        ->unique()
                        ->all();
                }
            }
            if ($requestIds === [] && $record->solicitacao_produto_id) {
                $requestIds = [(int) $record->solicitacao_produto_id];
            }
            if ($requestIds !== []) {
                $solicitacoes = $this->approvedRequests($requestIds);
                if (count($requestIds) > 0) {
                    $record->forceFill(['solicitacao_produto_id' => $requestIds[0]])->save();
                }
                DB::table('cotacao_solicitacao_produto')->where('cotacao_id', $record->id)->delete();
                foreach ($requestIds as $requestId) {
                    DB::table('cotacao_solicitacao_produto')->insert([
                        'cotacao_id' => $record->id,
                        'solicitacao_produto_id' => $requestId,
                        'criado_em' => now(),
                    ]);
                }
                $this->replaceAggregatedItems($record, $solicitacoes, $request->has('itens') ? (array) $request->input('itens') : null);
            } elseif ($request->has('itens') && empty($request->input('itens'))) {
                DB::table('cotacao_item_origem')->whereIn('cotacao_item_id', function ($query) use ($record): void {
                    $query->select('id')->from('cotacao_item')->where('cotacao_id', $record->id);
                })->delete();
                CotacaoItem::where('cotacao_id', $record->id)->get()->each->delete();
            }
        }

        if ($request->has('fornecedores')) {
            $fornecedorIds = array_values(array_unique(array_map('intval', (array) $request->input('fornecedores'))));
            $fornecedores = $fornecedorIds !== []
                ? $this->validarFornecedoresElegiveisParaCotacao($record, $fornecedorIds)
                : collect();
            $tokens = $this->replaceFornecedores($record, $fornecedorIds);
            DB::afterCommit(function () use ($record, $fornecedores, $tokens): void {
                foreach ($fornecedores as $fornecedor) {
                    if (($token = $tokens[$fornecedor->id] ?? null) && filled($fornecedor->email)) {
                        Mail::to($fornecedor->email)->send(new CotacaoFornecedorMail($record, $fornecedor, $token));
                    }
                }
            });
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

    /**
     * Valida que todos os fornecedores convidados pertencem à empresa, estão ativos
     * e possuem pelo menos uma categoria correspondente às categorias dos itens da cotação.
     *
     * @param  list<int>  $fornecedorIds
     * @return \Illuminate\Database\Eloquent\Collection<int, Fornecedor>
     */
    protected function validarFornecedoresElegiveisParaCotacao(Model $record, array $fornecedorIds)
    {
        $temItens = DB::table('cotacao_item')
            ->where('cotacao_id', $record->id)
            ->whereNull('deletado_em')
            ->exists();

        if (! $temItens) {
            throw ValidationException::withMessages([
                'fornecedores' => ['Inclua ao menos um produto na cotação antes de convidar ou enviar para o fornecedor.'],
            ]);
        }

        $empresaId = (int) ($record->empresa_id ?: app(EmpresaContext::class)->empresaId());
        $fornecedores = Fornecedor::query()
            ->with('categorias:id,nome')
            ->whereIn('id', $fornecedorIds)
            ->where('empresa_id', $empresaId)
            ->where('status', true)
            ->get();

        if ($fornecedores->count() !== count($fornecedorIds)) {
            throw ValidationException::withMessages([
                'fornecedores' => ['Todos os fornecedores convidados devem pertencer à empresa selecionada e estar ativos.'],
            ]);
        }

        $categoriasCotacao = DB::table('cotacao_item as ci')
            ->join('produto as p', 'p.id', '=', 'ci.produto_id')
            ->join('categoria as cat', 'cat.id', '=', 'p.categoria_id')
            ->where('ci.cotacao_id', $record->id)
            ->whereNull('ci.deletado_em')
            ->whereNull('p.deletado_em')
            ->whereNotNull('p.categoria_id')
            ->select('cat.id', 'cat.nome')
            ->distinct()
            ->get();

        if ($categoriasCotacao->isNotEmpty()) {
            $idsExigidos = $categoriasCotacao->pluck('id')->map(fn ($id) => (int) $id)->all();
            $nomesExigidos = $categoriasCotacao->pluck('nome')->implode(', ');
            $incompativeis = [];

            foreach ($fornecedores as $fornecedor) {
                $idsForn = $fornecedor->categorias->pluck('id')->map(fn ($id) => (int) $id)->all();
                if (array_intersect($idsForn, $idsExigidos) === []) {
                    $incompativeis[] = trim(($fornecedor->codigo ? $fornecedor->codigo.' - ' : '').($fornecedor->razao_social ?: $fornecedor->nome_fantasia));
                }
            }

            if ($incompativeis !== []) {
                throw ValidationException::withMessages([
                    'fornecedores' => [
                        'Fornecedor(es) sem categoria compatível com os itens da cotação ('.$nomesExigidos.'): '.implode(', ', $incompativeis).'.',
                    ],
                ]);
            }
        }

        return $fornecedores;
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
            'aberto' => ['aberto', 'fechado', 'concluido', 'cancelado'],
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
            ->whereNull('f.deletado_em')
            ->select('cf.id', 'cf.fornecedor_id', 'f.codigo as fornecedor_codigo', 'f.razao_social', 'f.nome_fantasia', 'f.email', 'cf.status_convite', 'cf.data_envio', 'cf.data_visualizacao', 'cf.data_resposta', 'cf.validade_proposta', 'cf.numero_envios')
            ->get();

        $itens = DB::table('cotacao_item as ci')
            ->join('produto as p', 'p.id', '=', 'ci.produto_id')
            ->where('ci.cotacao_id', $record->id)
            ->whereNull('ci.deletado_em')
            ->leftJoin('produto_unidade as pu', function ($join) {
                $join->on('pu.produto_id', '=', 'p.id')
                    ->where('pu.principal', 1)
                    ->whereNull('pu.deletado_em');
            })
            ->leftJoin('unidade_medida as um', 'um.id', '=', 'pu.unidade_medida_id')
            ->leftJoin('solicitacao_produto_item as spi', 'spi.id', '=', 'ci.solicitacao_produto_item_id')
            ->leftJoin('solicitacao_produto as sp', 'sp.id', '=', 'spi.solicitacao_produto_id')
            ->leftJoin('condicao_pagamento as cp', 'cp.id', '=', 'ci.condicao_pagamento_sugerida_id')
            ->leftJoin('categoria as cat', 'cat.id', '=', 'p.categoria_id')
            ->select(
                'ci.id',
                'ci.solicitacao_produto_item_id',
                'ci.produto_id',
                'p.codigo as produto_codigo',
                'p.nome as produto_nome',
                'cat.nome as categoria_nome',
                'um.sigla as unidade_sigla',
                'sp.numero as solicitacao_numero',
                'sp.exercicio as solicitacao_exercicio',
                'ci.quantidade_solicitada',
                'ci.condicao_pagamento_sugerida_id',
                'cp.descricao as condicao_pagamento_sugerida_label',
                'ci.prazo_entrega_sugerido'
            )
            ->get();

        $record->load(['compradorResponsavel', 'empresa', 'solicitacoesProdutoAprovadas']);
        $record->setAttribute('origens', DB::table('cotacao_item_origem')->whereIn('cotacao_item_id', $itens->pluck('id'))->get()->groupBy('cotacao_item_id'));
        $propostas = DB::table('cotacao_proposta as cp')
            ->join('cotacao_fornecedor as cf', 'cf.id', '=', 'cp.cotacao_fornecedor_id')
            ->where('cf.cotacao_id', $record->id)
            ->whereNull('cp.deletado_em')
            ->whereNull('cf.deletado_em')
            ->select([
                'cp.id',
                'cp.cotacao_item_id',
                'cp.cotacao_fornecedor_id',
                'cf.fornecedor_id',
                'cp.modelo_ofertado',
                'cp.preco_unitario',
                'cp.aliquota_icms',
                'cp.aliquota_ipi',
                'cp.valor_impostos',
                'cp.valor_frete',
                'cp.taxas_adicionais',
                'cp.quantidade_disponivel',
                'cp.prazo_entrega',
                'cp.condicao_pagamento_ofertada_id',
                'cp.garantia',
                'cp.observacao',
                'cp.vencedora',
                'cp.disponivel',
            ])
            ->get();
        $record->setRelation('fornecedores', $fornecedores);
        $record->setRelation('itens', $itens);
        $record->setRelation('propostas', $propostas);

        return $record;
    }

    public function definirVencedor(Request $request, int $id): JsonResponse
    {
        $cotacao = $this->findOrFailById($id);
        $fornecedorId = (int) $request->input('fornecedor_id');

        if (! $fornecedorId) {
            return response()->json(['message' => 'Fornecedor não informado.'], 422);
        }

        if ($cotacao->status === 'cancelado') {
            return response()->json(['message' => 'Não é possível definir vencedor em uma cotação cancelada.'], 422);
        }

        DB::transaction(function () use ($cotacao, $fornecedorId) {
            $convites = DB::table('cotacao_fornecedor')
                ->where('cotacao_id', $cotacao->id)
                ->whereNull('deletado_em')
                ->get();

            $conviteVencedor = $convites->firstWhere('fornecedor_id', $fornecedorId);

            if (! $conviteVencedor) {
                abort(422, 'Fornecedor não está convidado para esta cotação.');
            }

            $temPropostaValida = DB::table('cotacao_proposta')
                ->where('cotacao_fornecedor_id', $conviteVencedor->id)
                ->whereNull('deletado_em')
                ->exists();

            if (! $temPropostaValida) {
                abort(422, 'Este fornecedor ainda não enviou proposta para esta cotação.');
            }

            // Desmarca todos os concorrentes
            DB::table('cotacao_proposta')
                ->whereIn('cotacao_fornecedor_id', $convites->pluck('id'))
                ->whereNull('deletado_em')
                ->update(['vencedora' => false, 'modificado_em' => now()]);

            // Marca o vencedor
            DB::table('cotacao_proposta')
                ->where('cotacao_fornecedor_id', $conviteVencedor->id)
                ->whereNull('deletado_em')
                ->update(['vencedora' => true, 'modificado_em' => now()]);

            // Atualiza status da cotação para 'concluido'
            $cotacao->update([
                'status' => 'concluido',
                'data_encerramento' => $cotacao->data_encerramento ?? now(),
            ]);

            $fornecedorVencedor = Fornecedor::find($fornecedorId);
            $notificacoes = app(NotificacaoService::class);
            $envolvidosCotacao = $notificacoes->envolvidosDaCotacao($cotacao);
            if ($envolvidosCotacao === []) {
                $envolvidosCotacao = array_filter([(int) $cotacao->comprador_responsavel_id]);
            }
            $notificacoes->notificar(
                $envolvidosCotacao,
                'cotacao',
                "Vencedor definido na cotação {$cotacao->codigo}",
                'A proposta de '.($fornecedorVencedor?->razao_social ?? 'Fornecedor')." foi selecionada como vencedora da cotação {$cotacao->codigo}.",
                $cotacao->estabelecimento_id,
            );
        });

        return response()->json([
            'message' => 'Fornecedor vencedor definido com sucesso!',
            'data' => $this->loadRelations($cotacao->fresh()),
        ]);
    }

    public function gerarOrdemCompra(int $id): JsonResponse
    {
        $cotacao = $this->newQuery()->with(['fornecedores', 'itens.produto.fiscal'])->whereKey($id)->firstOrFail();

        $ordemExistente = OrdemCompra::query()
            ->where(function ($q) use ($cotacao): void {
                $q->where('cotacao_id', $cotacao->id)
                    ->orWhereHas('cotacoes', fn ($sub) => $sub->where('cotacao.id', $cotacao->id));
            })
            ->first();

        if ($ordemExistente) {
            return response()->json([
                'message' => 'Ordem de compra já gerada para esta cotação.',
                'data' => $ordemExistente->load(['fornecedor', 'cotacoes:id,numero,exercicio,data_abertura,criado_em', 'itens.produto']),
            ]);
        }

        $ordem = $this->consolidarCotacoesEmOrdemCompra(collect([$cotacao]));

        return response()->json([
            'message' => 'Ordem de compra gerada com sucesso!',
            'data' => $ordem->load(['fornecedor', 'cotacoes:id,numero,exercicio,data_abertura,criado_em', 'itens.produto']),
        ]);
    }

    /**
     * Consolida múltiplas cotações vencedoras do MESMO fornecedor em uma única Ordem de Compra.
     */
    public function gerarOrdemCompraLote(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'cotacao_ids' => ['required', 'array', 'min:1'],
            'cotacao_ids.*' => ['integer', 'distinct', 'exists:cotacao,id'],
        ]);

        $ids = array_values(array_unique(array_map('intval', $validated['cotacao_ids'])));
        $cotacoes = $this->newQuery()
            ->with(['fornecedores', 'itens.produto.fiscal'])
            ->whereIn('id', $ids)
            ->orderBy('id')
            ->get();

        if ($cotacoes->count() !== count($ids)) {
            return response()->json([
                'message' => 'Todas as cotações selecionadas devem pertencer à empresa e estabelecimento atuais.',
            ], 422);
        }

        $ordem = $this->consolidarCotacoesEmOrdemCompra($cotacoes);

        return response()->json([
            'message' => $cotacoes->count() > 1
                ? 'Ordem de compra consolidada gerada com sucesso para '.$cotacoes->count().' cotações!'
                : 'Ordem de compra gerada com sucesso!',
            'data' => $ordem->load(['fornecedor', 'cotacoes:id,numero,exercicio,data_abertura,criado_em', 'itens.produto']),
        ]);
    }

    /**
     * @param  Collection<int, Cotacao>  $cotacoes
     */
    private function consolidarCotacoesEmOrdemCompra($cotacoes): OrdemCompra
    {
        $cotacaoIds = $cotacoes->pluck('id')->map(fn ($id) => (int) $id)->all();

        $jaComOrdem = OrdemCompra::query()
            ->where(function ($q) use ($cotacaoIds): void {
                $q->whereIn('cotacao_id', $cotacaoIds)
                    ->orWhereHas('cotacoes', fn ($sub) => $sub->whereIn('cotacao.id', $cotacaoIds));
            })
            ->with('cotacoes:id,numero,exercicio,data_abertura,criado_em')
            ->first();

        if ($jaComOrdem) {
            throw ValidationException::withMessages([
                'cotacao_ids' => ['Uma ou mais cotações selecionadas já possuem ordem de compra emitida ('.$jaComOrdem->codigo.').'],
            ]);
        }

        $fornecedorUnicoId = null;
        $propostasPorCotacao = [];

        foreach ($cotacoes as $cotacao) {
            $convites = DB::table('cotacao_fornecedor')
                ->where('cotacao_id', $cotacao->id)
                ->whereNull('deletado_em')
                ->get();

            $propostasVencedoras = DB::table('cotacao_proposta')
                ->whereIn('cotacao_fornecedor_id', $convites->pluck('id'))
                ->where('vencedora', true)
                ->whereNull('deletado_em')
                ->get();

            if ($propostasVencedoras->isEmpty()) {
                throw ValidationException::withMessages([
                    'cotacao_ids' => ["A cotação {$cotacao->codigo} não possui proposta vencedora definida."],
                ]);
            }

            $conviteVencedor = $convites->firstWhere('id', $propostasVencedoras->first()->cotacao_fornecedor_id);
            $fornecedorId = $conviteVencedor ? (int) $conviteVencedor->fornecedor_id : null;

            if (! $fornecedorId) {
                throw ValidationException::withMessages([
                    'cotacao_ids' => ["Não foi possível identificar o fornecedor vencedor da cotação {$cotacao->codigo}."],
                ]);
            }

            if ($fornecedorUnicoId === null) {
                $fornecedorUnicoId = $fornecedorId;
            } elseif ($fornecedorUnicoId !== $fornecedorId) {
                throw ValidationException::withMessages([
                    'cotacao_ids' => ["Todas as cotações consolidadas devem ter o mesmo fornecedor vencedor (divergência em {$cotacao->codigo})."],
                ]);
            }

            $propostasPorCotacao[$cotacao->id] = $propostasVencedoras;
        }

        $primeiraCotacao = $cotacoes->first();
        $todasPropostas = collect($propostasPorCotacao)->flatten(1);

        return DB::transaction(function () use ($cotacoes, $primeiraCotacao, $fornecedorUnicoId, $propostasPorCotacao, $todasPropostas) {
            $primeiraProp = $todasPropostas->first();
            $condicaoId = $todasPropostas->pluck('condicao_pagamento_ofertada_id')->filter()->first()
                ?? CondicaoPagamento::where('status', true)->orderBy('id')->value('id');
            $frete = round((float) $todasPropostas->sum('valor_frete'), 2);
            $prazoEntrega = $todasPropostas->pluck('prazo_entrega')->filter(fn ($p) => $p !== null)->max();
            $exercicioOc = (int) now()->year;

            $proximoNumero = $this->nextNumero(
                'ordem_compra',
                $exercicioOc,
                (int) $primeiraCotacao->empresa_id,
                $primeiraCotacao->estabelecimento_id ? (int) $primeiraCotacao->estabelecimento_id : null,
            );

            $codigosOrigem = $cotacoes->pluck('codigo')->implode(', ');
            $observacao = $cotacoes->count() > 1
                ? "Ordem consolidada a partir das cotações: {$codigosOrigem}."
                : null;

            $ordem = OrdemCompra::create([
                'empresa_id' => $primeiraCotacao->empresa_id,
                'estabelecimento_id' => $primeiraCotacao->estabelecimento_id,
                'exercicio' => $exercicioOc,
                'numero' => $proximoNumero,
                'cotacao_id' => $primeiraCotacao->id,
                'solicitacao_produto_id' => $primeiraCotacao->solicitacao_produto_id,
                'fornecedor_id' => $fornecedorUnicoId,
                'comprador_responsavel_id' => $primeiraCotacao->comprador_responsavel_id,
                'condicao_pagamento_id' => $condicaoId,
                'prazo_entrega' => $prazoEntrega !== null ? (int) $prazoEntrega : null,
                'valor_frete' => $frete,
                'observacao' => $observacao,
                'status' => 'aberto',
                'data_emissao' => now(),
            ]);

            foreach ($cotacoes as $cotacao) {
                DB::table('ordem_compra_cotacao')->insertOrIgnore([
                    'ordem_compra_id' => $ordem->id,
                    'cotacao_id' => $cotacao->id,
                    'criado_em' => now(),
                ]);
            }

            $subtotalProdutos = 0.0;
            $totalImpostos = 0.0;

            foreach ($cotacoes as $cotacao) {
                $propostasVencedoras = $propostasPorCotacao[$cotacao->id];
                foreach ($cotacao->itens as $item) {
                    $propItem = $propostasVencedoras->firstWhere('cotacao_item_id', $item->id);
                    $preco = (float) ($propItem?->preco_unitario ?? 0);
                    $qtdDisp = $propItem?->quantidade_disponivel !== null ? (float) $propItem->quantidade_disponivel : null;
                    $qtd = ($qtdDisp !== null && $qtdDisp > 0) ? $qtdDisp : (float) ($item->quantidade_solicitada ?? 1);
                    $subtotal = round($preco * $qtd, 2);
                    $aliqIcms = (float) ($propItem?->aliquota_icms ?? 0);
                    $aliqIpi = (float) ($propItem?->aliquota_ipi ?? 0);
                    $imposto = $propItem?->valor_impostos !== null
                        ? (float) $propItem->valor_impostos
                        : round($subtotal * (($aliqIcms + $aliqIpi) / 100), 2);
                    $cfopPadrao = $item->produto?->fiscal?->cfop_codigo ?: '1102';

                    $subtotalProdutos += $subtotal;
                    $totalImpostos += $imposto;

                    OrdemCompraItem::create([
                        'ordem_compra_id' => $ordem->id,
                        'produto_id' => $item->produto_id,
                        'quantidade' => $qtd,
                        'preco_unitario' => $preco,
                        'aliquota_icms' => $aliqIcms,
                        'aliquota_ipi' => $aliqIpi,
                        'valor_impostos' => $imposto,
                        'cfop' => $cfopPadrao,
                        'complemento' => $cotacoes->count() > 1 ? "Origem: {$cotacao->codigo}" : null,
                        'prazo_entrega' => $propItem?->prazo_entrega ?? $item->prazo_entrega_sugerido,
                        'condicao_pagamento_confirmada_id' => $propItem?->condicao_pagamento_ofertada_id ?? $condicaoId,
                        'status' => 'pendente',
                    ]);
                }
            }

            $ordem->update([
                'valor_produtos' => round($subtotalProdutos, 2),
                'valor_impostos' => round($totalImpostos, 2),
                'valor_total' => round($subtotalProdutos + $totalImpostos + $frete, 2),
            ]);

            return $ordem;
        });
    }

    public function reenviarConvite(Request $request, int $id, int $fornecedorId): JsonResponse
    {
        $cotacao = $this->findOrFailById($id);

        $temItens = DB::table('cotacao_item')
            ->where('cotacao_id', $cotacao->id)
            ->whereNull('deletado_em')
            ->exists();

        if (! $temItens) {
            return response()->json([
                'message' => 'Inclua ao menos um produto na cotação antes de enviar o convite ao fornecedor.',
            ], 422);
        }

        $convite = DB::table('cotacao_fornecedor')
            ->where('cotacao_id', $cotacao->id)
            ->where('fornecedor_id', $fornecedorId)
            ->whereNull('deletado_em')
            ->first();

        if (! $convite) {
            return response()->json(['message' => 'Fornecedor não está convidado para esta cotação.'], 404);
        }

        $token = bin2hex(random_bytes(32));
        $numeroEnvios = ((int) $convite->numero_envios) + 1;

        DB::table('cotacao_fornecedor')
            ->where('id', $convite->id)
            ->update([
                'token_acesso_hash' => hash('sha256', strtolower($token), true),
                'token_expira_em' => $cotacao->data_encerramento ? Carbon::parse($cotacao->data_encerramento)->endOfDay() : now()->addDays(7),
                'data_envio' => now(),
                'numero_envios' => $numeroEnvios,
                'modificado_em' => now(),
            ]);

        $fornecedor = DB::table('fornecedor')->where('id', $fornecedorId)->first();
        $this->recordHistory($cotacao, 'envio', null, null, null, [
            'acao' => 'Convite enviado/reenviado',
            'fornecedor' => $fornecedor?->razao_social ?? ($fornecedor?->codigo ?? 'FOR'.str_pad((string) $fornecedorId, 3, '0', STR_PAD_LEFT)),
            'envio' => $numeroEnvios,
        ]);

        $fornecedorModel = Fornecedor::find($fornecedorId);
        if ($fornecedorModel && filled($fornecedorModel->email)) {
            try {
                Mail::to($fornecedorModel->email)->send(new CotacaoFornecedorMail($cotacao, $fornecedorModel, $token));
            } catch (\Throwable $e) {
                Log::warning("Falha ao enviar e-mail de convite de cotação para {$fornecedorModel->email}: ".$e->getMessage());
            }
        }

        $fornecedorNome = $fornecedor?->razao_social ?: 'fornecedor';
        if ($cotacao->comprador_responsavel_id) {
            app(NotificacaoService::class)->notificar(
                [$cotacao->comprador_responsavel_id],
                'cotacao',
                "Convite enviado para {$fornecedorNome} ({$cotacao->codigo})",
                "Convite de cotação {$cotacao->codigo} enviado com sucesso para {$fornecedorNome}.",
                $cotacao->estabelecimento_id,
                excluirAutor: true,
            );
        }

        return response()->json([
            'message' => 'Convite gerado com sucesso!',
            'data' => [
                'token' => $token,
                'link' => "/portal/cotacao/{$token}",
                'full_url' => url("/portal/cotacao/{$token}"),
                'fornecedor_id' => $fornecedorId,
                'fornecedor_nome' => $fornecedor?->razao_social,
                'numero_envios' => $numeroEnvios,
            ],
        ]);
    }
}

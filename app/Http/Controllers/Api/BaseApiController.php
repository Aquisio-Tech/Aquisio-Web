<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\HistoricoAlteracao;
use App\Models\NumeracaoDocumento;
use App\Support\CodigoPadrao;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

abstract class BaseApiController extends Controller
{
    abstract protected function model(): string;

    protected function storeRules(): array
    {
        return [];
    }

    protected function updateRules(int $id): array
    {
        return $this->storeRules();
    }

    protected function lookupColumn(): string
    {
        return 'id';
    }

    protected function orderColumn(): string
    {
        return 'id';
    }

    protected function indexQuery(): Builder
    {
        return $this->newQuery();
    }

    protected function applyIndexFilters(Builder $query): Builder
    {
        $table = $query->getModel()->getTable();
        $search = trim((string) request()->query('search', request()->query('q', '')));

        if ($search !== '') {
            $columns = match ($table) {
                'usuario' => ['nome', 'email', 'matricula'],
                'fornecedor' => ['codigo', 'razao_social', 'nome_fantasia', 'cnpj', 'cpf'],
                'produto' => ['codigo', 'nome', 'descricao', 'ncm'],
                'categoria' => ['codigo', 'nome'],
                'departamento' => ['codigo', 'nome'],
                'nota_fiscal' => ['chave_acesso', 'numero', 'serie'],
                'solicitacao_produto', 'cotacao', 'ordem_compra' => ['numero', 'status'],
                'condicao_pagamento' => ['codigo', 'descricao'],
                'unidade_medida' => ['codigo', 'sigla', 'descricao'],
                'modalidade_frete' => ['codigo', 'descricao'],
                'transportadora' => ['codigo', 'razao_social', 'nome_fantasia', 'cnpj'],
                default => [],
            };

            if ($columns !== []) {
                $searchLimpo = CodigoPadrao::limpar($search);
                $query->where(function (Builder $searchQuery) use ($columns, $search, $searchLimpo, $table): void {
                    foreach ($columns as $column) {
                        $searchQuery->orWhere($table.'.'.$column, 'like', '%'.$search.'%');
                        if ($searchLimpo !== '' && $searchLimpo !== mb_strtoupper($search) && in_array($column, ['codigo', 'matricula'], true)) {
                            $searchQuery->orWhere($table.'.'.$column, 'like', '%'.$searchLimpo.'%');
                        }
                    }

                    if (in_array($table, ['solicitacao_produto', 'cotacao', 'ordem_compra'], true)) {
                        if (preg_match('/^(?:SOL|COT|OC)?-?(\d{4})-?(\d{1,6})$/i', $search, $m) === 1 && (int) $m[1] >= 1900 && (int) $m[1] <= 2100) {
                            $searchQuery->orWhere(function (Builder $docQuery) use ($table, $m): void {
                                $docQuery->where($table.'.exercicio', (int) $m[1])
                                    ->where($table.'.numero', (int) $m[2]);
                            });
                        } elseif (preg_match('/^(?:SOL|COT|OC)-?0*(\d+)$/i', $search, $m) === 1) {
                            $searchQuery->orWhere($table.'.numero', (int) $m[1]);
                        }
                    }
                });
            }
        }

        if (($status = request()->query('status')) !== null && $status !== '') {
            $query->where($table.'.status', filter_var($status, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? $status);
        }

        if ($table === 'produto' && ($categoriaId = request()->query('categoria_id')) !== null && $categoriaId !== '') {
            $query->where($table.'.categoria_id', (int) $categoriaId);
        }

        foreach (['from' => '>=', 'to' => '<='] as $suffix => $operator) {
            if ($date = request()->query('date_'.$suffix)) {
                $query->whereDate($table.'.criado_em', $operator, $date);
            }
        }

        return $query;
    }

    protected function newQuery(): Builder
    {
        // Todos os models usam SoftDeletes (DELETED_AT = deletado_em),
        // portanto o escopo global ja exclui os registros removidos.
        $query = $this->model()::query();
        $context = app(EmpresaContext::class);
        $table = $query->getModel()->getTable();
        if (in_array($table, ['solicitacao_produto', 'cotacao', 'ordem_compra', 'nota_fiscal'], true) && $context->estabelecimentoId() === null) {
            throw ValidationException::withMessages(['estabelecimento_id' => ['Selecione um estabelecimento antes de acessar este recurso.']]);
        }
        if ($context->empresaId() !== null && in_array($table, ['categoria', 'condicao_pagamento', 'unidade_medida'], true)) {
            $query->where(function (Builder $catalogQuery) use ($table, $context): void {
                $catalogQuery->whereNull($table.'.empresa_id')->orWhere($table.'.empresa_id', $context->empresaId());
            });
        } elseif ($context->empresaId() !== null && in_array($table, ['usuario', 'departamento', 'produto', 'fornecedor', 'modalidade_frete', 'transportadora', 'solicitacao_produto', 'cotacao', 'ordem_compra', 'nota_fiscal'], true)) {
            $query->where($table.'.empresa_id', $context->empresaId());
        }
        if ($context->estabelecimentoId() !== null && in_array($table, ['solicitacao_produto', 'cotacao', 'ordem_compra', 'nota_fiscal'], true)) {
            $query->where($table.'.estabelecimento_id', $context->estabelecimentoId());
        }

        return $query;
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        return $data;
    }

    protected function persistData(array $data): array
    {
        unset($data['itens'], $data['fornecedores'], $data['ordens_compra']);
        unset($data['empresa_id'], $data['estabelecimento_id']);

        return $data;
    }

    protected function recordHistory(Model $record, string $evento, ?string $campo = null, mixed $anterior = null, mixed $atual = null, ?array $detalhes = null): void
    {
        $userId = Auth::id();
        if (! $userId) {
            return;
        }

        try {
            HistoricoAlteracao::create([
                'entidade' => $record->getTable(),
                'entidade_id' => $record->getKey(),
                'usuario_responsavel_id' => $userId,
                'evento' => $evento,
                'campo_alterado' => $campo,
                'valor_anterior' => $anterior !== null ? (string) $anterior : null,
                'valor_atual' => $atual !== null ? (string) $atual : null,
                'detalhes' => $detalhes,
            ]);
        } catch (\Throwable) {
            // Não bloqueia persistência caso a tabela não suporte auditoria
        }
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $this->recordHistory($record, 'criacao', null, null, null, ['acao' => 'Cadastro inicial']);
    }

    protected function beforeStore(Request $request): void {}

    protected array $pendingOriginalAttributes = [];

    protected array $pendingChangedAttributes = [];

    protected function afterUpdate(Model $record, Request $request): void
    {
        $changes = array_merge($this->pendingChangedAttributes, $record->getChanges());
        unset($changes['modificado_em'], $changes['updated_at']);

        if (array_key_exists('status', $changes)) {
            $novoStatus = (bool) $changes['status'];
            $this->recordHistory(
                $record,
                $novoStatus ? 'reativacao' : 'inativacao',
                'status',
                $novoStatus ? 'Inativo' : 'Ativo',
                $novoStatus ? 'Ativo' : 'Inativo',
                ['acao' => $novoStatus ? 'Ativação de cadastro' : 'Inativação de cadastro']
            );
            unset($changes['status']);
        }

        foreach ($changes as $field => $newValue) {
            if (in_array($field, ['senha', 'password', 'remember_token', 'two_factor_secret', 'two_factor_recovery_codes'], true)) {
                $this->recordHistory(
                    $record,
                    'edicao',
                    'senha',
                    null,
                    null,
                    ['acao' => 'Redefinição de senha', 'campo' => 'senha']
                );

                continue;
            }

            $oldValue = array_key_exists($field, $this->pendingOriginalAttributes)
                ? $this->pendingOriginalAttributes[$field]
                : $record->getOriginal($field);
            $detalhes = ['campo' => $field];
            if ($field === 'status') {
                $motivo = $request->input('motivo_cancelamento') ?? $request->input('observacao');
                if (is_string($motivo) && trim($motivo) !== '') {
                    $detalhes['motivo'] = trim($motivo);
                }
            }
            $this->recordHistory(
                $record,
                'edicao',
                $field,
                is_scalar($oldValue) ? (string) $oldValue : null,
                is_scalar($newValue) ? (string) $newValue : null,
                $detalhes
            );
        }
    }

    protected function afterDestroy(Model $record): void
    {
        $this->recordHistory($record, 'exclusao', null, null, null, ['acao' => 'Exclusão de registro']);
    }

    protected function loadRelations(Model $record): Model
    {
        return $record;
    }

    protected function serialize(mixed $record): mixed
    {
        return $record;
    }

    protected function authorizeAction(string $ability, mixed $arguments = null): void
    {
        $modelClass = $this->model();
        if (Gate::getPolicyFor($modelClass) !== null) {
            $target = $arguments ?? $modelClass;
            Gate::authorize($ability, $target);
        }
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorizeAction('viewAny');

        $perPageRaw = $request->query('per_page');
        $query = $this->applyIndexFilters($this->indexQuery());

        if ($perPageRaw === '0' || $perPageRaw === 'all' || $perPageRaw === 'false') {
            $items = $query
                ->orderBy($this->orderColumn())
                ->get()
                ->map(fn ($item) => $this->serialize($item))
                ->values();

            return response()->json(['data' => $items]);
        }

        $perPage = (int) ($perPageRaw ?? 15);
        $perPage = min(500, max(1, $perPage));

        $paginator = $query->orderBy($this->orderColumn())->paginate($perPage);

        return response()->json([
            'data' => collect($paginator->items())
                ->map(fn ($item) => $this->serialize($item))
                ->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorizeAction('create');

        $data = $this->validated($this->prepareData($request->all()), $this->storeRules());
        $this->assertTenantRelations($data);

        $record = DB::transaction(function () use ($data, $request) {
            $record = $this->model()::make();
            $this->beforeStore($request);
            $this->fillAndSave($record, $this->persistData($data));
            $this->afterStore($record, $request);

            return $record;
        });

        return response()->json(['data' => $this->serialize($this->loadRelations($record))], 201);
    }

    public function show($id): JsonResponse
    {
        $record = $this->findOrFailById($id);
        $this->authorizeAction('view', $record);

        return response()->json(['data' => $this->serialize($this->loadRelations($record))]);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $record = $this->findOrFailById($id);
        $this->assertCatalogRecordIsOwned($record);
        $this->authorizeAction('update', $record);

        $data = $this->validated($this->prepareData($request->all(), true), $this->updateRules((int) $record->id));
        $this->assertTenantRelations($data);

        DB::transaction(function () use ($record, $data, $request) {
            $this->pendingOriginalAttributes = $record->getOriginal();
            $this->pendingChangedAttributes = [];
            $this->fillAndSave($record, $this->persistData($data));
            $this->afterUpdate($record, $request);
            $this->pendingOriginalAttributes = [];
            $this->pendingChangedAttributes = [];
        });

        return response()->json(['data' => $this->serialize($this->loadRelations($record))]);
    }

    public function destroy($id): Response
    {
        $record = $this->findOrFailById($id);
        $this->assertCatalogRecordIsOwned($record);
        $this->authorizeAction('delete', $record);

        DB::transaction(function () use ($record) {
            // SoftDeletes com DELETED_AT = deletado_em grava o soft delete
            // na coluna correta sem necessidade de query manual.
            $record->delete();

            $this->afterDestroy($record);
        });

        return response()->noContent();
    }

    protected function findOrFailById($id): Model
    {
        return $this->newQuery()
            ->where($this->lookupColumn(), $id)
            ->firstOrFail();
    }

    protected function validated(array $data, array $rules): array
    {
        return Validator::make($data, $rules)->validate();
    }

    /**
     * Existence validation is not tenant validation. Reject foreign keys that
     * point to records owned by another company before persisting relationships.
     */
    protected function assertTenantRelations(array $data, bool $requireContext = true): void
    {
        $empresaId = app(EmpresaContext::class)->empresaId();
        if ($requireContext && $empresaId === null) {
            throw ValidationException::withMessages(['empresa_id' => ['O contexto da empresa é obrigatório.']]);
        }
        if ($requireContext && app(EmpresaContext::class)->estabelecimentoId() === null && in_array($this->model()::query()->getModel()->getTable(), ['solicitacao_produto', 'cotacao', 'ordem_compra', 'nota_fiscal'], true)) {
            throw ValidationException::withMessages(['estabelecimento_id' => ['O estabelecimento selecionado é obrigatório.']]);
        }

        if ($empresaId === null) {
            return;
        }

        $relations = [
            'usuario_id' => 'usuario',
            'usuario_responsavel_id' => 'usuario',
            'comprador_responsavel_id' => 'usuario',
            'aprovador_id' => 'usuario',
            'departamento_id' => 'departamento',
            'departamento_solicitante_id' => 'departamento',
            'usuario_solicitante_id' => 'usuario',
            'categoria_id' => 'categoria',
            'unidade_medida_id' => 'unidade_medida',
            'produto_id' => 'produto',
            'fornecedor_id' => 'fornecedor',
            'condicao_pagamento_id' => 'condicao_pagamento',
            'condicao_pagamento_confirmada_id' => 'condicao_pagamento',
            'condicao_pagamento_sugerida_id' => 'condicao_pagamento',
            'condicao_pagamento_ofertada_id' => 'condicao_pagamento',
            'modalidade_frete_id' => 'modalidade_frete',
            'transportadora_id' => 'transportadora',
            'solicitacao_produto_id' => 'solicitacao_produto',
            'cotacao_id' => 'cotacao',
            'ordem_compra_id' => 'ordem_compra',
        ];

        foreach ($relations as $field => $table) {
            if (array_key_exists($field, $data) && $data[$field] !== null && ! $this->belongsToEmpresa($table, $data[$field], $empresaId)) {
                throw ValidationException::withMessages([$field => ['O registro informado não pertence à empresa selecionada.']]);
            }
        }

        foreach (['fornecedores' => 'fornecedor', 'ordens_compra' => 'ordem_compra'] as $field => $table) {
            foreach ((array) ($data[$field] ?? []) as $id) {
                if (! $this->belongsToEmpresa($table, $id, $empresaId)) {
                    throw ValidationException::withMessages([$field => ['Um dos registros informados não pertence à empresa selecionada.']]);
                }
            }
        }

        foreach ((array) ($data['itens'] ?? []) as $item) {
            $this->assertTenantRelations($item, false);

            foreach (['solicitacao_produto_item_id' => 'solicitacao_produto_item', 'ordem_compra_item_id' => 'ordem_compra_item'] as $field => $table) {
                if (isset($item[$field]) && ! $this->childBelongsToEmpresa($table, $item[$field], $empresaId)) {
                    throw ValidationException::withMessages([$field => ['O item informado não pertence à empresa selecionada.']]);
                }
            }
        }
    }

    private function belongsToEmpresa(string $table, mixed $id, int $empresaId): bool
    {
        if ($table === 'transportadora') {
            return DB::table('transportadora')->where('id', $id)->where('status', true)->whereNull('deletado_em')->exists();
        }

        $query = DB::table($table)->where('id', $id);

        if (in_array($table, ['categoria', 'condicao_pagamento', 'unidade_medida', 'modalidade_frete'], true)) {
            $query->where(function ($relationQuery) use ($empresaId): void {
                $relationQuery->whereNull('empresa_id')->orWhere('empresa_id', $empresaId);
            });
        } elseif ($table === 'usuario') {
            $query->where(function ($userQuery) use ($empresaId): void {
                $userQuery->where('empresa_id', $empresaId)
                    ->orWhereNull('empresa_id')
                    ->orWhereExists(function ($sub) use ($empresaId): void {
                        $sub->select(DB::raw(1))
                            ->from('usuario_estabelecimento')
                            ->join('estabelecimento', 'estabelecimento.id', '=', 'usuario_estabelecimento.estabelecimento_id')
                            ->whereColumn('usuario_estabelecimento.usuario_id', 'usuario.id')
                            ->where('estabelecimento.empresa_id', $empresaId)
                            ->where('usuario_estabelecimento.status', true);
                    });
            });
        } else {
            $query->where('empresa_id', $empresaId);
        }

        return $query->exists();
    }

    private function assertCatalogRecordIsOwned(Model $record): void
    {
        $empresaId = app(EmpresaContext::class)->empresaId();

        if (! in_array($record->getTable(), ['categoria', 'condicao_pagamento', 'unidade_medida'], true)) {
            return;
        }

        if ($record->getTable() === 'categoria' && (bool) ($record->getAttribute('reservada') ?? false)) {
            throw ValidationException::withMessages([
                'nome' => ['A categoria reservada Transportadora não pode ser alterada ou inativada.'],
            ]);
        }

        if ($empresaId === null || ($record->empresa_id !== null && (int) $record->empresa_id !== $empresaId)) {
            throw new AccessDeniedHttpException('O registro selecionado não pertence à empresa ativa.');
        }
    }

    private function childBelongsToEmpresa(string $table, mixed $id, int $empresaId): bool
    {
        $parentTable = $table === 'ordem_compra_item' ? 'ordem_compra' : 'solicitacao_produto';
        $foreignKey = $table === 'ordem_compra_item' ? 'ordem_compra_id' : 'solicitacao_produto_id';

        return DB::table($table)
            ->join($parentTable, $parentTable.'.id', '=', $table.'.'.$foreignKey)
            ->where($table.'.id', $id)
            ->where($parentTable.'.empresa_id', $empresaId)
            ->exists();
    }

    protected function fillAndSave(Model $record, array $data): Model
    {
        $user = Auth::user();
        $context = app(EmpresaContext::class);
        $isNew = ! $record->exists;

        if ($user !== null && in_array($record->getTable(), ['usuario', 'departamento', 'produto', 'fornecedor', 'modalidade_frete', 'transportadora', 'solicitacao_produto', 'cotacao', 'ordem_compra', 'nota_fiscal'], true)) {
            $ownership = ['empresa_id' => $context->empresaId() ?? $user->empresa_id];
            if (in_array($record->getTable(), ['solicitacao_produto', 'cotacao', 'ordem_compra', 'nota_fiscal'], true)) {
                if ($context->estabelecimentoId() === null) {
                    throw ValidationException::withMessages(['estabelecimento_id' => ['O estabelecimento selecionado é obrigatório.']]);
                }
                $ownership['estabelecimento_id'] = $context->estabelecimentoId();
            }
            $record->forceFill(array_filter($ownership, static fn ($value): bool => $value !== null));
        }

        // PK nativa 'id' + timestamps criado_em/modificado_em via consts
        // dos models: Eloquent gerencia chaves e datas sem workarounds.
        $record->fill($data);
        if ($isNew && in_array($record->getTable(), ['categoria', 'condicao_pagamento', 'unidade_medida'], true)) {
            $record->forceFill(['empresa_id' => $context->empresaId() ?? $user?->empresa_id]);
        }
        $record->save();
        $this->pendingChangedAttributes = array_merge($this->pendingChangedAttributes, $record->getChanges());

        // Rehidrata campos com default do banco (ex.: status) apos salvar.
        return $record->refresh();
    }

    protected function nextNumero(
        string $table,
        ?int $exercicio = null,
        ?int $empresaIdOverride = null,
        ?int $estabelecimentoIdOverride = null,
    ): int {
        $context = app(EmpresaContext::class);
        $empresaId = $empresaIdOverride ?? $context->empresaId();
        if ($empresaId === null) {
            throw ValidationException::withMessages([
                'empresa_id' => ['O contexto da empresa é obrigatório para gerar a numeração.'],
            ]);
        }

        $estabelecimentoId = $estabelecimentoIdOverride ?? $context->estabelecimentoId();
        $ano = $exercicio ?: (int) now()->year;
        $tipo = match ($table) {
            'solicitacao_produto' => 'solicitacao',
            'cotacao' => 'cotacao',
            'ordem_compra' => 'ordem_compra',
            'nota_fiscal' => 'nota_fiscal',
            default => throw new \InvalidArgumentException('Tabela sem numeração configurada: '.$table),
        };

        return DB::transaction(function () use ($table, $empresaId, $estabelecimentoId, $tipo, $ano): int {
            DB::table('numeracao_documento')->insertOrIgnore([
                'empresa_id' => $empresaId,
                'estabelecimento_id' => $estabelecimentoId,
                'tipo' => $tipo,
                'exercicio' => $ano,
                'proximo_numero' => 1,
            ]);
            $sequence = NumeracaoDocumento::query()
                ->where('empresa_id', $empresaId)
                ->where('estabelecimento_id', $estabelecimentoId)
                ->where('tipo', $tipo)
                ->where('exercicio', $ano)
                ->lockForUpdate()
                ->firstOrFail();

            $maxQuery = DB::table($table)->where('empresa_id', $empresaId);
            if ($estabelecimentoId !== null && Schema::hasColumn($table, 'estabelecimento_id')) {
                $maxQuery->where('estabelecimento_id', $estabelecimentoId);
            }
            if (Schema::hasColumn($table, 'exercicio')) {
                $maxQuery->where('exercicio', $ano);
            }
            $maxExistente = (int) $maxQuery->max('numero');

            $number = max((int) $sequence->proximo_numero, $maxExistente + 1);
            $sequence->update(['proximo_numero' => $number + 1]);

            return $number;
        });
    }

    /**
     * Front envia 'codigo' para documentos numericos (solicitacao, cotacao,
     * ordem de compra, nota fiscal); no schema a coluna real e 'numero'.
     */
    protected function mapCodigoParaNumero(array $data, bool $isUpdate): array
    {
        if (! $isUpdate && empty($data['numero']) && isset($data['codigo']) && is_numeric($data['codigo'])) {
            $data['numero'] = (int) $data['codigo'];
        }

        return $data;
    }

    protected function normalizeStatus(array $data): array
    {
        if (isset($data['status']) && is_string($data['status'])) {
            $data['status'] = in_array(mb_strtolower(trim($data['status'])), ['ativo', 'active', 'true', '1'], true);
        }

        return $data;
    }

    protected function syncChildrenWithModel(string $modelClass, string $foreignKey, int $parentId, array $rows, ?string $matchKey = null): void
    {
        $model = new $modelClass;
        $query = $modelClass::query();

        if (in_array(SoftDeletes::class, class_uses_recursive($model), true)) {
            $query->withTrashed();
        }

        if ($matchKey === null) {
            $query->where($foreignKey, $parentId)->get()->each->delete();

            foreach ($rows as $row) {
                $child = new $modelClass;
                $child->fill($row);
                $child->setAttribute($foreignKey, $parentId);
                $child->save();
            }

            return;
        }

        $incoming = collect($rows)->keyBy($matchKey);

        $existentes = $query
            ->where($foreignKey, $parentId)
            ->whereIn($matchKey, $incoming->keys()->all())
            ->get()
            ->keyBy($matchKey);

        foreach ($incoming as $key => $row) {
            if (isset($existentes[$key])) {
                $child = $existentes[$key];
                $child->fill($row);
                $child->setAttribute($foreignKey, $parentId);
                if (in_array(SoftDeletes::class, class_uses_recursive($child), true)) {
                    $child->restore();
                }
                $child->save();
            } else {
                $child = new $modelClass;
                $child->fill($row);
                $child->setAttribute($foreignKey, $parentId);
                $child->save();
            }
        }

        $removidos = $modelClass::query()
            ->where($foreignKey, $parentId)
            ->whereNotIn($matchKey, $incoming->keys()->all())
            ->get();

        $removidos->each->delete();
    }
}

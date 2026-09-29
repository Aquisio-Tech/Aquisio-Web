<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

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

    protected function newQuery(): Builder
    {
        // Todos os models usam SoftDeletes (DELETED_AT = deletado_em),
        // portanto o escopo global ja exclui os registros removidos.
        return $this->model()::query();
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        return $data;
    }

    protected function persistData(array $data): array
    {
        unset($data['itens'], $data['fornecedores'], $data['ordens_compra']);

        return $data;
    }

    protected function afterStore(Model $record, Request $request): void
    {
        //
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        //
    }

    protected function afterDestroy(Model $record): void
    {
        //
    }

    protected function loadRelations(Model $record): Model
    {
        return $record;
    }

    protected function serialize(mixed $record): mixed
    {
        return $record;
    }

    public function index(Request $request): JsonResponse
    {
        $perPage = (int) $request->query('per_page', 0);

        if ($perPage > 0) {
            $perPage = min(500, max(1, $perPage));
            $paginator = $this->indexQuery()->orderBy($this->orderColumn())->paginate($perPage);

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

        $items = $this->indexQuery()
            ->orderBy($this->orderColumn())
            ->get()
            ->map(fn ($item) => $this->serialize($item))
            ->values();

        return response()->json(['data' => $items]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($this->prepareData($request->all()), $this->storeRules());

        $record = DB::transaction(function () use ($data, $request) {
            $record = $this->model()::make();
            $this->fillAndSave($record, $this->persistData($data));
            $this->afterStore($record, $request);

            return $record;
        });

        return response()->json(['data' => $this->serialize($this->loadRelations($record))], 201);
    }

    public function show($id): JsonResponse
    {
        $record = $this->findOrFailById($id);

        return response()->json(['data' => $this->serialize($this->loadRelations($record))]);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $record = $this->findOrFailById($id);

        $data = $this->validated($this->prepareData($request->all(), true), $this->updateRules((int) $record->id));

        DB::transaction(function () use ($record, $data, $request) {
            $this->fillAndSave($record, $this->persistData($data));
            $this->afterUpdate($record, $request);
        });

        return response()->json(['data' => $this->serialize($this->loadRelations($record))]);
    }

    public function destroy($id): Response
    {
        $record = $this->findOrFailById($id);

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

    protected function fillAndSave(Model $record, array $data): Model
    {
        // PK nativa 'id' + timestamps criado_em/modificado_em via consts
        // dos models: Eloquent gerencia chaves e datas sem workarounds.
        $record->fill($data)->save();

        // Rehidrata campos com default do banco (ex.: status) apos salvar.
        return $record->refresh();
    }

    protected function nextNumero(string $table): int
    {
        return (int) DB::table($table)->max('numero') + 1;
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

    protected function syncChildren(string $table, string $foreignKey, int $parentId, array $rows, ?string $matchKey = null): void
    {
        if ($matchKey === null) {
            DB::table($table)
                ->where($foreignKey, $parentId)
                ->whereNull('deletado_em')
                ->update(['deletado_em' => now(), 'modificado_em' => now()]);

            foreach ($rows as $row) {
                DB::table($table)->insert($this->childData($foreignKey, $parentId, $row));
            }

            return;
        }

        $incoming = collect($rows)->keyBy($matchKey);

        $existentes = DB::table($table)
            ->where($foreignKey, $parentId)
            ->whereIn($matchKey, $incoming->keys()->all())
            ->get()
            ->keyBy(fn ($row) => $row->{$matchKey});

        foreach ($incoming as $key => $row) {
            $data = $this->childData($foreignKey, $parentId, $row);

            if (isset($existentes[$key])) {
                unset($data['criado_em']);
                $data['modificado_em'] = now();

                if ($existentes[$key]->deletado_em !== null) {
                    $data['deletado_em'] = null;
                }

                DB::table($table)->where('id', $existentes[$key]->id)->update($data);
            } else {
                DB::table($table)->insert($data);
            }
        }

        $removidos = DB::table($table)
            ->where($foreignKey, $parentId)
            ->whereNull('deletado_em')
            ->whereNotIn($matchKey, $incoming->keys()->all())
            ->pluck('id');

        if ($removidos->isNotEmpty()) {
            DB::table($table)
                ->whereIn('id', $removidos)
                ->update(['deletado_em' => now(), 'modificado_em' => now()]);
        }
    }

    protected function childData(string $foreignKey, int $parentId, array $row): array
    {
        return array_merge($row, [
            $foreignKey => $parentId,
            'criado_em' => now(),
            'modificado_em' => now(),
        ]);
    }
}

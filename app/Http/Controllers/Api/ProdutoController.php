<?php

namespace App\Http\Controllers\Api;

use App\Models\Produto;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\Rule;

class ProdutoController extends BaseApiController
{
    protected function model(): string
    {
        return Produto::class;
    }

    protected function orderColumn(): string
    {
        return 'nome';
    }

    protected function indexQuery(): Builder
    {
        return $this->newQuery()->with(['categoria', 'unidades.unidadeMedida']);
    }

    protected function loadRelations(Model $record): Model
    {
        return $record->load(['categoria', 'unidades.unidadeMedida']);
    }

    protected function storeRules(): array
    {
        return [
            'codigo' => ['required', 'string', 'max:50', Rule::unique('produto', 'codigo')->whereNull('deletado_em')],
            'nome' => ['required', 'string', 'max:150'],
            'descricao' => ['nullable', 'string'],
            'categoria_id' => ['required', 'integer', 'exists:categoria,id'],
            'ncm' => ['nullable', 'digits:8'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'codigo' => ['sometimes', 'string', 'max:50', Rule::unique('produto', 'codigo')->ignore($id)->whereNull('deletado_em')],
            'nome' => ['sometimes', 'string', 'max:150'],
            'descricao' => ['sometimes', 'nullable', 'string'],
            'categoria_id' => ['sometimes', 'integer', 'exists:categoria,id'],
            'ncm' => ['sometimes', 'nullable', 'digits:8'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->normalizeStatus(parent::prepareData($data, $isUpdate));

        // Front mock usa 'descricao' como nome do produto; o schema real
        // tem 'nome' (obrigatorio) e 'descricao' (texto livre opcional).
        if (empty($data['nome']) && isset($data['descricao']) && is_string($data['descricao']) && trim($data['descricao']) !== '') {
            $data['nome'] = trim($data['descricao']);
        }

        if (! $isUpdate && (! isset($data['codigo']) || trim((string) $data['codigo']) === '')) {
            $data['codigo'] = $this->generateNextCodigo();
        }

        return $data;
    }

    /**
     * Gera o proximo codigo sequencial no formato P-0001, incluindo os
     * registros removidos, pois o indice unico de codigo os considera.
     */
    private function generateNextCodigo(): string
    {
        $lastNumber = Produto::withTrashed()
            ->where('codigo', 'like', 'P-%')
            ->pluck('codigo')
            ->map(fn (string $codigo): int => (int) substr($codigo, 2))
            ->max() ?? 0;

        return 'P-'.str_pad((string) ($lastNumber + 1), 4, '0', STR_PAD_LEFT);
    }
}

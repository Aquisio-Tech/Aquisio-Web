<?php

namespace App\Http\Controllers\Api;

use App\Models\Categoria;
use App\Support\CodigoPadrao;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Validation\Rule;

class CategoriaController extends BaseApiController
{
    protected function model(): string
    {
        return Categoria::class;
    }

    protected function orderColumn(): string
    {
        return 'nome';
    }

    protected function indexQuery(): Builder
    {
        return $this->newQuery()->withCount(['produtos as produtos_vinculados' => fn ($q) => $q->whereNull('produto.deletado_em')]);
    }

    protected function storeRules(): array
    {
        $empresaId = app(EmpresaContext::class)->empresaId();

        return [
            'codigo' => ['sometimes', 'nullable', 'string', 'max:30', Rule::unique('categoria', 'codigo')->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))],
            'nome' => ['required', 'string', 'max:100', Rule::unique('categoria', 'nome')->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(int $id): array
    {
        $empresaId = app(EmpresaContext::class)->empresaId();

        return [
            'codigo' => ['sometimes', 'nullable', 'string', 'max:30', Rule::unique('categoria', 'codigo')->ignore($id)->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))],
            'nome' => ['sometimes', 'string', 'max:100', Rule::unique('categoria', 'nome')->ignore($id)->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->normalizeStatus(parent::prepareData($data, $isUpdate));

        if (! $isUpdate && (! isset($data['codigo']) || trim((string) $data['codigo']) === '')) {
            $data['codigo'] = CodigoPadrao::proximoSequencial(
                'categoria',
                'codigo',
                'CAT',
                app(EmpresaContext::class)->empresaId(),
                3,
                true,
            );
        } elseif ($isUpdate && array_key_exists('codigo', $data) && trim((string) $data['codigo']) === '') {
            unset($data['codigo']);
        }

        return $data;
    }
}

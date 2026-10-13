<?php

namespace App\Http\Controllers\Api;

use App\Models\Categoria;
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
        return [
            'nome' => ['required', 'string', 'max:100', Rule::unique('categoria', 'nome')->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', app(EmpresaContext::class)->empresaId()))],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'nome' => ['sometimes', 'string', 'max:100', Rule::unique('categoria', 'nome')->ignore($id)->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', app(EmpresaContext::class)->empresaId()))],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        return $this->normalizeStatus(parent::prepareData($data, $isUpdate));
    }
}

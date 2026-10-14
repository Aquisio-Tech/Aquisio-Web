<?php

namespace App\Http\Controllers\Api;

use App\Models\Departamento;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Validation\Rule;

class DepartamentoController extends BaseApiController
{
    protected function model(): string
    {
        return Departamento::class;
    }

    protected function orderColumn(): string
    {
        return 'nome';
    }

    protected function storeRules(): array
    {
        return [
            'codigo' => ['required', 'string', 'max:30', Rule::unique('departamento', 'codigo')->whereNull('deletado_em')->where('empresa_id', app(EmpresaContext::class)->empresaId())],
            'nome' => ['required', 'string', 'max:100', Rule::unique('departamento', 'nome')->whereNull('deletado_em')->where('empresa_id', app(EmpresaContext::class)->empresaId())],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'codigo' => ['sometimes', 'string', 'max:30', Rule::unique('departamento', 'codigo')->ignore($id)->whereNull('deletado_em')->where('empresa_id', app(EmpresaContext::class)->empresaId())],
            'nome' => ['sometimes', 'string', 'max:100', Rule::unique('departamento', 'nome')->ignore($id)->whereNull('deletado_em')->where('empresa_id', app(EmpresaContext::class)->empresaId())],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        return $this->normalizeStatus(parent::prepareData($data, $isUpdate));
    }
}

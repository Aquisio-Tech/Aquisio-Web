<?php

namespace App\Http\Controllers\Api;

use App\Models\Departamento;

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
            'codigo' => ['required', 'string', 'max:30', 'unique:departamento,codigo'],
            'nome' => ['required', 'string', 'max:100', 'unique:departamento,nome'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'codigo' => ['sometimes', 'string', 'max:30', 'unique:departamento,codigo,'.$id],
            'nome' => ['sometimes', 'string', 'max:100', 'unique:departamento,nome,'.$id],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        return $this->normalizeStatus(parent::prepareData($data, $isUpdate));
    }
}

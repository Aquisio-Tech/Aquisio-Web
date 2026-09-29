<?php

namespace App\Http\Controllers\Api;

use App\Models\Fornecedor;

class FornecedorController extends BaseApiController
{
    protected function model(): string
    {
        return Fornecedor::class;
    }

    protected function orderColumn(): string
    {
        return 'razao_social';
    }

    protected function storeRules(): array
    {
        return [
            'razao_social' => ['required', 'string', 'max:255'],
            'nome_fantasia' => ['nullable', 'string', 'max:255'],
            'cnpj' => ['required', 'digits:14', 'unique:fornecedor,cnpj'],
            'email' => ['nullable', 'email', 'max:255'],
            'telefone' => ['nullable', 'string', 'max:30'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'razao_social' => ['sometimes', 'string', 'max:255'],
            'nome_fantasia' => ['sometimes', 'nullable', 'string', 'max:255'],
            'cnpj' => ['sometimes', 'digits:14', 'unique:fornecedor,cnpj,'.$id],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'telefone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->normalizeStatus(parent::prepareData($data, $isUpdate));

        if (isset($data['cnpj'])) {
            $data['cnpj'] = preg_replace('/\D/', '', (string) $data['cnpj']);
        }

        return $data;
    }
}

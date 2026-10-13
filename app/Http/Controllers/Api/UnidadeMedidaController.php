<?php

namespace App\Http\Controllers\Api;

use App\Models\UnidadeMedida;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Validation\Rule;

class UnidadeMedidaController extends BaseApiController
{
    protected function model(): string
    {
        return UnidadeMedida::class;
    }

    protected function orderColumn(): string
    {
        return 'sigla';
    }

    protected function storeRules(): array
    {
        return [
            'sigla' => ['required', 'string', 'max:10', Rule::unique('unidade_medida', 'sigla')->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', app(EmpresaContext::class)->empresaId()))],
            'descricao' => ['required', 'string', 'max:100'],
            'tipo' => ['required', 'string', 'max:30'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'sigla' => ['sometimes', 'string', 'max:10', Rule::unique('unidade_medida', 'sigla')->ignore($id)->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', app(EmpresaContext::class)->empresaId()))],
            'descricao' => ['sometimes', 'string', 'max:100'],
            'tipo' => ['sometimes', 'string', 'max:30'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->normalizeStatus(parent::prepareData($data, $isUpdate));

        // Front mock usa 'nome'/'simbolo'; colunas reais sao 'descricao'/'sigla'.
        if (empty($data['descricao']) && isset($data['nome']) && is_string($data['nome']) && trim($data['nome']) !== '') {
            $data['descricao'] = trim($data['nome']);
        }

        if (empty($data['sigla']) && isset($data['simbolo']) && is_string($data['simbolo']) && trim($data['simbolo']) !== '') {
            $data['sigla'] = trim($data['simbolo']);
        }

        return $data;
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Models\UnidadeMedida;
use App\Support\CodigoPadrao;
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
        $empresaId = app(EmpresaContext::class)->empresaId();

        return [
            'codigo' => ['sometimes', 'nullable', 'string', 'max:30', Rule::unique('unidade_medida', 'codigo')->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))],
            'sigla' => ['required', 'string', 'max:10', Rule::unique('unidade_medida', 'sigla')->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))],
            'descricao' => ['required', 'string', 'max:100'],
            'tipo' => ['required', 'string', 'max:30'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(int $id): array
    {
        $empresaId = app(EmpresaContext::class)->empresaId();

        return [
            'codigo' => ['sometimes', 'nullable', 'string', 'max:30', Rule::unique('unidade_medida', 'codigo')->ignore($id)->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))],
            'sigla' => ['sometimes', 'string', 'max:10', Rule::unique('unidade_medida', 'sigla')->ignore($id)->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))],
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

        if (! $isUpdate && (! isset($data['codigo']) || trim((string) $data['codigo']) === '')) {
            $data['codigo'] = CodigoPadrao::proximoSequencial(
                'unidade_medida',
                'codigo',
                'UM',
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

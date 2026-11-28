<?php

namespace App\Http\Controllers\Api;

use App\Models\CondicaoPagamento;
use App\Support\CodigoPadrao;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Validation\Rule;

class CondicaoPagamentoController extends BaseApiController
{
    protected function model(): string
    {
        return CondicaoPagamento::class;
    }

    protected function orderColumn(): string
    {
        return 'codigo';
    }

    protected function storeRules(): array
    {
        return [
            'codigo' => ['required', 'string', 'max:30', Rule::unique('condicao_pagamento', 'codigo')->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', app(EmpresaContext::class)->empresaId()))],
            'descricao' => ['required', 'string', 'max:255'],
            'dias_medio' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'codigo' => ['sometimes', 'string', 'max:30', Rule::unique('condicao_pagamento', 'codigo')->ignore($id)->whereNull('deletado_em')->where(fn ($query) => $query->whereNull('empresa_id')->orWhere('empresa_id', app(EmpresaContext::class)->empresaId()))],
            'descricao' => ['sometimes', 'string', 'max:255'],
            'dias_medio' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->normalizeStatus(parent::prepareData($data, $isUpdate));

        if (! $isUpdate && (! isset($data['codigo']) || trim((string) $data['codigo']) === '')) {
            $data['codigo'] = CodigoPadrao::proximoSequencial(
                'condicao_pagamento',
                'codigo',
                'CP',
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

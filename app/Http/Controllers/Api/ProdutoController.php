<?php

namespace App\Http\Controllers\Api;

use App\Models\Produto;
use Illuminate\Database\Eloquent\Builder;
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
        return $this->newQuery()->with('categoria');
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

        return $data;
    }
}

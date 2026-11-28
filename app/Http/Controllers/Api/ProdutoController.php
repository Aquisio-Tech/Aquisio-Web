<?php

namespace App\Http\Controllers\Api;

use App\Models\Produto;
use App\Models\ProdutoUnidade;
use App\Models\UnidadeMedida;
use App\Support\CodigoPadrao;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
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
        return $this->newQuery()->with(['categoria', 'fiscal', 'unidades.unidadeMedida']);
    }

    protected function loadRelations(Model $record): Model
    {
        return $record->load(['categoria', 'fiscal', 'unidades.unidadeMedida']);
    }

    protected function storeRules(): array
    {
        $empresaId = app(EmpresaContext::class)->empresaId();

        return [
            'codigo' => ['required', 'string', 'max:50', Rule::unique('produto', 'codigo')->where('empresa_id', $empresaId)->whereNull('deletado_em')],
            'nome' => ['required', 'string', 'max:150'],
            'descricao' => ['nullable', 'string'],
            'categoria_id' => ['required', 'integer', 'exists:categoria,id'],
            'unidade_medida_id' => ['sometimes', 'nullable', 'integer', 'exists:unidade_medida,id'],
            'unidade_sigla' => ['sometimes', 'nullable', 'string', 'max:30'],
            'ncm' => ['nullable', 'digits:8'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(int $id): array
    {
        $empresaId = app(EmpresaContext::class)->empresaId();

        return [
            'codigo' => ['sometimes', 'string', 'max:50', Rule::unique('produto', 'codigo')->ignore($id)->where('empresa_id', $empresaId)->whereNull('deletado_em')],
            'nome' => ['sometimes', 'string', 'max:150'],
            'descricao' => ['sometimes', 'nullable', 'string'],
            'categoria_id' => ['sometimes', 'integer', 'exists:categoria,id'],
            'unidade_medida_id' => ['sometimes', 'nullable', 'integer', 'exists:unidade_medida,id'],
            'unidade_sigla' => ['sometimes', 'nullable', 'string', 'max:30'],
            'ncm' => ['sometimes', 'nullable', 'digits:8'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function persistData(array $data): array
    {
        unset($data['unidade_medida_id'], $data['unidade_sigla']);

        return parent::persistData($data);
    }

    protected function afterStore(Model $record, Request $request): void
    {
        if ($record instanceof Produto) {
            $this->syncUnidadePrincipal($record, $request, false);
        }
        parent::afterStore($record, $request);
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($record instanceof Produto) {
            $this->syncUnidadePrincipal($record, $request, true);
        }
        parent::afterUpdate($record, $request);
    }

    private function syncUnidadePrincipal(Produto $produto, Request $request, bool $recordAudit): void
    {
        $empresaId = app(EmpresaContext::class)->empresaId();
        $unidadeId = $request->input('unidade_medida_id');
        $unidadeSigla = trim((string) $request->input('unidade_sigla', ''));

        $unidade = null;
        if ($unidadeId && is_numeric($unidadeId)) {
            $unidade = UnidadeMedida::query()
                ->where('id', (int) $unidadeId)
                ->where(fn ($q) => $q->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))
                ->first();
        }

        if (! $unidade && $unidadeSigla !== '') {
            $siglaClean = trim(explode(' - ', $unidadeSigla)[0]);
            $unidade = UnidadeMedida::query()
                ->where(fn ($q) => $q->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))
                ->where(function ($q) use ($siglaClean, $unidadeSigla) {
                    $q->where('sigla', $siglaClean)
                        ->orWhere('codigo', $siglaClean)
                        ->orWhere('descricao', $unidadeSigla);
                })
                ->first();
        }

        if (! $unidade) {
            return;
        }

        $atual = ProdutoUnidade::query()
            ->where('produto_id', $produto->id)
            ->where('principal', true)
            ->with('unidadeMedida')
            ->first();

        $oldSigla = $atual?->unidadeMedida?->sigla;

        if ($atual && (int) $atual->unidade_medida_id === (int) $unidade->id) {
            return;
        }

        if ($atual) {
            $atual->update(['unidade_medida_id' => $unidade->id]);
        } else {
            ProdutoUnidade::create([
                'produto_id' => $produto->id,
                'unidade_medida_id' => $unidade->id,
                'fator_conversao' => 1,
                'principal' => true,
            ]);
        }

        if ($recordAudit && $oldSigla !== null && $oldSigla !== $unidade->sigla) {
            $this->recordHistory(
                $produto,
                'edicao',
                'unidade_medida_id',
                $oldSigla,
                $unidade->sigla,
                ['campo' => 'unidade_medida_id']
            );
        }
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
            $data['codigo'] = CodigoPadrao::proximoSequencial(
                'produto',
                'codigo',
                'PRD',
                app(EmpresaContext::class)->empresaId(),
                3,
            );
        } elseif ($isUpdate && array_key_exists('codigo', $data) && trim((string) $data['codigo']) === '') {
            unset($data['codigo']);
        }

        return $data;
    }
}

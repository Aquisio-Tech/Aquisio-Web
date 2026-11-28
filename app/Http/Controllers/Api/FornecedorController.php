<?php

namespace App\Http\Controllers\Api;

use App\Models\Fornecedor;
use App\Rules\ValidCnpj;
use App\Support\CodigoPadrao;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * RF05 — Cadastro e Gerenciamento de Fornecedores.
 *
 * Regras principais:
 * - Aceita CNPJ (padrão) ou CPF via tipo_documento
 * - CNPJ/CPF únicos por empresa (não globalmente)
 * - Vínculo opcional matriz/filial entre fornecedores da mesma empresa
 * - Categorias via pivot fornecedor_categoria (sync)
 * - Endereço polimórfico (RF06) salvo/atualizado junto
 * - Sem condição de pagamento no fornecedor
 */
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

    protected function indexQuery(): Builder
    {
        $relations = [
            'categorias:id,codigo,nome,reservada',
            'matriz:id,codigo,razao_social,nome_fantasia,cnpj,cpf,fornecedor_matriz_id',
        ];
        if (Schema::hasColumns('endereco', ['enderecavel_id', 'enderecavel_type'])) {
            $relations[] = 'endereco';
        }

        return parent::indexQuery()->with($relations);
    }

    protected function loadRelations(Model $record): Model
    {
        $relations = [
            'categorias:id,codigo,nome,reservada',
            'matriz:id,codigo,razao_social,cnpj,cpf,fornecedor_matriz_id',
            'filiais:id,codigo,razao_social,cnpj,cpf,fornecedor_matriz_id',
        ];
        if (Schema::hasColumns('endereco', ['enderecavel_id', 'enderecavel_type'])) {
            $relations[] = 'endereco';
        }

        return $record->loadMissing($relations);
    }

    protected function storeRules(): array
    {
        $empresaId = app(EmpresaContext::class)->empresaId();

        return [
            'codigo' => [
                'sometimes',
                'nullable',
                'string',
                'max:30',
                Rule::unique('fornecedor', 'codigo')
                    ->where('empresa_id', $empresaId)
                    ->whereNull('deletado_em'),
            ],
            'tipo_documento' => ['sometimes', 'string', Rule::in(['cnpj', 'cpf'])],
            'razao_social' => ['required', 'string', 'max:255'],
            'nome_fantasia' => ['nullable', 'string', 'max:255'],
            'cnpj' => [
                'required_if:tipo_documento,cnpj',
                'nullable',
                'digits:14', new ValidCnpj,
                Rule::unique('fornecedor', 'cnpj')
                    ->where('empresa_id', $empresaId)
                    ->whereNull('deletado_em'),
            ],
            'cpf' => [
                'required_if:tipo_documento,cpf',
                'nullable',
                'digits:11',
                Rule::unique('fornecedor', 'cpf')
                    ->where('empresa_id', $empresaId)
                    ->whereNull('deletado_em'),
            ],
            'inscricao_estadual' => ['nullable', 'string', 'max:30'],
            'nome_responsavel' => ['nullable', 'string', 'max:150'],
            'email' => ['nullable', 'email', 'max:255'],
            'telefone' => ['nullable', 'string', 'max:30'],
            'fornecedor_matriz_id' => [
                'nullable',
                'integer',
                Rule::exists('fornecedor', 'id')
                    ->where('empresa_id', $empresaId)
                    ->whereNull('fornecedor_matriz_id')
                    ->whereNull('deletado_em'),
            ],
            'status' => ['sometimes', 'boolean'],
            // Categorias (array de IDs)
            'categorias' => ['sometimes', 'array'],
            'categorias.*' => ['integer', 'distinct', Rule::exists('categoria', 'id')->where(fn ($q) => $q->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))->whereNull('deletado_em')],
            // Endereço embutido (RF06)
            'endereco' => ['sometimes', 'array'],
            'endereco.pais' => ['sometimes', 'string', 'max:50'],
            'endereco.estado' => ['nullable', 'string', 'max:100'],
            'endereco.cidade' => ['nullable', 'string', 'max:100'],
            'endereco.cep' => ['nullable', 'string', 'max:9'],
            'endereco.logradouro' => ['nullable', 'string', 'max:255'],
            'endereco.numero' => ['nullable', 'string', 'max:20'],
            'endereco.complemento' => ['nullable', 'string', 'max:100'],
            'endereco.bairro' => ['nullable', 'string', 'max:100'],
        ];
    }

    protected function updateRules(int $id): array
    {
        $empresaId = app(EmpresaContext::class)->empresaId();

        return [
            'codigo' => [
                'sometimes',
                'nullable',
                'string',
                'max:30',
                Rule::unique('fornecedor', 'codigo')
                    ->where('empresa_id', $empresaId)
                    ->whereNull('deletado_em')
                    ->ignore($id),
            ],
            'tipo_documento' => ['sometimes', 'string', Rule::in(['cnpj', 'cpf'])],
            'razao_social' => ['sometimes', 'string', 'max:255'],
            'nome_fantasia' => ['sometimes', 'nullable', 'string', 'max:255'],
            'cnpj' => [
                'sometimes',
                'nullable',
                'digits:14', new ValidCnpj,
                Rule::unique('fornecedor', 'cnpj')
                    ->where('empresa_id', $empresaId)
                    ->whereNull('deletado_em')
                    ->ignore($id),
            ],
            'cpf' => [
                'sometimes',
                'nullable',
                'digits:11',
                Rule::unique('fornecedor', 'cpf')
                    ->where('empresa_id', $empresaId)
                    ->whereNull('deletado_em')
                    ->ignore($id),
            ],
            'inscricao_estadual' => ['sometimes', 'nullable', 'string', 'max:30'],
            'nome_responsavel' => ['sometimes', 'nullable', 'string', 'max:150'],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'telefone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'fornecedor_matriz_id' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('fornecedor', 'id')
                    ->where('empresa_id', $empresaId)
                    ->whereNull('fornecedor_matriz_id')
                    ->whereNull('deletado_em'),
            ],
            'status' => ['sometimes', 'boolean'],
            'categorias' => ['sometimes', 'array'],
            'categorias.*' => ['integer', 'distinct', Rule::exists('categoria', 'id')->where(fn ($q) => $q->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))->whereNull('deletado_em')],
            'endereco' => ['sometimes', 'array'],
            'endereco.pais' => ['sometimes', 'string', 'max:50'],
            'endereco.estado' => ['nullable', 'string', 'max:100'],
            'endereco.cidade' => ['nullable', 'string', 'max:100'],
            'endereco.cep' => ['nullable', 'string', 'max:9'],
            'endereco.logradouro' => ['nullable', 'string', 'max:255'],
            'endereco.numero' => ['nullable', 'string', 'max:20'],
            'endereco.complemento' => ['nullable', 'string', 'max:100'],
            'endereco.bairro' => ['nullable', 'string', 'max:100'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->normalizeStatus(parent::prepareData($data, $isUpdate));

        // Normalizar documento: remover não-dígitos
        foreach (['cnpj', 'cpf'] as $field) {
            if (isset($data[$field])) {
                $data[$field] = preg_replace('/\D/', '', (string) $data[$field]);
            }
        }

        // Tipo padrão
        if (! $isUpdate && ! isset($data['tipo_documento'])) {
            $data['tipo_documento'] = 'cnpj';
        }

        if (! $isUpdate && (! isset($data['codigo']) || trim((string) $data['codigo']) === '')) {
            $data['codigo'] = CodigoPadrao::proximoSequencial(
                'fornecedor',
                'codigo',
                'FOR',
                app(EmpresaContext::class)->empresaId(),
                3,
            );
        } elseif ($isUpdate && array_key_exists('codigo', $data) && trim((string) $data['codigo']) === '') {
            unset($data['codigo']);
        }

        if (isset($data['fornecedor_matriz_id']) && $isUpdate && (int) $data['fornecedor_matriz_id'] === (int) request()->route('id')) {
            throw ValidationException::withMessages([
                'fornecedor_matriz_id' => ['O fornecedor não pode ser sua própria matriz.'],
            ]);
        }

        return $data;
    }

    protected function persistData(array $data): array
    {
        // Remove campos de relacionamento — tratados em afterStore/afterUpdate
        // e campos de ownership, que nunca podem vir do cliente.
        unset($data['empresa_id'], $data['categorias'], $data['endereco'], $data['itens'], $data['fornecedores'], $data['ordens_compra']);

        return $data;
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $this->syncCategorias($record, $request->input('categorias', []));
        if ($request->filled('endereco')) {
            $record->salvarEndereco($request->input('endereco'));
        }
        parent::afterStore($record, $request);
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($request->has('categorias')) {
            $this->syncCategorias($record, $request->input('categorias', []));
        } elseif ($record instanceof Fornecedor) {
            CodigoPadrao::sincronizarTransportadora($record);
        }

        if ($request->has('endereco')) {
            $record->salvarEndereco($request->input('endereco'));
        }
        parent::afterUpdate($record, $request);
    }

    // ── Helpers ─────────────────────────────────────────────────────────────

    /**
     * Sincroniza as categorias do fornecedor via pivot fornecedor_categoria.
     * Validação de não usar categoria reservada "Transportadora" como única
     * deixa-se ao front; aqui aceitamos qualquer categoria ativa.
     */
    private function syncCategorias(Fornecedor $fornecedor, array $categoriaIds): void
    {
        $fornecedor->categorias()->sync($categoriaIds);
        CodigoPadrao::sincronizarTransportadora($fornecedor);
    }
}

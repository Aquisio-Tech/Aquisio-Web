<?php

namespace App\Http\Controllers\Api;

use App\Events\EstabelecimentoInativado;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\HistoricoAlteracao;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class TenantController extends BaseApiController
{
    protected function model(): string
    {
        return Empresa::class;
    }

    protected function storeRules(): array
    {
        return ['razao_social' => ['required', 'string', 'max:255'], 'nome_fantasia' => ['nullable', 'string', 'max:255'], 'cnpj' => ['required', 'digits:14'], 'status' => ['boolean']];
    }

    protected function updateRules(int $id): array
    {
        return ['razao_social' => ['sometimes', 'string', 'max:255'], 'nome_fantasia' => ['nullable', 'string', 'max:255'], 'cnpj' => ['sometimes', 'digits:14'], 'status' => ['boolean']];
    }

    public function empresas(Request $request): JsonResponse
    {
        $usuario = $request->user();
        $empresas = $usuario->perfil === 'superadmin'
            ? Empresa::query()->where('status', true)->with(['estabelecimentos' => fn ($query) => $query->where('status', true)])->get()
            : Empresa::query()->whereKey($usuario->empresa_id)->where('status', true)->with(['estabelecimentos' => fn ($query) => $query->where('status', true)])->get();

        return response()->json(['data' => $empresas]);
    }

    public function estabelecimentos(Request $request): JsonResponse
    {
        $context = app(EmpresaContext::class);
        $query = $request->user()->perfil === 'superadmin'
            ? Estabelecimento::query()->where('empresa_id', $context->empresaId())
            : $request->user()->estabelecimentos()->where('empresa_id', $context->empresaId())->wherePivot('status', true);

        return response()->json([
            'data' => $query->where('status', true)->orderBy('matriz', 'desc')->orderBy('nome')->get(),
        ]);
    }

    public function selecionar(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'empresa_id' => ['required', 'integer', 'exists:empresa,id'],
            'estabelecimento_id' => ['nullable', 'integer', 'exists:estabelecimento,id'],
        ]);
        if ($validated['estabelecimento_id'] !== null && ! Estabelecimento::query()
            ->whereKey($validated['estabelecimento_id'])
            ->where('empresa_id', $validated['empresa_id'])
            ->where('status', true)
            ->exists()) {
            throw ValidationException::withMessages(['estabelecimento_id' => ['O estabelecimento não pertence à empresa ativa selecionada.']]);
        }
        $request->headers->set('X-Empresa-Id', (string) $validated['empresa_id']);
        if (isset($validated['estabelecimento_id'])) {
            $request->headers->set('X-Estabelecimento-Id', (string) $validated['estabelecimento_id']);
        } else {
            $request->headers->remove('X-Estabelecimento-Id');
        }
        app(EmpresaContext::class)->resolve($request, $request->user());

        return response()->json(['data' => [
            'empresa' => app(EmpresaContext::class)->empresa(),
            'estabelecimento' => app(EmpresaContext::class)->estabelecimento(),
        ]]);
    }

    public function storeEstabelecimento(Request $request): JsonResponse
    {
        $context = app(EmpresaContext::class);
        $data = $request->validate([
            'codigo' => ['required', 'string', 'max:30', Rule::unique('estabelecimento', 'codigo')->where('empresa_id', $context->empresaId())],
            'nome' => ['required', 'string', 'max:150'],
            'cnpj' => ['required', 'digits:14', Rule::unique('estabelecimento', 'cnpj')->where('empresa_id', $context->empresaId())],
            'matriz' => ['boolean'], 'status' => ['boolean'],
            'endereco' => ['sometimes', 'array'],
            'endereco.pais' => ['sometimes', 'string', 'max:50'], 'endereco.estado' => ['nullable', 'string', 'max:100'],
            'endereco.cidade' => ['nullable', 'string', 'max:100'], 'endereco.cep' => ['nullable', 'string', 'max:9'],
            'endereco.logradouro' => ['nullable', 'string', 'max:255'], 'endereco.numero' => ['nullable', 'string', 'max:20'],
            'endereco.complemento' => ['nullable', 'string', 'max:100'], 'endereco.bairro' => ['nullable', 'string', 'max:100'],
        ]);
        if (($data['matriz'] ?? false) && Estabelecimento::query()->where('empresa_id', $context->empresaId())->where('matriz', true)->exists()) {
            throw ValidationException::withMessages(['matriz' => ['A empresa já possui uma matriz.']]);
        }
        $context->empresa()?->clienteSaas?->assertCanCreateEstabelecimento((bool) ($data['matriz'] ?? false));
        $endereco = $data['endereco'] ?? null;
        unset($data['endereco']);
        $record = Estabelecimento::create(array_merge($data, ['empresa_id' => $context->empresaId()]));
        if ($endereco !== null) {
            $record->salvarEndereco($endereco);
        }

        return response()->json(['data' => $record], 201);
    }

    public function updateEstabelecimento(Request $request, int $id): JsonResponse
    {
        $context = app(EmpresaContext::class);
        $record = Estabelecimento::query()->where('empresa_id', $context->empresaId())->findOrFail($id);
        $wasActive = (bool) $record->status;
        $data = $request->validate([
            'codigo' => ['sometimes', 'string', 'max:30', Rule::unique('estabelecimento', 'codigo')->where('empresa_id', $context->empresaId())->ignore($record->id)],
            'nome' => ['sometimes', 'string', 'max:150'],
            'cnpj' => ['sometimes', 'digits:14', Rule::unique('estabelecimento', 'cnpj')->where('empresa_id', $context->empresaId())->ignore($record->id)],
            'matriz' => ['sometimes', 'boolean'], 'status' => ['sometimes', 'boolean'],
            'endereco' => ['sometimes', 'array'],
            'endereco.pais' => ['sometimes', 'string', 'max:50'], 'endereco.estado' => ['nullable', 'string', 'max:100'],
            'endereco.cidade' => ['nullable', 'string', 'max:100'], 'endereco.cep' => ['nullable', 'string', 'max:9'],
            'endereco.logradouro' => ['nullable', 'string', 'max:255'], 'endereco.numero' => ['nullable', 'string', 'max:20'],
            'endereco.complemento' => ['nullable', 'string', 'max:100'], 'endereco.bairro' => ['nullable', 'string', 'max:100'],
        ]);
        if (($data['matriz'] ?? false) && Estabelecimento::query()->where('empresa_id', $context->empresaId())->where('matriz', true)->where('id', '!=', $record->id)->exists()) {
            throw ValidationException::withMessages(['matriz' => ['A empresa já possui uma matriz.']]);
        }
        if ($record->matriz && array_key_exists('matriz', $data) && $data['matriz'] === false) {
            throw ValidationException::withMessages(['matriz' => ['A matriz não pode ser desmarcada.']]);
        }
        if ($record->matriz && $wasActive && array_key_exists('status', $data) && $data['status'] === false && Estabelecimento::query()
            ->where('empresa_id', $record->empresa_id)->where('matriz', false)->where('status', true)->exists()) {
            throw ValidationException::withMessages(['status' => ['A matriz não pode ser inativada enquanto houver filiais ativas.']]);
        }
        $endereco = $data['endereco'] ?? null;
        unset($data['endereco']);
        $record->update($data);
        if ($endereco !== null) {
            $record->salvarEndereco($endereco);
        }
        $this->writeAudit($request, 'estabelecimento', $record->id, $wasActive && $record->status === false ? 'inativacao' : 'edicao', $record->getOriginal(), $record->fresh()->toArray());
        if ($wasActive && $record->status === false) {
            event(new EstabelecimentoInativado($record->fresh()));
        }

        return response()->json(['data' => $record->refresh()]);
    }

    public function destroyEstabelecimento(Request $request, int $id): JsonResponse
    {
        $context = app(EmpresaContext::class);
        $record = Estabelecimento::query()->where('empresa_id', $context->empresaId())->findOrFail($id);
        if ($record->matriz) {
            throw ValidationException::withMessages(['estabelecimento' => ['A matriz não pode ser excluída.']]);
        }
        $record->delete();

        return response()->json(null, 204);
    }

    private function writeAudit(Request $request, string $entity, int $id, string $event, mixed $before, mixed $after): void
    {
        HistoricoAlteracao::create([
            'entidade' => $entity, 'entidade_id' => $id, 'usuario_responsavel_id' => $request->user()->id,
            'evento' => $event, 'valor_anterior' => $before === null ? null : json_encode($before),
            'valor_atual' => $after === null ? null : json_encode($after),
        ]);
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $this->writeAudit($request, 'empresa', $record->id, 'criacao', null, $record->toArray());
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        $this->writeAudit($request, 'empresa', $record->id, 'edicao', null, $record->fresh()->toArray());
    }
}

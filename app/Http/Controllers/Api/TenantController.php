<?php

namespace App\Http\Controllers\Api;

use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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
            ? Empresa::query()->where('status', true)->with('estabelecimentos')->get()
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
            'codigo' => ['required', 'string', 'max:30'], 'nome' => ['required', 'string', 'max:150'],
            'cnpj' => ['required', 'digits:14'], 'matriz' => ['boolean'], 'status' => ['boolean'],
        ]);
        $record = Estabelecimento::create(array_merge($data, ['empresa_id' => $context->empresaId()]));

        return response()->json(['data' => $record], 201);
    }

    public function updateEstabelecimento(Request $request, int $id): JsonResponse
    {
        $context = app(EmpresaContext::class);
        $record = Estabelecimento::query()->where('empresa_id', $context->empresaId())->findOrFail($id);
        $record->update($request->validate(['codigo' => ['sometimes', 'string', 'max:30'], 'nome' => ['sometimes', 'string', 'max:150'], 'cnpj' => ['sometimes', 'digits:14'], 'matriz' => ['sometimes', 'boolean'], 'status' => ['sometimes', 'boolean']]));

        return response()->json(['data' => $record->refresh()]);
    }

    public function destroyEstabelecimento(Request $request, int $id): JsonResponse
    {
        $context = app(EmpresaContext::class);
        $record = Estabelecimento::query()->where('empresa_id', $context->empresaId())->findOrFail($id);
        $record->delete();

        return response()->json(null, 204);
    }
}

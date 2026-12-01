<?php

namespace App\Http\Controllers\Api;

use App\Enums\ClienteSaasStatus;
use App\Events\EstabelecimentoInativado;
use App\Models\ClienteSaas;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\HistoricoAlteracao;
use App\Models\Notificacao;
use App\Rules\ValidCnpj;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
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
        return ['razao_social' => ['required', 'string', 'max:255'], 'nome_fantasia' => ['nullable', 'string', 'max:255'], 'cnpj' => ['required', 'digits:14', new ValidCnpj], 'status' => ['boolean']];
    }

    protected function updateRules(int $id): array
    {
        return ['razao_social' => ['sometimes', 'string', 'max:255'], 'nome_fantasia' => ['nullable', 'string', 'max:255'], 'cnpj' => ['sometimes', 'digits:14', new ValidCnpj], 'status' => ['boolean']];
    }

    public function empresas(Request $request): JsonResponse
    {
        $usuario = $request->user();
        $query = Empresa::query()->orderBy('id', 'asc');

        if ($usuario->isRoot()) {
            $query->with([
                'clienteSaas',
                'estabelecimentos' => fn ($estabelecimentos) => $estabelecimentos->where('status', true),
            ]);
        } elseif ($usuario->empresa_id === null) {
            $query->whereKey(-1);
        } elseif (in_array($usuario->perfil, ['administrador', 'superadmin'], true)) {
            $query->ativaParaContexto()
                ->whereKey($usuario->empresa_id)
                ->with(['estabelecimentos' => fn ($estabelecimentos) => $estabelecimentos->where('status', true)]);
        } else {
            $query->ativaParaContexto()
                ->whereKey($usuario->empresa_id)
                ->whereHas('estabelecimentos', function (Builder $estabelecimentos) use ($usuario): void {
                    $estabelecimentos->where('status', true)
                        ->whereHas('usuarios', fn (Builder $usuarios): Builder => $usuarios
                            ->whereKey($usuario->id)
                            ->where('usuario_estabelecimento.status', true));
                })->with(['estabelecimentos' => function ($estabelecimentos) use ($usuario): void {
                    $estabelecimentos->where('status', true)
                        ->whereHas('usuarios', fn (Builder $usuarios): Builder => $usuarios
                            ->whereKey($usuario->id)
                            ->where('usuario_estabelecimento.status', true));
                }]);
        }

        $empresas = $query->orderBy('razao_social')->get();

        if ($usuario->isRoot()) {
            $empresas->each(function (Empresa $empresa): void {
                $empresa->setAttribute('selectable', $empresa->status
                    && ($empresa->cliente_saas_id === null || $empresa->clienteSaas?->status === ClienteSaasStatus::Ativo));
                $empresa->unsetRelation('clienteSaas');
            });
        }

        $context = app(EmpresaContext::class);
        try {
            $context->resolve($request, $usuario);
        } catch (\Throwable) {
            if ($usuario->isRoot()) {
                $primeiraEmpresa = $empresas->first(fn (Empresa $e) => (bool) $e->getAttribute('selectable')) ?? $empresas->first();
                if ($primeiraEmpresa) {
                    $matriz = $primeiraEmpresa->estabelecimentos->firstWhere('matriz', true) ?? $primeiraEmpresa->estabelecimentos->first();
                    $response = [
                        'data' => $empresas,
                        'contexto' => [
                            'empresa' => $primeiraEmpresa,
                            'estabelecimento' => $matriz,
                            'empresa_id' => $primeiraEmpresa->id,
                            'estabelecimento_id' => $matriz?->id,
                        ],
                    ];
                    if ($usuario->empresa_id === null && ! $usuario->isRoot()) {
                        $response['onboarding_required'] = true;
                        $response['onboarding_reason'] = 'empresa_nao_configurada';
                    }

                    return response()->json($response);
                }
            }
        }
        $response = [
            'data' => $empresas,
            'contexto' => [
                'empresa' => $context->empresa(),
                'estabelecimento' => $context->estabelecimento(),
                'empresa_id' => $context->empresaId(),
                'estabelecimento_id' => $context->estabelecimentoId(),
            ],
        ];
        if ($usuario->empresa_id === null && ! $usuario->isRoot()) {
            $response['onboarding_required'] = true;
            $response['onboarding_reason'] = 'empresa_nao_configurada';
        }

        return response()->json($response);
    }

    public function storeEmpresa(Request $request): JsonResponse
    {
        $usuario = $request->user();
        $data = $request->validate([
            'razao_social' => ['required', 'string', 'max:255'],
            'nome_fantasia' => ['nullable', 'string', 'max:255'],
            'cnpj' => ['required', 'digits:14', new ValidCnpj, 'unique:empresa,cnpj'],
            'codigo_estabelecimento' => ['nullable', 'string', 'max:30'],
            'nome_estabelecimento' => ['sometimes', 'nullable', 'string', 'max:150'],
            'endereco' => ['sometimes', 'array'],
            'endereco.pais' => ['sometimes', 'string', 'max:50'], 'endereco.estado' => ['nullable', 'string', 'max:100'],
            'endereco.cidade' => ['nullable', 'string', 'max:100'], 'endereco.cep' => ['nullable', 'string', 'max:9'],
            'endereco.logradouro' => ['nullable', 'string', 'max:255'], 'endereco.numero' => ['nullable', 'string', 'max:20'],
            'endereco.complemento' => ['nullable', 'string', 'max:100'], 'endereco.bairro' => ['nullable', 'string', 'max:100'],
        ]);
        $clienteId = $usuario->empresa?->cliente_saas_id;
        abort_unless($clienteId !== null, 422, 'O usuário não possui cliente SaaS associado.');

        $empresa = DB::transaction(function () use ($data, $clienteId, $request): Empresa {
            $cliente = ClienteSaas::query()->lockForUpdate()->findOrFail($clienteId);
            $cliente->assertCanCreateEmpresa();
            $cliente->assertCanCreateEstabelecimento(true);
            $empresa = Empresa::create([
                'cliente_saas_id' => $cliente->id, 'razao_social' => $data['razao_social'],
                'nome_fantasia' => $data['nome_fantasia'] ?? null, 'cnpj' => $data['cnpj'], 'status' => true,
            ]);
            $estabelecimento = $empresa->estabelecimentos()->create([
                'codigo' => $data['codigo_estabelecimento'] ?? 'MATRIZ', 'nome' => $data['nome_estabelecimento'] ?? $data['razao_social'],
                'cnpj' => $data['cnpj'], 'matriz' => true, 'status' => true,
            ]);
            if (isset($data['endereco'])) {
                $estabelecimento->salvarEndereco($data['endereco']);
            }
            $this->writeAudit($request, 'empresa', $empresa->id, 'criacao', null, $empresa->toArray());

            return $empresa->load('estabelecimentos');
        });

        return response()->json(['data' => $empresa], 201);
    }

    public function estabelecimentos(Request $request): JsonResponse
    {
        $context = app(EmpresaContext::class);
        $isManager = in_array($request->user()->perfil, ['superadmin', 'administrador'], true);
        $query = $isManager
            ? Estabelecimento::query()->where('empresa_id', $context->empresaId())
            : $request->user()->estabelecimentos()->where('empresa_id', $context->empresaId())->where('usuario_estabelecimento.status', true);

        if (! ($isManager && $request->boolean('incluir_inativos'))) {
            $query->where('status', true);
        }

        return response()->json([
            'data' => $query->orderBy('matriz', 'desc')->orderBy('nome')->get(),
        ]);
    }

    public function selecionar(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'empresa_id' => ['required', 'integer', 'exists:empresa,id'],
            'estabelecimento_id' => ['nullable', 'integer', 'exists:estabelecimento,id'],
        ]);
        $estabelecimentoId = $validated['estabelecimento_id'] ?? null;
        if (! Empresa::query()
            ->whereKey($validated['empresa_id'])
            ->ativaParaContexto()
            ->exists()) {
            throw ValidationException::withMessages(['empresa_id' => ['A empresa deve estar ativa e, quando vinculada, possuir um cliente SaaS ativo.']]);
        }
        if ($estabelecimentoId !== null && ! Estabelecimento::query()
            ->whereKey($estabelecimentoId)
            ->where('empresa_id', $validated['empresa_id'])
            ->where('status', true)
            ->whereHas('empresa', fn (Builder $empresa): Builder => $empresa->ativaParaContexto())
            ->exists()) {
            throw ValidationException::withMessages(['estabelecimento_id' => ['O estabelecimento não pertence à empresa ativa selecionada.']]);
        }
        $request->headers->set('X-Empresa-Id', (string) $validated['empresa_id']);
        if ($estabelecimentoId !== null) {
            $request->headers->set('X-Estabelecimento-Id', (string) $estabelecimentoId);
        } else {
            $request->headers->remove('X-Estabelecimento-Id');
        }
        if ($request->hasSession()) {
            $request->session()->forget(['tenant.empresa_id', 'tenant.estabelecimento_id']);
        }
        app(EmpresaContext::class)->resolve($request, $request->user());
        $context = app(EmpresaContext::class);
        if ($request->hasSession()) {
            $request->session()->put(['tenant.empresa_id' => $context->empresaId(), 'tenant.estabelecimento_id' => $context->estabelecimentoId()]);
        }

        return response()->json(['data' => [
            'empresa' => app(EmpresaContext::class)->empresa(),
            'estabelecimento' => $context->estabelecimento(),
            'empresa_id' => $context->empresaId(), 'estabelecimento_id' => $context->estabelecimentoId(),
        ]]);
    }

    public function storeEstabelecimento(Request $request): JsonResponse
    {
        $context = app(EmpresaContext::class);
        $data = $request->validate([
            'codigo' => ['required', 'string', 'max:30', Rule::unique('estabelecimento', 'codigo')->where('empresa_id', $context->empresaId())],
            'nome' => ['required', 'string', 'max:150'],
            'cnpj' => ['required', 'digits:14', new ValidCnpj, Rule::unique('estabelecimento', 'cnpj')->where('empresa_id', $context->empresaId())],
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
            'cnpj' => ['sometimes', 'digits:14', new ValidCnpj, Rule::unique('estabelecimento', 'cnpj')->where('empresa_id', $context->empresaId())->ignore($record->id)],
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
        $original = $record->getOriginal();
        $record->update($data);
        $changes = $record->getChanges();
        unset($changes['modificado_em'], $changes['updated_at']);
        if ($endereco !== null) {
            $record->salvarEndereco($endereco);
        }
        if (array_key_exists('status', $changes)) {
            $novoStatus = (bool) $record->status;
            HistoricoAlteracao::create([
                'entidade' => 'estabelecimento',
                'entidade_id' => $record->id,
                'usuario_responsavel_id' => $request->user()->id,
                'evento' => $novoStatus ? 'reativacao' : 'inativacao',
                'campo_alterado' => 'status',
                'valor_anterior' => $wasActive ? 'Ativo' : 'Inativo',
                'valor_atual' => $novoStatus ? 'Ativo' : 'Inativo',
                'detalhes' => ['acao' => $novoStatus ? 'Ativação de estabelecimento' : 'Inativação de estabelecimento'],
            ]);
            unset($changes['status']);
        }
        foreach ($changes as $field => $newValue) {
            $oldValue = $original[$field] ?? null;
            HistoricoAlteracao::create([
                'entidade' => 'estabelecimento',
                'entidade_id' => $record->id,
                'usuario_responsavel_id' => $request->user()->id,
                'evento' => 'edicao',
                'campo_alterado' => $field,
                'valor_anterior' => is_scalar($oldValue) ? (string) $oldValue : null,
                'valor_atual' => is_scalar($newValue) ? (string) $newValue : null,
                'detalhes' => ['campo' => $field],
            ]);
        }
        if ($wasActive && $record->status === false) {
            event(new EstabelecimentoInativado($record->fresh()));
        } elseif (! $wasActive && $record->status === true) {
            $record->usuarios()
                ->where('usuario.empresa_id', $record->empresa_id)
                ->wherePivot('status', true)
                ->each(function ($usuario) use ($record): void {
                    Notificacao::create([
                        'usuario_destinatario_id' => $usuario->id,
                        'estabelecimento_id' => $record->id,
                        'assunto' => 'Estabelecimento reativado',
                        'mensagem' => "O estabelecimento {$record->nome} foi reativado e está disponível novamente.",
                        'categoria' => 'sistema',
                        'lida' => false,
                        'data' => now(),
                    ]);
                });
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

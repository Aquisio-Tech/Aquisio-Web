<?php

namespace App\Http\Controllers\Api;

use App\Enums\PerfilUsuario;
use App\Models\ClienteSaas;
use App\Models\ConfiguracaoSistema;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\HistoricoAlteracao;
use App\Models\Usuario;
use App\Rules\ValidCnpj;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class RootAdminController extends BaseApiController
{
    protected function assertTenantRelations(array $data, bool $requireContext = true): void {}

    protected function fillAndSave(Model $record, array $data): Model
    {
        $record->fill($data);
        $saved = $record->save();
        $this->pendingChangedAttributes = array_merge($this->pendingChangedAttributes, $record->getChanges());

        return $saved ? $record->refresh() : $record;
    }

    protected function model(): string
    {
        return Empresa::class;
    }

    protected function storeRules(): array
    {
        return [
            'razao_social' => ['required', 'string', 'max:255'],
            'nome_fantasia' => ['nullable', 'string', 'max:255'],
            'cnpj' => ['required', 'digits:14', new ValidCnpj, 'unique:empresa,cnpj'],
            'status' => ['sometimes', 'boolean'],
            'cliente_saas_id' => ['required', 'integer', 'exists:cliente_saas,id'],
            'codigo_estabelecimento' => ['sometimes', 'nullable', 'string', 'max:30'],
            'nome_estabelecimento' => ['sometimes', 'nullable', 'string', 'max:150'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'razao_social' => ['sometimes', 'string', 'max:255'],
            'nome_fantasia' => ['nullable', 'string', 'max:255'],
            'cnpj' => ['sometimes', 'digits:14', new ValidCnpj, Rule::unique('empresa', 'cnpj')->ignore($id)],
            'status' => ['sometimes', 'boolean'],
            'cliente_saas_id' => ['sometimes', 'integer', 'exists:cliente_saas,id'],
        ];
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $cliente = ClienteSaas::query()->lockForUpdate()->findOrFail($record->cliente_saas_id);
        if ($cliente->status->value !== 'ativo' || $cliente->empresas()->count() > $cliente->max_empresas) {
            throw ValidationException::withMessages(['cliente_saas_id' => ['O limite de empresas contratado foi atingido.']]);
        }
        $this->writeAudit($request, 'empresa', $record->id, 'criacao', null, $record->toArray());
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if (array_key_exists('cliente_saas_id', $this->pendingChangedAttributes)) {
            $cliente = ClienteSaas::query()->lockForUpdate()->findOrFail($record->cliente_saas_id);
            if ($cliente->status->value !== 'ativo' || $cliente->empresas()->count() > $cliente->max_empresas) {
                throw ValidationException::withMessages(['cliente_saas_id' => ['O cliente SaaS está inativo ou atingiu o limite de empresas.']]);
            }
        }
        parent::afterUpdate($record, $request);
    }

    protected function afterDestroy(Model $record): void
    {
        $this->writeAudit(request(), 'empresa', $record->id, 'exclusao', $record->getAttributes(), null);
    }

    public function estabelecimentos(Empresa $empresa): JsonResponse
    {
        return response()->json(['data' => $empresa->estabelecimentos()->orderByDesc('matriz')->orderBy('nome')->get()]);
    }

    public function storeEstabelecimento(Request $request, Empresa $empresa): JsonResponse
    {
        abort_unless($empresa->status, 404);
        $data = $request->validate([
            'codigo' => ['required', 'string', 'max:30', Rule::unique('estabelecimento', 'codigo')->where('empresa_id', $empresa->id)],
            'nome' => ['required', 'string', 'max:150'],
            'cnpj' => ['required', 'digits:14', new ValidCnpj, Rule::unique('estabelecimento', 'cnpj')->where('empresa_id', $empresa->id)],
            'matriz' => ['sometimes', 'boolean'],
            'status' => ['sometimes', 'boolean'],
        ]);
        $empresa->clienteSaas?->assertCanCreateEstabelecimento((bool) ($data['matriz'] ?? false));

        if (($data['matriz'] ?? false) && $empresa->estabelecimentos()->where('matriz', true)->exists()) {
            throw ValidationException::withMessages(['matriz' => ['A empresa já possui uma matriz.']]);
        }

        $record = DB::transaction(function () use ($data, $empresa, $request): Estabelecimento {
            $record = $empresa->estabelecimentos()->create($data);
            $this->writeAudit($request, 'estabelecimento', $record->id, 'criacao', null, null, $record->toArray());

            return $record;
        });

        return response()->json(['data' => $record], 201);
    }

    public function updateEstabelecimento(Request $request, Empresa $empresa, Estabelecimento $estabelecimento): JsonResponse
    {
        abort_unless($estabelecimento->empresa_id === $empresa->id, 404);
        $data = $request->validate([
            'codigo' => ['sometimes', 'string', 'max:30', Rule::unique('estabelecimento', 'codigo')->where('empresa_id', $empresa->id)->ignore($estabelecimento->id)],
            'nome' => ['sometimes', 'string', 'max:150'],
            'cnpj' => ['sometimes', 'digits:14', new ValidCnpj, Rule::unique('estabelecimento', 'cnpj')->where('empresa_id', $empresa->id)->ignore($estabelecimento->id)],
            'matriz' => ['sometimes', 'boolean'],
            'status' => ['sometimes', 'boolean'],
        ]);
        if (($data['matriz'] ?? false) && $empresa->estabelecimentos()->where('matriz', true)->where('id', '!=', $estabelecimento->id)->exists()) {
            throw ValidationException::withMessages(['matriz' => ['A empresa já possui uma matriz.']]);
        }
        $original = $estabelecimento->getOriginal();
        $wasActive = (bool) $estabelecimento->status;
        $estabelecimento->update($data);
        $changes = $estabelecimento->getChanges();
        unset($changes['modificado_em'], $changes['updated_at']);
        if (array_key_exists('status', $changes)) {
            $novoStatus = (bool) $estabelecimento->status;
            HistoricoAlteracao::create([
                'entidade' => 'estabelecimento',
                'entidade_id' => $estabelecimento->id,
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
                'entidade_id' => $estabelecimento->id,
                'usuario_responsavel_id' => $request->user()->id,
                'evento' => 'edicao',
                'campo_alterado' => $field,
                'valor_anterior' => is_scalar($oldValue) ? (string) $oldValue : null,
                'valor_atual' => is_scalar($newValue) ? (string) $newValue : null,
                'detalhes' => ['campo' => $field],
            ]);
        }

        return response()->json(['data' => $estabelecimento->fresh()]);
    }

    public function globalView(): JsonResponse
    {
        return response()->json(['data' => [
            'empresas' => Empresa::count(),
            'empresas_ativas' => Empresa::where('status', true)->count(),
            'estabelecimentos' => Estabelecimento::count(),
            'usuarios' => DB::table('usuario')->whereNull('deletado_em')->count(),
        ]]);
    }

    public function destroyEstabelecimento(Empresa $empresa, Estabelecimento $estabelecimento): JsonResponse
    {
        abort_unless($estabelecimento->empresa_id === $empresa->id, 404);
        if ($estabelecimento->matriz) {
            throw ValidationException::withMessages(['estabelecimento' => ['A matriz não pode ser excluída.']]);
        }
        $estabelecimento->delete();

        return response()->json(null, 204);
    }

    public function configurations(): JsonResponse
    {
        return response()->json(['data' => ConfiguracaoSistema::orderBy('chave')->get()->map(function (ConfiguracaoSistema $config): ConfiguracaoSistema {
            $config->valor = $this->maskConfiguration($config->valor);

            return $config;
        })]);
    }

    public function updateConfiguration(Request $request, string $chave): JsonResponse
    {
        abort_unless($this->configurationKeyAllowed($chave), 404);
        $data = $request->validate(['valor' => ['required', 'array'], 'descricao' => ['nullable', 'string', 'max:255']]);
        $config = ConfiguracaoSistema::updateOrCreate(['chave' => $chave], $data + ['atualizado_por' => $request->user()->id]);
        $this->writeAudit($request, 'configuracao_sistema', $config->id, 'edicao', null, $this->maskConfiguration($config->valor), ['chave' => $chave]);
        $config->valor = $this->maskConfiguration($config->valor);

        return response()->json(['data' => $config]);
    }

    public function audit(): JsonResponse
    {
        return response()->json(['data' => HistoricoAlteracao::with('usuarioResponsavel')->latest('data_hora')->paginate(50)]);
    }

    public function users(): JsonResponse
    {
        return response()->json(['data' => Usuario::with(['empresa', 'departamento', 'estabelecimentos'])->orderBy('nome')->paginate(50)]);
    }

    public function userEstablishments(Usuario $usuario): JsonResponse
    {
        return response()->json(['data' => $usuario->estabelecimentos()->with('empresa')->get()]);
    }

    public function attachUserEstablishment(Request $request, Usuario $usuario): JsonResponse
    {
        $data = $request->validate([
            'estabelecimento_id' => ['required', 'integer', 'exists:estabelecimento,id'],
            'departamento_id' => ['required', 'integer', 'exists:departamento,id'],
            'perfil' => ['required', Rule::enum(PerfilUsuario::class)],
            'principal' => ['sometimes', 'boolean'],
            'status' => ['sometimes', 'boolean'],
            'cliente_saas_id' => ['sometimes', 'integer', 'exists:cliente_saas,id'],
        ]);
        $estabelecimento = Estabelecimento::query()
            ->where('status', true)
            ->whereHas('empresa', fn ($query) => $query->where('status', true))
            ->findOrFail($data['estabelecimento_id']);
        if (isset($data['cliente_saas_id']) && $estabelecimento->empresa->cliente_saas_id !== $data['cliente_saas_id']) {
            throw ValidationException::withMessages(['cliente_saas_id' => ['A empresa não pertence ao cliente SaaS informado.']]);
        }
        if ($usuario->empresa_id !== null && $usuario->empresa_id !== $estabelecimento->empresa_id) {
            throw ValidationException::withMessages(['estabelecimento_id' => ['O estabelecimento não pertence à empresa do usuário.']]);
        }
        if (($data['departamento_id'] ?? null) !== null && ! DB::table('departamento')->where('id', $data['departamento_id'])->where('empresa_id', $estabelecimento->empresa_id)->exists()) {
            throw ValidationException::withMessages(['departamento_id' => ['O departamento não pertence à empresa do estabelecimento.']]);
        }
        if ($usuario->empresa_id !== null && ! Empresa::query()->whereKey($usuario->empresa_id)->where('status', true)->exists()) {
            throw ValidationException::withMessages(['usuario' => ['A empresa do usuário está inativa.']]);
        }

        DB::transaction(function () use ($data, $usuario, $estabelecimento): void {
            $lockedUsuario = Usuario::query()->lockForUpdate()->findOrFail($usuario->id);
            if ($lockedUsuario->empresa_id !== null && $lockedUsuario->empresa_id !== $estabelecimento->empresa_id) {
                throw ValidationException::withMessages(['estabelecimento_id' => ['O estabelecimento não pertence à empresa do usuário.']]);
            }
            if (($data['principal'] ?? false) === true) {
                DB::table('usuario_estabelecimento')->where('usuario_id', $lockedUsuario->id)->update(['principal' => false, 'modificado_em' => now()]);
            }
            if ($lockedUsuario->empresa_id === null) {
                $lockedUsuario->forceFill([
                    'empresa_id' => $estabelecimento->empresa_id,
                    'departamento_id' => $data['departamento_id'],
                ])->save();
            } else {
                $lockedUsuario->forceFill(['departamento_id' => $data['departamento_id']])->save();
            }
            if (($data['perfil'] ?? null) === PerfilUsuario::Administrador->value) {
                $lockedUsuario->forceFill(['perfil' => PerfilUsuario::Administrador->value])->save();
            }
            $pivotData = collect($data)->only(['departamento_id', 'perfil', 'principal', 'status'])->all();
            $lockedUsuario->estabelecimentos()->syncWithoutDetaching([$estabelecimento->id => $pivotData]);
        });
        $this->writeAudit($request, 'usuario_estabelecimento', $usuario->id, 'edicao', null, $data, ['estabelecimento_id' => $estabelecimento->id]);

        return response()->json(['data' => $usuario->estabelecimentos()->with('empresa')->get()]);
    }

    public function detachUserEstablishment(Request $request, Usuario $usuario, Estabelecimento $estabelecimento): JsonResponse
    {
        abort_unless($usuario->estabelecimentos()->whereKey($estabelecimento->id)->exists(), 404);
        $usuario->estabelecimentos()->detach($estabelecimento->id);
        $this->writeAudit($request, 'usuario_estabelecimento', $usuario->id, 'exclusao', ['estabelecimento_id' => $estabelecimento->id], null);

        return response()->json(null, 204);
    }

    private function writeAudit(Request $request, string $entity, int $id, string $event, mixed $before, mixed $after, ?array $details = null): void
    {
        HistoricoAlteracao::create([
            'entidade' => $entity, 'entidade_id' => $id, 'usuario_responsavel_id' => $request->user()->id,
            'evento' => $event, 'valor_anterior' => $before === null ? null : json_encode($before),
            'valor_atual' => $after === null ? null : json_encode($after), 'detalhes' => $details,
        ]);
    }

    private function configurationKeyAllowed(string $key): bool
    {
        return preg_match('/^(app|mail|security|features|limits|integrations)\.[a-z0-9_.-]+$/', $key) === 1;
    }

    private function maskConfiguration(mixed $value): mixed
    {
        if (! is_array($value)) {
            return $value;
        }

        return collect($value)->mapWithKeys(function (mixed $item, string|int $key): array {
            $normalized = mb_strtolower((string) $key);
            if (preg_match('/(password|senha|secret|token|api[_-]?key|authorization)/', $normalized) === 1) {
                return [$key => '********'];
            }

            return [$key => is_array($item) ? $this->maskConfiguration($item) : $item];
        })->all();
    }

    public function migrateData(Request $request): JsonResponse
    {
        $data = $request->validate([
            'entidade' => ['required', Rule::in(['solicitacao_produto', 'cotacao', 'ordem_compra', 'nota_fiscal'])],
            'id' => ['required', 'integer'], 'origem_estabelecimento_id' => ['required', 'integer', 'exists:estabelecimento,id'],
            'destino_estabelecimento_id' => ['required', 'integer', 'different:origem_estabelecimento_id', 'exists:estabelecimento,id'],
            'motivo' => ['required', 'string', 'min:10', 'max:500'],
        ]);
        $source = Estabelecimento::query()->find($data['origem_estabelecimento_id']);
        $target = Estabelecimento::query()->find($data['destino_estabelecimento_id']);
        if ($source === null || $target === null) {
            throw ValidationException::withMessages(['estabelecimento_id' => ['Os estabelecimentos informados não existem.']]);
        }
        if (! $source->status || ! $target->status) {
            throw ValidationException::withMessages(['estabelecimento_id' => ['A migração exige estabelecimentos ativos.']]);
        }
        if ($source->empresa_id !== $target->empresa_id) {
            throw ValidationException::withMessages(['destino_estabelecimento_id' => ['Migração entre empresas exige rotina de reconciliação e não é permitida nesta operação.']]);
        }
        $record = DB::transaction(function () use ($data, $source, $target, $request): object {
            $record = DB::table($data['entidade'])->where('id', $data['id'])->where('empresa_id', $source->empresa_id)->where('estabelecimento_id', $source->id)->lockForUpdate()->first();
            if ($record === null) {
                throw ValidationException::withMessages(['id' => ['Registro não encontrado no estabelecimento de origem.']]);
            }
            $before = (array) $record;
            DB::table($data['entidade'])->where('id', $record->id)->update(['estabelecimento_id' => $target->id, 'modificado_em' => now()]);
            $after = (array) DB::table($data['entidade'])->where('id', $record->id)->first();
            if ($after === []) {
                throw ValidationException::withMessages(['id' => ['Não foi possível confirmar o registro migrado.']]);
            }
            $this->writeAudit($request, $data['entidade'], $record->id, 'edicao', $before, $after, ['operacao' => 'migracao', 'origem_estabelecimento_id' => $source->id, 'destino_estabelecimento_id' => $target->id, 'motivo' => $data['motivo']]);

            return (object) $after;
        });

        return response()->json(['data' => $record, 'message' => 'Migração realizada e auditada.']);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Enums\PerfilUsuario;
use App\Mail\BoasVindasUsuarioMail;
use App\Models\ClienteSaas;
use App\Models\Departamento;
use App\Models\Estabelecimento;
use App\Models\Notificacao;
use App\Models\Usuario;
use App\Support\CodigoPadrao;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class UsuarioController extends BaseApiController
{
    private ?string $lastPlainPassword = null;

    protected function model(): string
    {
        return Usuario::class;
    }

    protected function orderColumn(): string
    {
        return 'nome';
    }

    protected function indexQuery(): Builder
    {
        $empresaId = app(EmpresaContext::class)->empresaId();
        $actor = request()->user();
        $query = $actor?->isRoot() ? Usuario::query()
            ->where(function (Builder $userQuery) use ($empresaId): void {
                $userQuery->where('usuario.empresa_id', $empresaId)
                    ->orWhere(function (Builder $rootQuery): void {
                        $rootQuery->where('usuario.perfil', PerfilUsuario::Superadmin->value)
                            ->whereRaw("LOWER(TRIM(usuario.email)) IN ('root@scopi.com', 'root@aquisio.com')");
                    });
            }) : $this->newQuery();
        $query->where(function (Builder $userQuery) use ($empresaId, $actor): void {
            $userQuery->whereHas('departamento', fn (Builder $departmentQuery): Builder => $departmentQuery
                ->where('departamento.empresa_id', $empresaId));

            if ($actor?->isRoot()) {
                $userQuery->orWhere(function (Builder $rootQuery): void {
                    $rootQuery->where('usuario.perfil', PerfilUsuario::Superadmin->value)
                        ->whereRaw("LOWER(TRIM(usuario.email)) IN ('root@scopi.com', 'root@aquisio.com')");
                });
            }
        })
            ->with('departamento');
        $estabelecimentoId = app(EmpresaContext::class)->estabelecimentoId() ?? request()->query('estabelecimento_id');

        if ($actor?->perfil === PerfilUsuario::Gerente->value
            && ! in_array('usuarios.manage', $actor->permissoes, true)) {
            $query->where('departamento_id', $actor->departamento_id);
        }

        if ($estabelecimentoId !== null && ! $actor?->hasPerfil([PerfilUsuario::Superadmin->value, PerfilUsuario::Administrador->value])) {
            $query->whereHas('estabelecimentos', fn (Builder $establishmentQuery) => $establishmentQuery
                ->whereKey($estabelecimentoId)->where('usuario_estabelecimento.status', true));
        }

        foreach (['matricula', 'nome'] as $field) {
            if ($value = request()->query($field)) {
                $query->where($field, 'like', "%{$value}%");
            }
        }
        if ($departamentoId = request()->query('departamento_id')) {
            $query->where('departamento_id', $departamentoId);
        }
        if ($perfil = request()->query('perfil')) {
            $query->where('perfil', $perfil);
        }
        if (request()->has('status')) {
            $query->where('status', filter_var(request()->query('status'), FILTER_VALIDATE_BOOLEAN));
        }

        return $query;
    }

    protected function findOrFailById($id): Model
    {
        $actor = request()->user();
        $empresaId = app(EmpresaContext::class)->empresaId();
        $query = $actor?->hasPerfil(PerfilUsuario::Superadmin->value)
            ? Usuario::query()->where(function (Builder $userQuery) use ($empresaId): void {
                $userQuery->where('usuario.empresa_id', $empresaId)
                    ->orWhere(function (Builder $rootQuery): void {
                        $rootQuery->where('usuario.perfil', PerfilUsuario::Superadmin->value)
                            ->whereRaw("LOWER(TRIM(usuario.email)) IN ('root@scopi.com', 'root@aquisio.com')");
                    });
            })->where($this->lookupColumn(), $id)
            : $this->newQuery()->where($this->lookupColumn(), $id);

        if ($actor?->perfil === PerfilUsuario::Gerente->value
            && ! in_array('usuarios.manage', $actor->permissoes, true)) {
            $query->where('departamento_id', $actor->departamento_id);
        }

        return $query->firstOrFail();
    }

    private function senhaRule(): array
    {
        return ['string', Password::min(8)];
    }

    protected function storeRules(): array
    {
        return [
            'matricula' => ['sometimes', 'nullable', 'string', 'max:30'],
            'departamento_id' => ['required', 'integer', 'exists:departamento,id'],
            'nome' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:255', Rule::unique('usuario', 'email')->whereNull('deletado_em')],
            'senha' => array_merge(['sometimes', 'nullable'], $this->senhaRule()),
            'contato' => ['sometimes', 'nullable', 'string', 'max:30'],
            'perfil' => ['sometimes', Rule::enum(PerfilUsuario::class)],
            'status' => ['sometimes', 'boolean'],
            'estabelecimento_id' => ['sometimes', 'integer', 'exists:estabelecimento,id'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'matricula' => ['sometimes', 'nullable', 'string', 'max:30'],
            'departamento_id' => ['sometimes', 'integer', 'exists:departamento,id'],
            'nome' => ['sometimes', 'string', 'max:150'],
            'email' => ['sometimes', 'email', 'max:255', Rule::unique('usuario', 'email')->ignore($id)->whereNull('deletado_em')],
            'senha' => array_merge(['sometimes', 'nullable'], $this->senhaRule()),
            'contato' => ['sometimes', 'nullable', 'string', 'max:30'],
            'perfil' => ['sometimes', Rule::enum(PerfilUsuario::class)],
            'status' => ['sometimes', 'boolean'],
            'estabelecimento_id' => ['sometimes', 'integer', 'exists:estabelecimento,id'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $this->lastPlainPassword = null;
        $actor = request()->user();
        $requestedProfile = $data['perfil'] ?? null;
        $target = $isUpdate
            ? $this->findOrFailById(request()->route('usuario') ?? request()->route('id'))
            : null;

        if (array_key_exists('email', $data)) {
            $requestedEmail = mb_strtolower(trim((string) $data['email']));
            $changesToRootEmail = in_array($requestedEmail, ['root@scopi.com', 'root@aquisio.com'], true);
            $changesRootEmail = $target?->isRoot() && $requestedEmail !== mb_strtolower(trim((string) $target->email));

            if ((! $actor?->isRoot() && $changesToRootEmail) || (! $actor?->isRoot() && $changesRootEmail)) {
                throw ValidationException::withMessages(['email' => ['Somente o root autenticado pode controlar o e-mail da conta root.']]);
            }
        }

        if ($requestedProfile === PerfilUsuario::Superadmin->value && ! $actor?->hasPerfil(PerfilUsuario::Superadmin->value)) {
            throw ValidationException::withMessages(['perfil' => ['Somente um superadministrador pode promover um usuário a superadmin.']]);
        }

        if (in_array($requestedProfile, [PerfilUsuario::Administrador->value, PerfilUsuario::Gerente->value], true)
            && ! $actor?->hasPerfil([PerfilUsuario::Administrador->value, PerfilUsuario::Superadmin->value])) {
            throw ValidationException::withMessages(['perfil' => ['Somente um administrador pode promover usuários a administrador ou gerente.']]);
        }

        if ($isUpdate && array_key_exists('perfil', $data) && ! $actor?->hasPerfil(PerfilUsuario::Superadmin->value)) {
            if ($target?->perfil === PerfilUsuario::Superadmin->value) {
                throw ValidationException::withMessages(['perfil' => ['Somente um superadministrador pode alterar privilégios de perfil.']]);
            }
        }

        $data = $this->normalizeStatus(parent::prepareData($data, $isUpdate));
        $empresaId = app(EmpresaContext::class)->empresaId();
        if (isset($data['departamento_id']) && ! Departamento::query()->whereKey($data['departamento_id'])->where('empresa_id', $empresaId)->exists()) {
            throw ValidationException::withMessages(['departamento_id' => ['O departamento não pertence à empresa selecionada.']]);
        }
        if (isset($data['estabelecimento_id']) && ! Estabelecimento::query()->whereKey($data['estabelecimento_id'])->where('empresa_id', $empresaId)->where('status', true)->exists()) {
            throw ValidationException::withMessages(['estabelecimento_id' => ['O estabelecimento não pertence à empresa ativa selecionada.']]);
        }
        if (array_key_exists('senha', $data) && ($data['senha'] === null || $data['senha'] === '')) {
            unset($data['senha']);
        }
        if (! $isUpdate && empty($data['senha'])) {
            $data['senha'] = 'Aq#9'.Str::random(7).'a!';
        }
        if (! $isUpdate && empty($data['matricula'])) {
            $ehRoot = ($data['perfil'] ?? null) === PerfilUsuario::Superadmin->value && $empresaId === null;
            $data['matricula'] = CodigoPadrao::proximoSequencial(
                'usuario',
                'matricula',
                $ehRoot ? 'ROOT' : 'US',
                $empresaId,
                3,
            );
        }

        return $data;
    }

    protected function persistData(array $data): array
    {
        if (isset($data['senha']) && is_string($data['senha'])) {
            $this->lastPlainPassword = $data['senha'];
            $data['senha'] = Hash::make($data['senha']);
        }

        // Ownership e privilégios são controlados pelo contexto/actor, não
        // por mass assignment do payload.
        unset($data['empresa_id'], $data['estabelecimento_id']);

        // Administradores de tenant podem definir o perfil operacional e status, mas
        // outros perfis não podem alterar status arbitrariamente.
        if (! request()->user()?->hasPerfil([PerfilUsuario::Superadmin->value, PerfilUsuario::Administrador->value])) {
            unset($data['status']);
        }

        return parent::persistData($data);
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $this->applyPrivilegedAttributes($record, $request);
        $this->syncEstabelecimento($record, $request);
        if ($record instanceof Usuario) {
            $this->notifyDepartmentManager($record, 'cadastrado');
            if ($this->lastPlainPassword && filled($record->email)) {
                try {
                    Mail::to($record->email)->send(new BoasVindasUsuarioMail($record, $this->lastPlainPassword));
                } catch (\Throwable $e) {
                    Log::warning('Falha ao enviar e-mail de boas-vindas ao usuário.', [
                        'usuario_id' => $record->id,
                        'exception' => $e::class,
                    ]);
                }
            }
        }
        parent::afterStore($record, $request);
    }

    protected function beforeStore(Request $request): void
    {
        $empresaId = app(EmpresaContext::class)->empresaId() ?? $request->user()?->empresa_id;
        $clienteId = Usuario::query()->whereKey($request->user()?->id)->with('empresa')->first()?->empresa?->cliente_saas_id;
        if ($clienteId === null && $empresaId !== null) {
            $clienteId = DB::table('empresa')->where('id', $empresaId)->value('cliente_saas_id');
        }
        if ($clienteId !== null) {
            $cliente = ClienteSaas::query()->lockForUpdate()->findOrFail($clienteId);
            $cliente->assertCanCreateUsuario();
        }
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        $this->applyPrivilegedAttributes($record, $request);
        $this->syncEstabelecimento($record, $request);
        if ($record instanceof Usuario) {
            $this->notifyDepartmentManager($record, 'atualizado');
            $this->notifyUserAccountUpdated($record);
            if ($this->lastPlainPassword && filled($record->email)) {
                try {
                    Mail::to($record->email)->send(new BoasVindasUsuarioMail($record, $this->lastPlainPassword, true));
                } catch (\Throwable $e) {
                    Log::warning('Falha ao enviar e-mail de nova senha provisória ao usuário.', [
                        'usuario_id' => $record->id,
                        'exception' => $e::class,
                    ]);
                }
            }
        }
        parent::afterUpdate($record, $request);
    }

    private function notifyUserAccountUpdated(Usuario $usuario): void
    {
        $estabelecimentoId = app(EmpresaContext::class)->estabelecimentoId()
            ?? $usuario->estabelecimentos()->wherePivot('status', true)->value('estabelecimento.id');

        $statusLabel = $usuario->status ? 'Ativo' : 'Inativo';
        Notificacao::create([
            'usuario_destinatario_id' => $usuario->id,
            'estabelecimento_id' => $estabelecimentoId,
            'assunto' => 'Atualização no seu cadastro de usuário',
            'mensagem' => "Seus dados de acesso foram atualizados (Perfil: {$usuario->perfil}, Status: {$statusLabel}).",
            'categoria' => 'sistema',
            'lida' => false,
            'data' => now(),
        ]);
    }

    private function notifyDepartmentManager(Usuario $usuario, string $acao = 'vinculado'): void
    {
        if (! $usuario->departamento_id) {
            return;
        }

        $departamento = Departamento::find($usuario->departamento_id);
        if (! $departamento) {
            return;
        }

        $estabelecimentoId = app(EmpresaContext::class)->estabelecimentoId()
            ?? $usuario->estabelecimentos()->wherePivot('status', true)->value('estabelecimento.id');

        $gerentes = Usuario::query()
            ->where('departamento_id', $departamento->id)
            ->where('perfil', PerfilUsuario::Gerente->value)
            ->where('id', '!=', $usuario->id)
            ->get();

        foreach ($gerentes as $gerente) {
            Notificacao::create([
                'usuario_destinatario_id' => $gerente->id,
                'estabelecimento_id' => $estabelecimentoId,
                'assunto' => "Colaborador {$acao} no departamento",
                'mensagem' => "O colaborador {$usuario->nome} ({$usuario->matricula}) foi {$acao} ao departamento {$departamento->nome}.",
                'categoria' => 'sistema',
                'lida' => false,
                'data' => now(),
            ]);
        }
    }

    private function syncEstabelecimento(Model $record, Request $request): void
    {
        $estabelecimentoId = $request->input('estabelecimento_id')
            ?? app(EmpresaContext::class)->estabelecimentoId();

        if ($estabelecimentoId === null) {
            return;
        }

        $estabelecimento = Estabelecimento::query()
            ->whereKey($estabelecimentoId)
            ->where('empresa_id', app(EmpresaContext::class)->empresaId())
            ->where('status', true)
            ->first();

        if ($estabelecimento === null) {
            throw ValidationException::withMessages([
                'estabelecimento_id' => ['O estabelecimento selecionado não pertence à empresa ativa ou está inativo.'],
            ]);
        }

        $record->estabelecimentos()->syncWithoutDetaching([
            $estabelecimento->id => [
                'departamento_id' => $record->departamento_id,
                'perfil' => $record->perfil,
                'status' => (bool) $record->status,
            ],
        ]);
    }

    private function applyPrivilegedAttributes(Model $record, Request $request): void
    {
        $user = $request->user();
        $isPrivileged = $user?->hasPerfil([PerfilUsuario::Superadmin->value, PerfilUsuario::Administrador->value]);
        $dirty = false;
        if ($isPrivileged && $request->has('perfil')) {
            $record->perfil = (string) $request->input('perfil');
            $dirty = true;
        }
        if ($isPrivileged && $request->has('status')) {
            $novoStatus = filter_var($request->input('status'), FILTER_VALIDATE_BOOLEAN);
            $record->status = $novoStatus;
            if ($novoStatus) {
                $record->tentativas_falhas = 0;
                $record->ultima_tentativa = null;
            }
            $dirty = true;
        }
        if ($dirty) {
            $record->save();
            $this->pendingChangedAttributes = array_merge($this->pendingChangedAttributes, $record->getChanges());
        }
        if ($record instanceof Usuario && ! $record->status) {
            $record->tokens()->delete();
        }
    }

    protected function serialize(mixed $record): mixed
    {
        return $record instanceof Model ? parent::serialize($record->makeHidden('senha')) : parent::serialize($record);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Enums\PerfilUsuario;
use App\Models\Usuario;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UsuarioController extends BaseApiController
{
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
        $query = $this->newQuery()->with('departamento');

        if ($matricula = request()->query('matricula')) {
            $query->where('matricula', 'like', "%{$matricula}%");
        }

        if ($nome = request()->query('nome')) {
            $query->where('nome', 'like', "%{$nome}%");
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

    /**
     * Regra única de senha: mínimo 12 + maiúscula/minúscula/número/símbolo.
     *
     * @return array<int, mixed>
     */
    private function senhaRule(): array
    {
        return ['string', Password::min(12)->mixedCase()->numbers()->symbols()];
    }

    protected function storeRules(): array
    {
        return [
            'matricula' => ['sometimes', 'nullable', 'string', 'max:30'],
            'departamento_id' => ['required', 'integer', 'exists:departamento,id'],
            'nome' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:255', 'unique:usuario,email'],
            'senha' => array_merge(['required'], $this->senhaRule()),
            'contato' => ['sometimes', 'nullable', 'string', 'max:30'],
            'perfil' => ['sometimes', Rule::enum(PerfilUsuario::class)],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'matricula' => ['sometimes', 'nullable', 'string', 'max:30'],
            'departamento_id' => ['sometimes', 'integer', 'exists:departamento,id'],
            'nome' => ['sometimes', 'string', 'max:150'],
            'email' => ['sometimes', 'email', 'max:255', 'unique:usuario,email,'.$id],
            'senha' => array_merge(['sometimes', 'nullable'], $this->senhaRule()),
            'contato' => ['sometimes', 'nullable', 'string', 'max:30'],
            'perfil' => ['sometimes', Rule::enum(PerfilUsuario::class)],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->normalizeStatus(parent::prepareData($data, $isUpdate));

        // Apenas remove senha vazia; o hash acontece em persistData(),
        // DEPOIS da validacao, para que min:6 valide a senha real
        // (hash bcrypt tem 60 caracteres e sempre passaria em min:6).
        if (array_key_exists('senha', $data) && ($data['senha'] === null || $data['senha'] === '')) {
            unset($data['senha']);
        }

        return $data;
    }

    protected function persistData(array $data): array
    {
        if (isset($data['senha']) && is_string($data['senha'])) {
            $data['senha'] = Hash::make($data['senha']);
        }

        return parent::persistData($data);
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $this->applyPrivilegedAttributes($record, $request);
        parent::afterStore($record, $request);
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        $this->applyPrivilegedAttributes($record, $request);
        parent::afterUpdate($record, $request);
    }

    private function applyPrivilegedAttributes(Model $record, Request $request): void
    {
        $dirty = false;
        $user = $request->user();
        $podeAlterarAtributosPrivilegiados = ! $user || $user->perfil === 'administrador';

        if ($podeAlterarAtributosPrivilegiados && $request->has('perfil')) {
            $record->perfil = (string) $request->input('perfil');
            $dirty = true;
        }

        if ($podeAlterarAtributosPrivilegiados && $request->has('status')) {
            $record->status = filter_var($request->input('status'), FILTER_VALIDATE_BOOLEAN);
            $dirty = true;
        }

        if ($dirty) {
            $record->save();
        }
    }

    protected function serialize(mixed $record): mixed
    {
        if ($record instanceof Model) {
            $record = $record->makeHidden('senha');
        }

        return parent::serialize($record);
    }
}

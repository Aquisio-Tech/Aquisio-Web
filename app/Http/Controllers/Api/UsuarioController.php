<?php

namespace App\Http\Controllers\Api;

use App\Models\Usuario;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Hash;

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

    protected function storeRules(): array
    {
        return [
            'matricula' => ['sometimes', 'nullable', 'string', 'max:30'],
            'departamento_id' => ['required', 'integer', 'exists:departamento,id'],
            'nome' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:255', 'unique:usuario,email'],
            'senha' => ['required', 'string', 'min:6'],
            'contato' => ['sometimes', 'nullable', 'string', 'max:30'],
            'perfil' => ['sometimes', 'string', 'max:50'],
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
            'senha' => ['sometimes', 'nullable', 'string', 'min:6'],
            'contato' => ['sometimes', 'nullable', 'string', 'max:30'],
            'perfil' => ['sometimes', 'string', 'max:50'],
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

    protected function serialize(mixed $record): mixed
    {
        if ($record instanceof Model) {
            $record = $record->makeHidden('senha');
        }

        return parent::serialize($record);
    }
}

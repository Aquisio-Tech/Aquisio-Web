<?php

namespace App\Http\Controllers\Api;

use App\Enums\PerfilUsuario;
use App\Models\Departamento;
use App\Models\Notificacao;
use App\Models\Usuario;
use App\Support\CodigoPadrao;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DepartamentoController extends BaseApiController
{
    protected function model(): string
    {
        return Departamento::class;
    }

    protected function orderColumn(): string
    {
        return 'nome';
    }

    protected function indexQuery(): Builder
    {
        return $this->newQuery()
            ->select('departamento.*')
            ->selectSub(
                Usuario::query()
                    ->select('id')
                    ->whereColumn('usuario.departamento_id', 'departamento.id')
                    ->whereIn('usuario.perfil', [PerfilUsuario::Gerente->value, PerfilUsuario::Administrador->value])
                    ->where('usuario.status', true)
                    ->whereNull('usuario.deletado_em')
                    ->orderByRaw("FIELD(usuario.perfil, 'gerente', 'administrador')")
                    ->orderBy('usuario.id')
                    ->limit(1),
                'gerente_id'
            )
            ->selectSub(
                Usuario::query()
                    ->select('nome')
                    ->whereColumn('usuario.departamento_id', 'departamento.id')
                    ->whereIn('usuario.perfil', [PerfilUsuario::Gerente->value, PerfilUsuario::Administrador->value])
                    ->where('usuario.status', true)
                    ->whereNull('usuario.deletado_em')
                    ->orderByRaw("FIELD(usuario.perfil, 'gerente', 'administrador')")
                    ->orderBy('usuario.id')
                    ->limit(1),
                'gerente_nome'
            );
    }

    protected function storeRules(): array
    {
        return [
            'codigo' => ['required', 'string', 'max:30', Rule::unique('departamento', 'codigo')->whereNull('deletado_em')->where('empresa_id', app(EmpresaContext::class)->empresaId())],
            'nome' => ['required', 'string', 'max:100', Rule::unique('departamento', 'nome')->whereNull('deletado_em')->where('empresa_id', app(EmpresaContext::class)->empresaId())],
            'gerente_responsavel_id' => ['sometimes', 'nullable', 'integer', 'exists:usuario,id'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'codigo' => ['sometimes', 'string', 'max:30', Rule::unique('departamento', 'codigo')->ignore($id)->whereNull('deletado_em')->where('empresa_id', app(EmpresaContext::class)->empresaId())],
            'nome' => ['sometimes', 'string', 'max:100', Rule::unique('departamento', 'nome')->ignore($id)->whereNull('deletado_em')->where('empresa_id', app(EmpresaContext::class)->empresaId())],
            'gerente_responsavel_id' => ['sometimes', 'nullable', 'integer', 'exists:usuario,id'],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function persistData(array $data): array
    {
        unset($data['gerente_responsavel_id']);

        return parent::persistData($data);
    }

    protected function afterStore(Model $record, Request $request): void
    {
        if ($record instanceof Departamento) {
            $this->syncGerenteResponsavel($record, $request);
        }
        parent::afterStore($record, $request);
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->normalizeStatus(parent::prepareData($data, $isUpdate));

        if (! $isUpdate && (! isset($data['codigo']) || trim((string) $data['codigo']) === '')) {
            $data['codigo'] = CodigoPadrao::proximoSequencial(
                'departamento',
                'codigo',
                'DEP',
                app(EmpresaContext::class)->empresaId(),
                3,
            );
        } elseif ($isUpdate && array_key_exists('codigo', $data) && trim((string) $data['codigo']) === '') {
            unset($data['codigo']);
        }

        return $data;
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($record instanceof Departamento) {
            $this->syncGerenteResponsavel($record, $request);
            $estabelecimentoId = app(EmpresaContext::class)->estabelecimentoId();
            $statusLabel = $record->status ? 'Ativo' : 'Inativo';
            $gerentes = Usuario::query()
                ->where('departamento_id', $record->id)
                ->where('perfil', PerfilUsuario::Gerente->value)
                ->where('status', true)
                ->get();

            foreach ($gerentes as $gerente) {
                Notificacao::create([
                    'usuario_destinatario_id' => $gerente->id,
                    'estabelecimento_id' => $estabelecimentoId,
                    'assunto' => "Departamento {$record->nome} atualizado",
                    'mensagem' => "Os dados do departamento {$record->codigo} - {$record->nome} foram atualizados (Status: {$statusLabel}).",
                    'categoria' => 'sistema',
                    'lida' => false,
                    'data' => now(),
                ]);
            }
        }

        parent::afterUpdate($record, $request);
    }

    private function syncGerenteResponsavel(Departamento $record, Request $request): void
    {
        $gerenteId = $request->input('gerente_responsavel_id');
        if (! $gerenteId || ! is_numeric($gerenteId)) {
            return;
        }

        $empresaId = app(EmpresaContext::class)->empresaId();
        $usuario = Usuario::query()
            ->where('id', (int) $gerenteId)
            ->where('empresa_id', $empresaId)
            ->first();

        if (! $usuario) {
            return;
        }

        $oldGerente = Usuario::query()
            ->where('departamento_id', $record->id)
            ->whereIn('perfil', [PerfilUsuario::Gerente->value, PerfilUsuario::Administrador->value])
            ->where('status', true)
            ->orderByRaw("FIELD(perfil, 'gerente', 'administrador')")
            ->first();

        if ($usuario->departamento_id !== $record->id || ! in_array($usuario->perfil, [PerfilUsuario::Gerente->value, PerfilUsuario::Administrador->value], true)) {
            $usuario->departamento_id = $record->id;
            if (! in_array($usuario->perfil, [PerfilUsuario::Gerente->value, PerfilUsuario::Administrador->value], true)) {
                $usuario->perfil = PerfilUsuario::Gerente->value;
            }
            $usuario->save();

            if ($oldGerente?->id !== $usuario->id) {
                $this->recordHistory(
                    $record,
                    'edicao',
                    'gerente_responsavel_id',
                    $oldGerente?->nome ?? '—',
                    $usuario->nome,
                    ['campo' => 'gerente_responsavel_id']
                );
            }
        }
    }
}

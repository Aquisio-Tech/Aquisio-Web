<?php

namespace App\Http\Controllers\Api;

use App\Enums\PerfilUsuario;
use App\Models\Departamento;
use App\Models\Notificacao;
use App\Models\Usuario;
use App\Support\Tenancy\EmpresaContext;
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

    protected function storeRules(): array
    {
        return [
            'codigo' => ['required', 'string', 'max:30', Rule::unique('departamento', 'codigo')->whereNull('deletado_em')->where('empresa_id', app(EmpresaContext::class)->empresaId())],
            'nome' => ['required', 'string', 'max:100', Rule::unique('departamento', 'nome')->whereNull('deletado_em')->where('empresa_id', app(EmpresaContext::class)->empresaId())],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'codigo' => ['sometimes', 'string', 'max:30', Rule::unique('departamento', 'codigo')->ignore($id)->whereNull('deletado_em')->where('empresa_id', app(EmpresaContext::class)->empresaId())],
            'nome' => ['sometimes', 'string', 'max:100', Rule::unique('departamento', 'nome')->ignore($id)->whereNull('deletado_em')->where('empresa_id', app(EmpresaContext::class)->empresaId())],
            'status' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        return $this->normalizeStatus(parent::prepareData($data, $isUpdate));
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($record instanceof Departamento) {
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
}

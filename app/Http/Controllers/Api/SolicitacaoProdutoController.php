<?php

namespace App\Http\Controllers\Api;

use App\Models\SolicitacaoProduto;
use App\Models\SolicitacaoProdutoItem;
use App\Models\Usuario;
use App\Support\CodigoPadrao;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class SolicitacaoProdutoController extends BaseApiController
{
    protected function model(): string
    {
        return SolicitacaoProduto::class;
    }

    protected function orderColumn(): string
    {
        return 'solicitacao_produto.numero';
    }

    protected function indexQuery(): Builder
    {
        $query = $this->newQuery()
            ->select('solicitacao_produto.*')
            ->selectSub(
                DB::table('departamento as d')
                    ->select('d.nome')
                    ->whereColumn('d.id', 'solicitacao_produto.departamento_solicitante_id'),
                'departamento_nome'
            )
            ->selectSub(
                DB::table('usuario as u')
                    ->select('u.nome')
                    ->whereColumn('u.id', 'solicitacao_produto.usuario_solicitante_id'),
                'solicitante_nome'
            )
            ->selectSub(
                DB::table('usuario as g')
                    ->select('g.nome')
                    ->whereColumn('g.id', 'solicitacao_produto.gerente_responsavel_id'),
                'autorizado_por'
            );

        $user = auth()->user();
        if ($user && ! $user->canViewAllSolicitacoes()) {
            $query->where('solicitacao_produto.departamento_solicitante_id', $user->departamento_id);
        }

        return $query;
    }

    protected function storeRules(): array
    {
        $context = app(EmpresaContext::class);
        $exercicio = CodigoPadrao::resolverExercicio(request()->input('exercicio'));

        return [
            'exercicio' => ['sometimes', 'nullable', 'integer', 'min:1900', 'max:2100'],
            'numero' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::unique('solicitacao_produto', 'numero')
                    ->where('empresa_id', $context->empresaId())
                    ->where('estabelecimento_id', $context->estabelecimentoId())
                    ->where('exercicio', $exercicio)
                    ->whereNull('deletado_em'),
            ],
            'departamento_solicitante_id' => ['required', 'integer', 'exists:departamento,id'],
            'usuario_solicitante_id' => ['required', 'integer', 'exists:usuario,id'],
            'gerente_responsavel_id' => ['nullable', 'integer', 'exists:usuario,id'],
            'justificativa' => ['required', 'string'],
            'status' => ['sometimes', 'string', 'in:aberto,autorizado,em_cotacao,concluido,cancelado'],
            'data_autorizacao' => ['nullable', 'date'],
            'itens' => ['required', 'array', 'min:1'],
            'itens.*' => ['required', 'array'],
            'itens.*.produto_id' => ['required_with:itens', 'integer', 'exists:produto,id'],
            'itens.*.quantidade' => ['required_with:itens', 'numeric', 'gt:0'],
            'itens.*.observacao' => ['nullable', 'string'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'departamento_solicitante_id' => ['sometimes', 'integer', 'exists:departamento,id'],
            'usuario_solicitante_id' => ['sometimes', 'integer', 'exists:usuario,id'],
            'gerente_responsavel_id' => ['nullable', 'integer', 'exists:usuario,id'],
            'justificativa' => ['sometimes', 'string'],
            'status' => ['sometimes', 'string', 'in:aberto,autorizado,em_cotacao,concluido,cancelado'],
            'data_autorizacao' => ['nullable', 'date'],
            'itens' => ['sometimes', 'array', 'min:1'],
            'itens.*.produto_id' => ['required_with:itens', 'integer', 'exists:produto,id'],
            'itens.*.quantidade' => ['required_with:itens', 'numeric', 'gt:0'],
            'itens.*.observacao' => ['nullable', 'string'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->mapCodigoParaNumero(parent::prepareData($data, $isUpdate), $isUpdate);

        $user = auth()->user();
        if (! $isUpdate && $user !== null && ! $this->canCreateDelegatedSolicitacao($user)) {
            $data['usuario_solicitante_id'] = $user->id;
            $data['departamento_solicitante_id'] = $user->departamento_id;
            unset($data['gerente_responsavel_id'], $data['data_autorizacao'], $data['status']);
        } elseif (! $isUpdate) {
            if (empty($data['usuario_solicitante_id']) && $user !== null) {
                $data['usuario_solicitante_id'] = $user->id;
            }
            if (empty($data['departamento_solicitante_id']) && $user?->departamento_id !== null) {
                $data['departamento_solicitante_id'] = $user->departamento_id;
            }
            $data['status'] = 'aberto';
            $data['data_autorizacao'] = null;
        }

        if (! $isUpdate) {
            $data['exercicio'] = CodigoPadrao::resolverExercicio($data['exercicio'] ?? null);
            if (empty($data['numero'])) {
                $data['numero'] = $this->nextNumero('solicitacao_produto', (int) $data['exercicio']);
            }
        }

        return $data;
    }

    protected function beforeStore(Request $request): void
    {
        $data = $request->all();
        $usuario = $request->user();
        if ($usuario !== null && ! $this->canCreateDelegatedSolicitacao($usuario)) {
            $data['usuario_solicitante_id'] = $usuario->id;
            $data['departamento_solicitante_id'] = $usuario->departamento_id;
        }

        $this->assertSolicitanteRelations($data);

        if ($usuario !== null && ! in_array('solicitacoes.authorize', $usuario->permissoes, true)
            && (($data['status'] ?? 'aberto') !== 'aberto' || ! empty($data['data_autorizacao'] ?? null))) {
            throw ValidationException::withMessages([
                'status' => ['Este perfil não pode autorizar solicitações durante a criação.'],
            ]);
        }
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $this->replaceItens($record, (array) $request->input('itens', []));
        parent::afterStore($record, $request);
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($request->has('itens')) {
            $this->replaceItens($record, (array) $request->input('itens'));
        }
        parent::afterUpdate($record, $request);
    }

    protected function afterDestroy(Model $record): void
    {
        DB::table('solicitacao_produto_item')
            ->where('solicitacao_produto_id', $record->id)
            ->whereNull('deletado_em')
            ->update(['deletado_em' => now(), 'modificado_em' => now()]);
    }

    protected function replaceItens(Model $record, array $itens): void
    {
        $this->syncChildrenWithModel(
            SolicitacaoProdutoItem::class,
            'solicitacao_produto_id',
            (int) $record->id,
            collect($itens)
                ->map(fn ($item) => [
                    'produto_id' => $item['produto_id'],
                    'quantidade' => $item['quantidade'],
                    'observacao' => $item['observacao'] ?? null,
                ])
                ->all()
        );
    }

    private function assertSolicitanteRelations(array $data): void
    {
        $empresaId = app(EmpresaContext::class)->empresaId();
        $departamentoId = (int) ($data['departamento_solicitante_id'] ?? 0);
        $usuarioId = (int) ($data['usuario_solicitante_id'] ?? 0);

        $departamento = DB::table('departamento')->where('id', $departamentoId)->where('empresa_id', $empresaId)
            ->where('status', true)->whereNull('deletado_em')->first();
        $usuario = DB::table('usuario')->where('id', $usuarioId)
            ->where(function ($query) use ($empresaId): void {
                $query->where('empresa_id', $empresaId)
                    ->orWhereNull('empresa_id')
                    ->orWhereExists(function ($sub) use ($empresaId): void {
                        $sub->select(DB::raw(1))
                            ->from('usuario_estabelecimento')
                            ->join('estabelecimento', 'estabelecimento.id', '=', 'usuario_estabelecimento.estabelecimento_id')
                            ->whereColumn('usuario_estabelecimento.usuario_id', 'usuario.id')
                            ->where('estabelecimento.empresa_id', $empresaId)
                            ->where('usuario_estabelecimento.status', true);
                    });
            })
            ->where('status', true)->whereNull('deletado_em')->first();

        if ($departamento === null) {
            throw ValidationException::withMessages(['departamento_solicitante_id' => ['O departamento deve pertencer à empresa selecionada e estar ativo.']]);
        }
        $actor = auth()->user();
        $canDelegate = $actor instanceof Usuario && $this->canCreateDelegatedSolicitacao($actor);
        $isGlobalOrRoot = $usuario !== null && ($usuario->empresa_id === null || in_array(mb_strtolower(trim((string) $usuario->email)), ['root@scopi.com', 'root@aquisio.com'], true));
        if ($usuario === null || (! $isGlobalOrRoot && ! $canDelegate && $usuario->departamento_id !== null && (int) $usuario->departamento_id !== $departamentoId)) {
            throw ValidationException::withMessages(['usuario_solicitante_id' => ['O usuário deve pertencer à empresa, estar ativo e estar vinculado ao departamento informado.']]);
        }

        $gerenteId = $data['gerente_responsavel_id'] ?? null;
        if ($gerenteId !== null && ! DB::table('usuario')->where('id', $gerenteId)
            ->where(function ($query) use ($empresaId): void {
                $query->where('empresa_id', $empresaId)
                    ->orWhereNull('empresa_id');
            })
            ->where('status', true)->whereNull('deletado_em')->exists()) {
            throw ValidationException::withMessages(['gerente_responsavel_id' => ['O responsável deve pertencer à empresa selecionada e estar ativo.']]);
        }
    }

    private function canCreateDelegatedSolicitacao(Usuario $user): bool
    {
        return in_array('solicitacoes.create.delegated', $user->permissoes_efetivas, true);
    }

    protected function loadRelations(Model $record): Model
    {
        $itens = DB::table('solicitacao_produto_item as spi')
            ->join('produto as p', 'p.id', '=', 'spi.produto_id')
            ->where('spi.solicitacao_produto_id', $record->id)
            ->whereNull('spi.deletado_em')
            ->whereNull('p.deletado_em')
            ->leftJoin('produto_unidade as pu', function ($join) {
                $join->on('pu.produto_id', '=', 'p.id')
                    ->where('pu.principal', 1)
                    ->whereNull('pu.deletado_em');
            })
            ->leftJoin('unidade_medida as um', 'um.id', '=', 'pu.unidade_medida_id')
            ->leftJoin('categoria as cat', 'cat.id', '=', 'p.categoria_id')
            ->select(
                'spi.id',
                'spi.produto_id',
                'p.codigo as produto_codigo',
                'p.nome as produto_nome',
                'p.categoria_id',
                'p.status',
                'um.sigla as unidade_sigla',
                'cat.nome as categoria_nome',
                'spi.quantidade',
                'spi.observacao'
            )
            ->get();

        $record->setRelation('itens', $itens);

        if ($record->getAttribute('departamento_nome') === null && $record->getAttribute('departamento_solicitante_id') !== null) {
            $record->setAttribute(
                'departamento_nome',
                DB::table('departamento')->where('id', $record->getAttribute('departamento_solicitante_id'))->value('nome')
            );
        }

        if ($record->getAttribute('solicitante_nome') === null && $record->getAttribute('usuario_solicitante_id') !== null) {
            $record->setAttribute(
                'solicitante_nome',
                DB::table('usuario')->where('id', $record->getAttribute('usuario_solicitante_id'))->value('nome')
            );
        }

        if ($record->getAttribute('autorizado_por') === null && $record->getAttribute('gerente_responsavel_id') !== null) {
            $record->setAttribute(
                'autorizado_por',
                DB::table('usuario')->where('id', $record->getAttribute('gerente_responsavel_id'))->value('nome')
            );
        }

        return $record;
    }

    protected function serialize(mixed $record): mixed
    {
        if ($record instanceof Model && ! $record->relationLoaded('itens')) {
            return $this->loadRelations($record);
        }

        return $record;
    }
}

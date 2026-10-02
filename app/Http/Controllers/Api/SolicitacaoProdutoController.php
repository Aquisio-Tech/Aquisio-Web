<?php

namespace App\Http\Controllers\Api;

use App\Models\SolicitacaoProduto;
use App\Models\SolicitacaoProdutoItem;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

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
            ->selectRaw('d.nome as departamento_nome')
            ->selectRaw('u.nome as solicitante_nome')
            ->leftJoin('departamento as d', 'd.id', '=', 'solicitacao_produto.departamento_solicitante_id')
            ->leftJoin('usuario as u', 'u.id', '=', 'solicitacao_produto.usuario_solicitante_id');

        $user = auth()->user();
        if ($user && $user->perfil === 'usuario') {
            $query->where(function ($q) use ($user) {
                $q->where('solicitacao_produto.usuario_solicitante_id', $user->id)
                    ->orWhere('solicitacao_produto.departamento_solicitante_id', $user->departamento_id);
            });
        }

        return $query;
    }

    protected function storeRules(): array
    {
        return [
            'numero' => ['sometimes', 'nullable', 'integer', Rule::unique('solicitacao_produto', 'numero')->whereNull('deletado_em')],
            'departamento_solicitante_id' => ['required', 'integer', 'exists:departamento,id'],
            'usuario_solicitante_id' => ['required', 'integer', 'exists:usuario,id'],
            'gerente_responsavel_id' => ['nullable', 'integer', 'exists:usuario,id'],
            'justificativa' => ['required', 'string'],
            'status' => ['sometimes', 'string', 'in:aberto,autorizado,em_cotacao,concluido,cancelado'],
            'data_autorizacao' => ['nullable', 'date'],
            'itens' => ['required', 'array', 'min:1'],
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

        if (! $isUpdate && empty($data['numero'])) {
            $data['numero'] = $this->nextNumero('solicitacao_produto');
        }

        return $data;
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $this->replaceItens($record, (array) $request->input('itens', []));
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($request->has('itens')) {
            $this->replaceItens($record, (array) $request->input('itens'));
        }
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

    protected function loadRelations(Model $record): Model
    {
        $itens = DB::table('solicitacao_produto_item as spi')
            ->join('produto as p', 'p.id', '=', 'spi.produto_id')
            ->where('spi.solicitacao_produto_id', $record->id)
            ->whereNull('spi.deletado_em')
            ->select('spi.id', 'spi.produto_id', 'p.codigo as produto_codigo', 'p.nome as produto_nome', 'spi.quantidade', 'spi.observacao')
            ->get();

        $record->setRelation('itens', $itens);

        return $record;
    }
}

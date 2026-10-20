<?php

namespace App\Http\Controllers\Api;

use App\Models\Cotacao;
use App\Models\CotacaoItem;
use App\Models\Notificacao;
use App\Models\OrdemCompra;
use App\Models\OrdemCompraItem;
use App\Models\SolicitacaoProduto;
use App\Models\Usuario;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CotacaoController extends BaseApiController
{
    protected function model(): string
    {
        return Cotacao::class;
    }

    protected function orderColumn(): string
    {
        return 'cotacao.numero';
    }

    protected function indexQuery(): Builder
    {
        return $this->newQuery()
            ->select('cotacao.*')
            ->selectRaw('u.nome as comprador_nome')
            ->selectRaw('sp.numero as solicitacao_numero')
            ->selectRaw('(SELECT f2.razao_social FROM cotacao_proposta cp2 JOIN cotacao_fornecedor cf2 ON cf2.id = cp2.cotacao_fornecedor_id JOIN fornecedor f2 ON f2.id = cf2.fornecedor_id WHERE cf2.cotacao_id = cotacao.id AND cp2.vencedora = 1 AND cp2.deletado_em IS NULL LIMIT 1) as vencedor_nome')
            ->selectRaw('(SELECT f2.id FROM cotacao_proposta cp2 JOIN cotacao_fornecedor cf2 ON cf2.id = cp2.cotacao_fornecedor_id JOIN fornecedor f2 ON f2.id = cf2.fornecedor_id WHERE cf2.cotacao_id = cotacao.id AND cp2.vencedora = 1 AND cp2.deletado_em IS NULL LIMIT 1) as vencedor_id')
            ->withCount([
                // CotacaoFornecedor usa SoftDeletes: escopo global ja exclui removidos.
                'fornecedores as total_convidados',
                'fornecedores as total_respostas' => fn ($q) => $q->where('cotacao_fornecedor.status_convite', 'respondido'),
            ])
            ->leftJoin('usuario as u', 'u.id', '=', 'cotacao.comprador_responsavel_id')
            ->leftJoin('solicitacao_produto as sp', 'sp.id', '=', 'cotacao.solicitacao_produto_id');
    }

    protected function storeRules(): array
    {
        return [
            'numero' => ['sometimes', 'nullable', 'integer', Rule::unique('cotacao', 'numero')->whereNull('deletado_em')],
            'solicitacao_produto_id' => ['sometimes', 'nullable', 'integer', 'exists:solicitacao_produto,id'],
            'comprador_responsavel_id' => ['sometimes', 'nullable', 'integer', 'exists:usuario,id'],
            'data_abertura' => ['sometimes', 'nullable', 'date'],
            'data_encerramento' => ['sometimes', 'nullable', 'date'],
            'status' => ['sometimes', 'string', 'in:aberto,fechado,concluido,cancelado'],
            'observacao' => ['nullable', 'string'],
            'fornecedores' => ['sometimes', 'array'],
            'fornecedores.*' => ['integer', 'exists:fornecedor,id'],
            'itens' => ['sometimes', 'array'],
            'itens.*.solicitacao_produto_item_id' => ['sometimes', 'nullable', 'integer', 'exists:solicitacao_produto_item,id'],
            'itens.*.produto_id' => ['required_with:itens', 'integer', 'exists:produto,id'],
            'itens.*.quantidade_solicitada' => ['required_with:itens', 'numeric', 'gt:0'],
            'itens.*.condicao_pagamento_sugerida_id' => ['nullable', 'integer', 'exists:condicao_pagamento,id'],
            'itens.*.prazo_entrega_sugerido' => ['nullable', 'integer', 'min:0'],
        ];
    }

    protected function updateRules(int $id): array
    {
        return [
            'solicitacao_produto_id' => ['sometimes', 'nullable', 'integer', 'exists:solicitacao_produto,id'],
            'comprador_responsavel_id' => ['sometimes', 'nullable', 'integer', 'exists:usuario,id'],
            'data_abertura' => ['sometimes', 'nullable', 'date'],
            'data_encerramento' => ['sometimes', 'nullable', 'date'],
            'status' => ['sometimes', 'string', 'in:aberto,fechado,concluido,cancelado'],
            'observacao' => ['sometimes', 'nullable', 'string'],
            'fornecedores' => ['sometimes', 'array'],
            'fornecedores.*' => ['integer', 'exists:fornecedor,id'],
            'itens' => ['sometimes', 'array'],
            'itens.*.solicitacao_produto_item_id' => ['sometimes', 'nullable', 'integer', 'exists:solicitacao_produto_item,id'],
            'itens.*.produto_id' => ['required_with:itens', 'integer', 'exists:produto,id'],
            'itens.*.quantidade_solicitada' => ['required_with:itens', 'numeric', 'gt:0'],
            'itens.*.condicao_pagamento_sugerida_id' => ['nullable', 'integer', 'exists:condicao_pagamento,id'],
            'itens.*.prazo_entrega_sugerido' => ['nullable', 'integer', 'min:0'],
        ];
    }

    protected function prepareData(array $data, bool $isUpdate = false): array
    {
        $data = $this->mapCodigoParaNumero(parent::prepareData($data, $isUpdate), $isUpdate);

        if (! $isUpdate && empty($data['numero'])) {
            $data['numero'] = $this->nextNumero('cotacao');
        }

        if (! $isUpdate && empty($data['solicitacao_produto_id'])) {
            $data['solicitacao_produto_id'] = SolicitacaoProduto::first()?->id ?? 1;
        }

        if (! $isUpdate && empty($data['comprador_responsavel_id'])) {
            $data['comprador_responsavel_id'] = auth()->id() ?? Usuario::first()?->id ?? 1;
        }

        if (! empty($data['periodo']) && is_string($data['periodo'])) {
            $parts = explode(' a ', $data['periodo']);
            if (count($parts) === 2) {
                $data['data_abertura'] = $data['data_abertura'] ?? trim($parts[0]);
                $data['data_encerramento'] = $data['data_encerramento'] ?? trim($parts[1]);
            }
        }

        if (! empty($data['status'])) {
            $st = mb_strtolower(trim($data['status']));
            $map = ['aberta' => 'aberto', 'fechada' => 'fechado', 'concluída' => 'concluido', 'concluida' => 'concluido', 'cancelada' => 'cancelado'];
            $data['status'] = $map[$st] ?? $st;
        }

        return $data;
    }

    protected function afterStore(Model $record, Request $request): void
    {
        $this->replaceFornecedores($record, (array) $request->input('fornecedores', []));
        $this->replaceItens($record, (array) $request->input('itens', []));
        parent::afterStore($record, $request);
    }

    protected function afterUpdate(Model $record, Request $request): void
    {
        if ($request->has('fornecedores')) {
            $this->replaceFornecedores($record, (array) $request->input('fornecedores'));
        }

        if ($request->has('itens')) {
            $this->replaceItens($record, (array) $request->input('itens'));
        }
        parent::afterUpdate($record, $request);
    }

    protected function afterDestroy(Model $record): void
    {
        foreach (['cotacao_fornecedor', 'cotacao_item'] as $table) {
            DB::table($table)
                ->where('cotacao_id', $record->id)
                ->whereNull('deletado_em')
                ->update(['deletado_em' => now(), 'modificado_em' => now()]);
        }
    }

    protected function replaceFornecedores(Model $record, array $fornecedores): void
    {
        $fornecedores = array_values(array_unique(array_map('intval', $fornecedores)));
        $tokens = [];

        $ativos = DB::table('cotacao_fornecedor')
            ->where('cotacao_id', $record->id)
            ->whereNull('deletado_em')
            ->pluck('fornecedor_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $removidos = array_diff($ativos, $fornecedores);

        if ($removidos !== []) {
            DB::table('cotacao_fornecedor')
                ->where('cotacao_id', $record->id)
                ->whereIn('fornecedor_id', $removidos)
                ->whereNull('deletado_em')
                ->update(['deletado_em' => now(), 'modificado_em' => now()]);
        }

        $existentes = DB::table('cotacao_fornecedor')
            ->where('cotacao_id', $record->id)
            ->whereIn('fornecedor_id', $fornecedores)
            ->get()
            ->keyBy(fn ($row) => (int) $row->fornecedor_id);

        foreach ($fornecedores as $fornecedorId) {
            if (isset($existentes[$fornecedorId])) {
                if ($existentes[$fornecedorId]->deletado_em !== null) {
                    DB::table('cotacao_fornecedor')
                        ->where('id', $existentes[$fornecedorId]->id)
                        ->update(['deletado_em' => null, 'modificado_em' => now()]);
                }

                continue;
            }

            $token = bin2hex(random_bytes(32));

            DB::table('cotacao_fornecedor')->insert([
                'cotacao_id' => $record->id,
                'fornecedor_id' => $fornecedorId,
                'token_acesso_hash' => hash('sha256', $token, true),
                'token_expira_em' => $record->data_encerramento?->copy()->endOfDay() ?? now()->addDays(7),
                'status_convite' => 'pendente',
                'data_envio' => now(),
                'numero_envios' => 0,
                'criado_em' => now(),
                'modificado_em' => now(),
            ]);

            $tokens[$fornecedorId] = $token;
        }

        if ($tokens !== []) {
            $record->setAttribute('tokens_convite', $tokens);
        }
    }

    protected function replaceItens(Model $record, array $itens): void
    {
        $this->syncChildrenWithModel(
            CotacaoItem::class,
            'cotacao_id',
            (int) $record->id,
            collect($itens)
                ->map(fn ($item) => [
                    'solicitacao_produto_item_id' => $item['solicitacao_produto_item_id'],
                    'produto_id' => $item['produto_id'],
                    'quantidade_solicitada' => $item['quantidade_solicitada'],
                    'condicao_pagamento_sugerida_id' => $item['condicao_pagamento_sugerida_id'] ?? null,
                    'prazo_entrega_sugerido' => $item['prazo_entrega_sugerido'] ?? null,
                ])
                ->all(),
            'solicitacao_produto_item_id'
        );
    }

    protected function loadRelations(Model $record): Model
    {
        $fornecedores = DB::table('cotacao_fornecedor as cf')
            ->join('fornecedor as f', 'f.id', '=', 'cf.fornecedor_id')
            ->where('cf.cotacao_id', $record->id)
            ->whereNull('cf.deletado_em')
            ->select('cf.id', 'cf.fornecedor_id', 'f.razao_social', 'f.nome_fantasia', 'cf.status_convite', 'cf.data_envio', 'cf.data_visualizacao', 'cf.data_resposta', 'cf.validade_proposta', 'cf.numero_envios')
            ->get();

        $itens = DB::table('cotacao_item as ci')
            ->join('produto as p', 'p.id', '=', 'ci.produto_id')
            ->where('ci.cotacao_id', $record->id)
            ->whereNull('ci.deletado_em')
            ->select('ci.id', 'ci.solicitacao_produto_item_id', 'ci.produto_id', 'p.codigo as produto_codigo', 'p.nome as produto_nome', 'ci.quantidade_solicitada', 'ci.condicao_pagamento_sugerida_id', 'ci.prazo_entrega_sugerido')
            ->get();

        $propostas = DB::table('cotacao_proposta as cp')
            ->join('cotacao_fornecedor as cf', 'cf.id', '=', 'cp.cotacao_fornecedor_id')
            ->where('cf.cotacao_id', $record->id)
            ->whereNull('cp.deletado_em')
            ->select([
                'cp.id',
                'cp.cotacao_item_id',
                'cp.cotacao_fornecedor_id',
                'cf.fornecedor_id',
                'cp.modelo_ofertado',
                'cp.preco_unitario',
                'cp.aliquota_icms',
                'cp.aliquota_ipi',
                'cp.valor_impostos',
                'cp.valor_frete',
                'cp.taxas_adicionais',
                'cp.quantidade_disponivel',
                'cp.prazo_entrega',
                'cp.condicao_pagamento_ofertada_id',
                'cp.garantia',
                'cp.observacao',
                'cp.vencedora',
                'cp.disponivel',
            ])
            ->get();

        $record->setRelation('fornecedores', $fornecedores);
        $record->setRelation('itens', $itens);
        $record->setRelation('propostas', $propostas);

        return $record;
    }

    public function definirVencedor(Request $request, int $id): JsonResponse
    {
        $cotacao = Cotacao::findOrFail($id);
        $fornecedorId = (int) $request->input('fornecedor_id');

        if (! $fornecedorId) {
            return response()->json(['message' => 'Fornecedor não informado.'], 422);
        }

        DB::transaction(function () use ($cotacao, $fornecedorId) {
            $convites = DB::table('cotacao_fornecedor')
                ->where('cotacao_id', $cotacao->id)
                ->whereNull('deletado_em')
                ->get();

            $conviteVencedor = $convites->firstWhere('fornecedor_id', $fornecedorId);

            if (! $conviteVencedor) {
                abort(422, 'Fornecedor não está convidado para esta cotação.');
            }

            // Desmarca todos os concorrentes
            DB::table('cotacao_proposta')
                ->whereIn('cotacao_fornecedor_id', $convites->pluck('id'))
                ->whereNull('deletado_em')
                ->update(['vencedora' => false, 'modificado_em' => now()]);

            // Marca o vencedor
            DB::table('cotacao_proposta')
                ->where('cotacao_fornecedor_id', $conviteVencedor->id)
                ->whereNull('deletado_em')
                ->update(['vencedora' => true, 'modificado_em' => now()]);

            // Atualiza status da cotação para 'concluido'
            $cotacao->update([
                'status' => 'concluido',
                'data_encerramento' => $cotacao->data_encerramento ?? now(),
            ]);
        });

        return response()->json([
            'message' => 'Fornecedor vencedor definido com sucesso!',
            'data' => $this->loadRelations($cotacao->fresh()),
        ]);
    }

    public function gerarOrdemCompra(int $id): JsonResponse
    {
        $cotacao = Cotacao::with(['fornecedores', 'itens.produto'])->findOrFail($id);

        $ordemExistente = OrdemCompra::where('cotacao_id', $cotacao->id)->first();
        if ($ordemExistente) {
            return response()->json([
                'message' => 'Ordem de compra já gerada para esta cotação.',
                'data' => $ordemExistente->load(['fornecedor', 'itens.produto']),
            ]);
        }

        $convites = DB::table('cotacao_fornecedor')
            ->where('cotacao_id', $cotacao->id)
            ->whereNull('deletado_em')
            ->get();

        $propostasVencedoras = DB::table('cotacao_proposta')
            ->whereIn('cotacao_fornecedor_id', $convites->pluck('id'))
            ->where('vencedora', true)
            ->whereNull('deletado_em')
            ->get();

        if ($propostasVencedoras->isEmpty()) {
            return response()->json(['message' => 'Nenhuma proposta vencedora definida para esta cotação.'], 422);
        }

        $conviteVencedorId = $propostasVencedoras->first()->cotacao_fornecedor_id;
        $conviteVencedor = $convites->firstWhere('id', $conviteVencedorId);
        $fornecedorId = $conviteVencedor?->fornecedor_id;

        $ordem = DB::transaction(function () use ($cotacao, $fornecedorId, $propostasVencedoras) {
            $primeiraProp = $propostasVencedoras->first();
            $condicaoId = $primeiraProp?->condicao_pagamento_ofertada_id;
            $frete = (float) $propostasVencedoras->sum('valor_frete');

            $proximoNumero = (int) (OrdemCompra::max('numero') ?? 0) + 1;

            $ordem = OrdemCompra::create([
                'empresa_id' => $cotacao->empresa_id,
                'estabelecimento_id' => $cotacao->estabelecimento_id,
                'numero' => $proximoNumero,
                'cotacao_id' => $cotacao->id,
                'solicitacao_produto_id' => $cotacao->solicitacao_produto_id,
                'fornecedor_id' => $fornecedorId,
                'comprador_responsavel_id' => $cotacao->comprador_responsavel_id,
                'condicao_pagamento_id' => $condicaoId,
                'valor_frete' => $frete,
                'status' => 'aberto',
                'data_emissao' => now(),
            ]);

            $subtotalProdutos = 0.0;
            $totalImpostos = 0.0;

            foreach ($cotacao->itens as $item) {
                $propItem = $propostasVencedoras->firstWhere('cotacao_item_id', $item->id);
                $preco = (float) ($propItem?->preco_unitario ?? 0);
                $qtd = (float) ($item->quantidade_solicitada ?? 1);
                $subtotal = $preco * $qtd;
                $aliqIcms = (float) ($propItem?->aliquota_icms ?? 0);
                $aliqIpi = (float) ($propItem?->aliquota_ipi ?? 0);
                $imposto = (float) ($propItem?->valor_impostos ?? round($subtotal * (($aliqIcms + $aliqIpi) / 100), 2));

                $subtotalProdutos += $subtotal;
                $totalImpostos += $imposto;

                OrdemCompraItem::create([
                    'ordem_compra_id' => $ordem->id,
                    'produto_id' => $item->produto_id,
                    'quantidade' => $qtd,
                    'preco_unitario' => $preco,
                    'aliquota_icms' => $aliqIcms,
                    'aliquota_ipi' => $aliqIpi,
                    'valor_impostos' => $imposto,
                    'cfop' => '1102',
                    'prazo_entrega' => $propItem?->prazo_entrega ?? $item->prazo_entrega_sugerido,
                    'condicao_pagamento_confirmada_id' => $condicaoId,
                    'status' => 'pendente',
                ]);
            }

            $ordem->update([
                'valor_produtos' => $subtotalProdutos,
                'valor_impostos' => $totalImpostos,
                'valor_total' => round($subtotalProdutos + $totalImpostos + $frete, 2),
            ]);

            return $ordem;
        });

        return response()->json([
            'message' => 'Ordem de compra gerada com sucesso!',
            'data' => $ordem->load(['fornecedor', 'itens.produto']),
        ]);
    }

    public function reenviarConvite(Request $request, int $id, int $fornecedorId): JsonResponse
    {
        $cotacao = Cotacao::findOrFail($id);

        $convite = DB::table('cotacao_fornecedor')
            ->where('cotacao_id', $cotacao->id)
            ->where('fornecedor_id', $fornecedorId)
            ->whereNull('deletado_em')
            ->first();

        if (! $convite) {
            return response()->json(['message' => 'Fornecedor não está convidado para esta cotação.'], 404);
        }

        $token = bin2hex(random_bytes(32));
        $numeroEnvios = ((int) $convite->numero_envios) + 1;

        DB::table('cotacao_fornecedor')
            ->where('id', $convite->id)
            ->update([
                'token_acesso_hash' => hash('sha256', strtolower($token), true),
                'token_expira_em' => $cotacao->data_encerramento ? Carbon::parse($cotacao->data_encerramento)->endOfDay() : now()->addDays(7),
                'data_envio' => now(),
                'numero_envios' => $numeroEnvios,
                'modificado_em' => now(),
            ]);

        $fornecedor = DB::table('fornecedor')->where('id', $fornecedorId)->first();
        $this->recordHistory($cotacao, 'envio', null, null, null, [
            'acao' => 'Convite enviado/reenviado',
            'fornecedor' => $fornecedor?->razao_social ?? "Fornecedor #{$fornecedorId}",
            'envio' => $numeroEnvios,
        ]);

        Notificacao::create([
            'empresa_id' => $cotacao->empresa_id,
            'estabelecimento_id' => $cotacao->estabelecimento_id,
            'usuario_id' => auth()->id() ?? $cotacao->comprador_responsavel_id,
            'tipo' => 'info',
            'titulo' => 'Convite Enviado',
            'mensagem' => "Convite de cotação #{$cotacao->numero} enviado com sucesso para {$fornecedor?->razao_social}.",
            'entidade_tipo' => 'cotacao',
            'entidade_id' => $cotacao->id,
            'lida' => false,
        ]);

        return response()->json([
            'message' => 'Convite gerado com sucesso!',
            'data' => [
                'token' => $token,
                'link' => "/portal/cotacao/{$token}",
                'full_url' => url("/portal/cotacao/{$token}"),
                'fornecedor_id' => $fornecedorId,
                'fornecedor_nome' => $fornecedor?->razao_social,
                'numero_envios' => $numeroEnvios,
            ],
        ]);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CotacaoFornecedor;
use App\Models\CotacaoItem;
use App\Models\CotacaoProposta;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Portal público do fornecedor (sem Sanctum — acesso via token de convite).
 *
 * Segurança: o token é comparado por hash_equals sobre sha256 + expiração;
 * o plaintext circula somente no link enviado ao fornecedor. Throttle
 * estrito (5,1) contra brute-force do espaço de 128 bits.
 */
class PortalCotacaoController extends Controller
{
    /**
     * Resolve o convite pelo token do link público.
     */
    private function convitePorToken(string $token): ?CotacaoFornecedor
    {
        if (! preg_match('/^[0-9a-f]{64}$/i', $token)) {
            return null;
        }

        $hash = hash('sha256', strtolower($token), true);

        $convite = CotacaoFornecedor::with(['cotacao', 'fornecedor'])
            ->where('token_acesso_hash', $hash)
            ->first();

        if (! $convite) {
            return null;
        }

        if ($convite->token_expira_em && $convite->token_expira_em->isPast()) {
            return null;
        }

        if ($convite->deletado_em || in_array($convite->status_convite, ['revogado', 'cancelado', 'expirado'], true)
            || in_array($convite->cotacao->status, ['fechado', 'concluido', 'cancelado'], true)
            || ($convite->cotacao->data_encerramento && $convite->cotacao->data_encerramento->isPast())) {
            return null;
        }

        if (! hash_equals($convite->token_acesso_hash, $hash)) {
            return null;
        }

        return $convite;
    }

    /**
     * Retorna os dados reais da cotação para o fornecedor convidado.
     */
    public function show(string $token): JsonResponse
    {
        $convite = $this->convitePorToken($token);

        if (! $convite) {
            return response()->json([
                'message' => 'Convite inválido ou expirado.',
            ], 404);
        }

        if (! $convite->data_visualizacao) {
            $convite->update([
                'data_visualizacao' => now(),
                'status_convite' => 'visualizado',
            ]);
        }

        $itens = CotacaoItem::with('produto')
            ->where('cotacao_id', $convite->cotacao_id)
            ->get()
            ->map(fn ($item) => [
                'id' => $item->id,
                'produto_nome' => $item->produto->nome ?? '—',
                'quantidade_solicitada' => (float) $item->quantidade_solicitada,
                'prazo_entrega_sugerido' => $item->prazo_entrega_sugerido,
            ])
            ->values();

        $propostas = CotacaoProposta::where('cotacao_fornecedor_id', $convite->id)
            ->get()
            ->mapWithKeys(fn (CotacaoProposta $proposta): array => [
                $proposta->cotacao_item_id => [
                    'cotacao_item_id' => $proposta->cotacao_item_id,
                    'modelo_ofertado' => $proposta->modelo_ofertado,
                    'quantidade_disponivel' => $proposta->quantidade_disponivel,
                    'disponivel' => $proposta->disponivel,
                    'preco_unitario' => $proposta->preco_unitario,
                    'prazo_entrega' => $proposta->prazo_entrega,
                    'garantia' => $proposta->garantia,
                    'observacao' => $proposta->observacao,
                ],
            ]);

        $condicoes = DB::table('condicao_pagamento')
            ->where('empresa_id', $convite->cotacao->empresa_id)
            ->where('status', true)
            ->whereNull('deletado_em')
            ->select(['id', 'codigo', 'descricao'])
            ->get();

        return response()->json([
            'data' => [
                'cotacao_numero' => $convite->cotacao->numero,
                'fornecedor' => $convite->fornecedor->razao_social,
                'status_convite' => $convite->status_convite,
                'data_encerramento' => $convite->cotacao->data_encerramento,
                'observacao' => $convite->cotacao->observacao,
                'itens' => $itens,
                'propostas' => $propostas,
                'condicoes_pagamento' => $condicoes,
            ],
        ])->header('Cache-Control', 'no-store, no-cache, must-revalidate, private')
            ->header('Pragma', 'no-cache');
    }

    /**
     * Persiste a proposta comercial do fornecedor (versionada em histórico).
     */
    public function enviarProposta(Request $request, string $token): JsonResponse
    {
        $convite = $this->convitePorToken($token);

        if (! $convite) {
            return response()->json([
                'message' => 'Convite inválido ou expirado.',
            ], 404);
        }

        if ($convite->cotacao->status !== 'aberto' || ($convite->cotacao->data_encerramento && $convite->cotacao->data_encerramento->isPast())) {
            return response()->json([
                'message' => 'Esta cotação não está mais aberta para propostas.',
            ], 409);
        }

        $validated = $request->validate([
            'condicao_pagamento_ofertada_id' => ['nullable', 'integer', 'exists:condicao_pagamento,id'],
            'modalidade_frete' => ['nullable', 'string', 'in:cif,fob,terceiros,sem_frete'],
            'transportadora_id' => ['nullable', 'integer', 'exists:transportadora,id'],
            'validade_proposta' => ['nullable', 'date', 'after:today'],
            'observacao' => ['nullable', 'string', 'max:2000'],
            'itens' => ['required', 'array', 'min:1'],
            'itens.*.cotacao_item_id' => ['required', 'integer', 'exists:cotacao_item,id'],
            'itens.*.disponivel' => ['required', 'boolean'],
            'itens.*.modelo_ofertado' => ['nullable', 'string', 'max:255'],
            'itens.*.quantidade_disponivel' => ['nullable', 'numeric', 'min:0'],
            'itens.*.preco_unitario' => ['nullable', 'numeric', 'min:0'],
            'itens.*.prazo_entrega' => ['nullable', 'integer', 'min:0'],
            'itens.*.garantia' => ['nullable', 'string', 'max:255'],
            'itens.*.observacao' => ['nullable', 'string', 'max:1000'],
        ]);

        $empresaId = $convite->cotacao->empresa_id;
        foreach ([
            'condicao_pagamento_ofertada_id' => 'condicao_pagamento',
            'transportadora_id' => 'transportadora',
        ] as $field => $table) {
            if (isset($validated[$field]) && ! DB::table($table)->where('id', $validated[$field])->where('empresa_id', $empresaId)->exists()) {
                return response()->json(['message' => 'O registro informado não pertence à empresa da cotação.'], 422);
            }
        }

        $idsValidos = CotacaoItem::where('cotacao_id', $convite->cotacao_id)->pluck('id')->all();

        foreach ($validated['itens'] as $item) {
            if (! in_array($item['cotacao_item_id'], $idsValidos, true)) {
                return response()->json([
                    'message' => 'Item '.$item['cotacao_item_id'].' não pertence a esta cotação.',
                ], 422);
            }
        }

        $numeroEnvio = DB::transaction(function () use ($convite, $validated): int {
            $convite = CotacaoFornecedor::query()->with('cotacao')->lockForUpdate()->find($convite->id);
            if (! $convite || $convite->deletado_em || $convite->status_convite === 'revogado'
                || $convite->cotacao->status !== 'aberto'
                || ($convite->token_expira_em && $convite->token_expira_em->isPast())
                || ($convite->cotacao->data_encerramento && $convite->cotacao->data_encerramento->isPast())) {
                abort(409, 'Esta cotação não está mais aberta para propostas.');
            }
            $numeroEnvio = ((int) $convite->numero_envios) + 1;

            foreach ($validated['itens'] as $item) {
                CotacaoProposta::updateOrCreate(
                    [
                        'cotacao_fornecedor_id' => $convite->id,
                        'cotacao_item_id' => $item['cotacao_item_id'],
                    ],
                    [
                        'modelo_ofertado' => $item['modelo_ofertado'] ?? null,
                        'quantidade_disponivel' => $item['quantidade_disponivel'] ?? 0,
                        'disponivel' => $item['disponivel'],
                        'preco_unitario' => $item['preco_unitario'] ?? null,
                        'prazo_entrega' => $item['prazo_entrega'] ?? null,
                        'garantia' => $item['garantia'] ?? null,
                        'observacao' => $item['observacao'] ?? null,
                        'condicao_pagamento_ofertada_id' => $validated['condicao_pagamento_ofertada_id'] ?? null,
                    ]
                );

                DB::table('cotacao_proposta_historico')->insert([
                    'cotacao_fornecedor_id' => $convite->id,
                    'cotacao_item_id' => $item['cotacao_item_id'],
                    'numero_envio' => $numeroEnvio,
                    'modelo_ofertado' => $item['modelo_ofertado'] ?? null,
                    'quantidade_disponivel' => $item['quantidade_disponivel'] ?? 0,
                    'disponivel' => $item['disponivel'],
                    'preco_unitario' => $item['preco_unitario'] ?? null,
                    'prazo_entrega' => $item['prazo_entrega'] ?? null,
                    'garantia' => $item['garantia'] ?? null,
                    'observacao' => $item['observacao'] ?? null,
                    'condicao_pagamento_ofertada_id' => $validated['condicao_pagamento_ofertada_id'] ?? null,
                    'data_arquivamento' => now(),
                ]);
            }

            $convite->update([
                'status_convite' => 'respondido',
                'data_resposta' => now(),
                'numero_envios' => $numeroEnvio,
                'validade_proposta' => $validated['validade_proposta'] ?? $convite->validade_proposta,
                'transportadora_id' => $validated['transportadora_id'] ?? $convite->transportadora_id,
            ]);

            return $numeroEnvio;
        });

        return response()->json([
            'message' => 'Proposta enviada com sucesso.',
            'versao' => $numeroEnvio,
        ], 201)->header('Cache-Control', 'no-store, no-cache, must-revalidate, private')
            ->header('Pragma', 'no-cache');
    }
}

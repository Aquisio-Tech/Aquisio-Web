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
    private function normalizarDocumento(string $documento): string
    {
        return preg_replace('/\D+/', '', $documento) ?? '';
    }

    private function normalizarTexto(string $texto): string
    {
        return mb_strtolower(trim((string) preg_replace('/\s+/', ' ', $texto)));
    }

    /**
     * Resolve o convite pelo token do link público com detalhamento de status.
     */
    private function verificarConvite(string $token): array
    {
        if (! preg_match('/^[0-9a-f]{64}$/i', $token)) {
            return ['status' => 'invalido', 'convite' => null];
        }

        $hash = hash('sha256', strtolower($token), true);

        $convite = CotacaoFornecedor::with(['cotacao.empresa', 'fornecedor'])
            ->where('token_acesso_hash', $hash)
            ->first();

        if (! $convite) {
            return ['status' => 'nao_encontrado', 'convite' => null];
        }

        if ($convite->deletado_em || in_array($convite->status_convite, ['revogado', 'cancelado', 'expirado'], true)) {
            return ['status' => 'invalido', 'convite' => null];
        }

        if (! $convite->cotacao
            || in_array($convite->cotacao->status, ['fechado', 'concluido', 'cancelado'], true)
            || ($convite->cotacao->data_encerramento && $convite->cotacao->data_encerramento->isPast())) {
            return ['status' => 'expirado', 'convite' => $convite];
        }

        if (! hash_equals($convite->token_acesso_hash, $hash)) {
            return ['status' => 'invalido', 'convite' => null];
        }

        if ($convite->token_expira_em && $convite->token_expira_em->isPast()) {
            return ['status' => 'expirado', 'convite' => $convite];
        }

        return ['status' => 'valido', 'convite' => $convite];
    }

    private function convitePorToken(string $token): ?CotacaoFornecedor
    {
        $res = $this->verificarConvite($token);

        return $res['status'] === 'valido' ? $res['convite'] : null;
    }

    /**
     * Valida a identificação informada pelo fornecedor antes de liberar o formulário.
     */
    public function acesso(Request $request, string $token): JsonResponse
    {
        $validated = $request->validate([
            'documento' => ['required', 'string', 'max:18'],
            'razao_social' => ['required', 'string', 'max:255'],
            'token' => ['required', 'string', 'size:64'],
        ], [
            'documento.required' => 'Informe o CNPJ ou CPF do fornecedor.',
            'razao_social.required' => 'Informe a razão social do fornecedor.',
            'token.required' => 'Informe o token recebido no convite.',
            'token.size' => 'O token informado é inválido.',
        ]);

        $convite = $this->convitePorToken($token);
        $documento = $this->normalizarDocumento($validated['documento']);
        $fornecedor = $convite?->fornecedor;
        $documentoFornecedor = $fornecedor?->tipo_documento === 'cpf'
            ? $fornecedor->cpf
            : $fornecedor?->cnpj;

        if (
            ! $convite
            || ! $fornecedor
            || $documento === ''
            || $documento !== $this->normalizarDocumento((string) $documentoFornecedor)
            || $this->normalizarTexto($validated['razao_social']) !== $this->normalizarTexto($fornecedor->razao_social)
        ) {
            return response()->json([
                'message' => 'Não foi possível validar os dados do fornecedor e do convite.',
            ], 422);
        }

        return response()->json([
            'message' => 'Fornecedor identificado com sucesso.',
            'fornecedor' => [
                'razao_social' => $fornecedor->razao_social,
            ],
        ]);
    }

    /**
     * Retorna os dados reais da cotação para o fornecedor convidado.
     */
    public function show(string $token): JsonResponse
    {
        $verificacao = $this->verificarConvite($token);

        if ($verificacao['status'] === 'expirado') {
            return response()->json([
                'message' => 'O portal do fornecedor está temporariamente indisponível.',
            ], 410);
        }

        $convite = $verificacao['convite'];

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
                'produto_codigo' => $item->produto->codigo ?? '',
                'unidade' => $item->unidade ?? 'UN',
                'quantidade_solicitada' => (float) $item->quantidade_solicitada,
                'prazo_entrega_sugerido' => $item->prazo_entrega_sugerido,
                'condicao_pagamento_sugerida_id' => $item->condicao_pagamento_sugerida_id,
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
                    'aliquota_icms' => $proposta->aliquota_icms,
                    'aliquota_ipi' => $proposta->aliquota_ipi,
                    'valor_impostos' => $proposta->valor_impostos,
                    'valor_frete' => $proposta->valor_frete,
                    'taxas_adicionais' => $proposta->taxas_adicionais,
                    'prazo_entrega' => $proposta->prazo_entrega,
                    'garantia' => $proposta->garantia,
                    'observacao' => $proposta->observacao,
                    'condicao_pagamento_ofertada_id' => $proposta->condicao_pagamento_ofertada_id,
                ],
            ]);

        $historicoRows = DB::table('cotacao_proposta_historico')
            ->where('cotacao_fornecedor_id', $convite->id)
            ->orderBy('numero_envio')
            ->get();

        $historicoEnvios = $historicoRows
            ->groupBy('numero_envio')
            ->map(function ($grupo, $numEnvio) {
                $disponiveis = $grupo->filter(fn ($row) => (bool) $row->disponivel && (float) ($row->preco_unitario ?? 0) > 0);
                $valorTotal = $disponiveis->sum(function ($row) {
                    $qtd = (float) ($row->quantidade_disponivel ?? 0);
                    $preco = (float) ($row->preco_unitario ?? 0);
                    $imp = (float) ($row->valor_impostos ?? 0);
                    $taxas = (float) ($row->taxas_adicionais ?? 0);

                    return ($qtd * $preco) + $imp + $taxas;
                });

                return [
                    'numero_envio' => (int) $numEnvio,
                    'data_arquivamento' => $grupo->max('data_arquivamento'),
                    'itens_cotados' => $disponiveis->count(),
                    'valor_total' => round((float) $valorTotal, 2),
                ];
            })
            ->values();

        $condicoes = DB::table('condicao_pagamento')
            ->where(function ($query) use ($convite) {
                $query->where('empresa_id', $convite->cotacao->empresa_id)
                    ->orWhereNull('empresa_id');
            })
            ->where('status', true)
            ->whereNull('deletado_em')
            ->select(['id', 'codigo', 'descricao'])
            ->orderBy('id')
            ->get();

        $transportadoras = DB::table('transportadora')
            ->where('empresa_id', $convite->cotacao->empresa_id)
            ->where('status', true)
            ->whereNull('deletado_em')
            ->select(['id', 'codigo', 'razao_social', 'nome_fantasia', 'cnpj'])
            ->orderBy('razao_social')
            ->get();

        return response()->json([
            'data' => [
                'cotacao_numero' => $convite->cotacao->codigo,
                'cotacao_codigo' => $convite->cotacao->codigo,
                'empresa' => $convite->cotacao->empresa?->nome_fantasia
                    ?? $convite->cotacao->empresa?->razao_social
                    ?? 'Empresa Compradora',
                'fornecedor' => $convite->fornecedor->razao_social,
                'fornecedor_codigo' => $convite->fornecedor->codigo,
                'fornecedor_tipo_documento' => $convite->fornecedor->tipo_documento,
                'fornecedor_documento' => $convite->fornecedor->tipo_documento === 'cpf'
                    ? $convite->fornecedor->cpf
                    : $convite->fornecedor->cnpj,
                'status_convite' => $convite->status_convite,
                'numero_envios' => (int) ($convite->numero_envios ?? 0),
                'data_abertura' => $convite->cotacao->data_abertura,
                'data_encerramento' => $convite->cotacao->data_encerramento,
                'token_expira_em' => $convite->token_expira_em,
                'data_envio' => $convite->data_envio,
                'data_resposta' => $convite->data_resposta,
                'observacao' => $convite->cotacao->observacao,
                'itens' => $itens,
                'propostas' => $propostas,
                'historico_envios' => $historicoEnvios,
                'condicoes_pagamento' => $condicoes,
                'transportadoras' => $transportadoras,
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
            'itens.*.aliquota_icms' => ['nullable', 'numeric', 'min:0'],
            'itens.*.aliquota_ipi' => ['nullable', 'numeric', 'min:0'],
            'itens.*.valor_impostos' => ['nullable', 'numeric', 'min:0'],
            'itens.*.valor_frete' => ['nullable', 'numeric', 'min:0'],
            'itens.*.prazo_entrega' => ['nullable', 'integer', 'min:0'],
            'itens.*.garantia' => ['nullable', 'string', 'max:255'],
            'itens.*.observacao' => ['nullable', 'string', 'max:1000'],
            'itens.*.condicao_pagamento_ofertada_id' => ['nullable', 'integer', 'exists:condicao_pagamento,id'],
        ]);

        $empresaId = $convite->cotacao->empresa_id;
        if (isset($validated['condicao_pagamento_ofertada_id'])) {
            $valido = DB::table('condicao_pagamento')
                ->where('id', $validated['condicao_pagamento_ofertada_id'])
                ->where(fn ($q) => $q->where('empresa_id', $empresaId)->orWhereNull('empresa_id'))
                ->exists();
            if (! $valido) {
                return response()->json(['message' => 'O registro informado não pertence à empresa da cotação.'], 422);
            }
        }

        if (isset($validated['transportadora_id'])) {
            $valido = DB::table('transportadora')
                ->where('id', $validated['transportadora_id'])
                ->where('empresa_id', $empresaId)
                ->exists();
            if (! $valido) {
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
                $qtd = (float) ($item['quantidade_disponivel'] ?? 0);
                $preco = (float) ($item['preco_unitario'] ?? 0);
                $aliqIcms = (float) ($item['aliquota_icms'] ?? 0);
                $aliqIpi = (float) ($item['aliquota_ipi'] ?? 0);
                $vImp = isset($item['valor_impostos'])
                    ? (float) $item['valor_impostos']
                    : round($qtd * $preco * (($aliqIcms + $aliqIpi) / 100), 2);
                $vFrete = (float) ($item['valor_frete'] ?? 0);
                $condicaoItemId = $item['condicao_pagamento_ofertada_id'] ?? $validated['condicao_pagamento_ofertada_id'] ?? null;

                CotacaoProposta::updateOrCreate(
                    [
                        'cotacao_fornecedor_id' => $convite->id,
                        'cotacao_item_id' => $item['cotacao_item_id'],
                    ],
                    [
                        'modelo_ofertado' => $item['modelo_ofertado'] ?? null,
                        'quantidade_disponivel' => $qtd,
                        'disponivel' => $item['disponivel'],
                        'preco_unitario' => $preco > 0 ? $preco : null,
                        'aliquota_icms' => $aliqIcms,
                        'aliquota_ipi' => $aliqIpi,
                        'valor_impostos' => $vImp,
                        'valor_frete' => $vFrete,
                        'prazo_entrega' => $item['prazo_entrega'] ?? null,
                        'garantia' => $item['garantia'] ?? null,
                        'observacao' => $item['observacao'] ?? null,
                        'condicao_pagamento_ofertada_id' => $condicaoItemId,
                    ]
                );

                DB::table('cotacao_proposta_historico')->insert([
                    'cotacao_fornecedor_id' => $convite->id,
                    'cotacao_item_id' => $item['cotacao_item_id'],
                    'numero_envio' => $numeroEnvio,
                    'modelo_ofertado' => $item['modelo_ofertado'] ?? null,
                    'quantidade_disponivel' => $qtd,
                    'disponivel' => $item['disponivel'],
                    'preco_unitario' => $preco > 0 ? $preco : null,
                    'aliquota_icms' => $aliqIcms,
                    'aliquota_ipi' => $aliqIpi,
                    'valor_impostos' => $vImp,
                    'taxas_adicionais' => $vFrete,
                    'prazo_entrega' => $item['prazo_entrega'] ?? null,
                    'garantia' => $item['garantia'] ?? null,
                    'observacao' => $item['observacao'] ?? null,
                    'condicao_pagamento_ofertada_id' => $condicaoItemId,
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

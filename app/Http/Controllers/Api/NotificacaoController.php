<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notificacao;
use App\Models\OrdemCompra;
use App\Models\SolicitacaoProduto;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificacaoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['data' => []]);
        }

        $items = Notificacao::query()
            ->where('usuario_destinatario_id', $user->id)
            ->orderByDesc('data')
            ->take(25)
            ->get()
            ->map(function (Notificacao $n) {
                return [
                    'id' => (string) $n->id,
                    'type' => match ($n->categoria) {
                        'alerta' => 'error',
                        'ordem' => 'success',
                        'cotacao', 'solicitacao' => 'warning',
                        default => 'info',
                    },
                    'categoria' => $n->categoria,
                    'title' => $n->assunto,
                    'body' => $n->mensagem,
                    'time' => $n->data ? $n->data->diffForHumans() : '',
                    'read' => (bool) $n->lida,
                ];
            });

        return response()->json(['data' => $items]);
    }

    public function count(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['count' => 0]);
        }

        $count = Notificacao::query()
            ->where('usuario_destinatario_id', $user->id)
            ->where('lida', false)
            ->count();

        return response()->json(['count' => $count]);
    }

    public function marcarLida(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['success' => false], 401);
        }

        Notificacao::query()
            ->where('id', $id)
            ->where('usuario_destinatario_id', $user->id)
            ->update([
                'lida' => true,
                'data_leitura' => now(),
            ]);

        return response()->json(['success' => true]);
    }

    public function marcarTodasLidas(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['success' => false], 401);
        }

        Notificacao::query()
            ->where('usuario_destinatario_id', $user->id)
            ->where('lida', false)
            ->update([
                'lida' => true,
                'data_leitura' => now(),
            ]);

        return response()->json(['success' => true]);
    }

    public function autorizacoesContagens(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['solicitacoes' => 0, 'ordens_compra' => 0]);
        }

        $context = app(EmpresaContext::class);
        $empresaId = $context->empresaId();
        $estabelecimentoId = $context->estabelecimentoId();

        $permissoes = is_array($user->permissoes) ? $user->permissoes : [];
        $has = static fn (string $perm): bool => in_array('*', $permissoes, true) || in_array($perm, $permissoes, true);

        $solicitacoes = 0;
        if ($has('solicitacoes.authorize')) {
            $solQuery = SolicitacaoProduto::query()
                ->where('status', 'aberto')
                ->when($empresaId !== null, fn ($q) => $q->where('empresa_id', $empresaId))
                ->when($estabelecimentoId !== null, fn ($q) => $q->where('estabelecimento_id', $estabelecimentoId));

            if (! $user->canViewAllSolicitacoes()) {
                $solQuery->where('departamento_solicitante_id', $user->departamento_id);
            }

            $solicitacoes = $solQuery->count();
        }

        $ordensCompra = 0;
        if ($has('ordens.authorize')) {
            $ordensCompra = OrdemCompra::query()
                ->where('status', 'aberto')
                ->whereHas('itens', fn ($q) => $q->where('status', '!=', 'cancelado'))
                ->when($empresaId !== null, fn ($q) => $q->where('empresa_id', $empresaId))
                ->when($estabelecimentoId !== null, fn ($q) => $q->where('estabelecimento_id', $estabelecimentoId))
                ->count();
        }

        return response()->json([
            'solicitacoes' => $solicitacoes,
            'ordens_compra' => $ordensCompra,
        ]);
    }
}

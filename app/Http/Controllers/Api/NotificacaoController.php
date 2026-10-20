<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notificacao;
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
}

<?php

namespace App\Services;

use App\Models\Notificacao;
use Google\Auth\Credentials\ServiceAccountCredentials;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Envia notificações push pelo Firebase Cloud Messaging (API HTTP v1)
 * para o tópico individual do usuário no app mobile (aquisio_fcm_usuario_<id>).
 */
class FcmService
{
    private const ESCOPO = 'https://www.googleapis.com/auth/firebase.messaging';

    public function enviarNotificacao(Notificacao $notificacao): void
    {
        $projetoId = config('services.fcm.project_id');
        $credenciais = config('services.fcm.credentials');

        if (! $projetoId || ! $credenciais || ! is_file($credenciais) || ! $notificacao->usuario_destinatario_id) {
            return;
        }

        try {
            $resposta = Http::withToken($this->tokenDeAcesso($credenciais))
                ->timeout(5)
                ->post("https://fcm.googleapis.com/v1/projects/{$projetoId}/messages:send", [
                    'message' => [
                        'topic' => 'aquisio_fcm_usuario_'.$notificacao->usuario_destinatario_id,
                        'data' => [
                            'id' => (string) $notificacao->id,
                            'titulo' => (string) $notificacao->assunto,
                            'mensagem' => (string) $notificacao->mensagem,
                            'categoria' => (string) ($notificacao->categoria ?? 'sistema'),
                            'destinatario_id' => (string) $notificacao->usuario_destinatario_id,
                        ],
                        'android' => ['priority' => 'high'],
                    ],
                ]);

            if ($resposta->failed()) {
                Log::warning('FCM: falha ao enviar notificação.', [
                    'notificacao_id' => $notificacao->id,
                    'status' => $resposta->status(),
                    'corpo' => $resposta->body(),
                ]);
            }
        } catch (Throwable $e) {
            Log::warning('FCM: erro ao enviar notificação.', [
                'notificacao_id' => $notificacao->id,
                'erro' => $e->getMessage(),
            ]);
        }
    }

    private function tokenDeAcesso(string $credenciais): string
    {
        return Cache::remember('fcm_access_token', now()->addMinutes(50), function () use ($credenciais) {
            $conta = new ServiceAccountCredentials(self::ESCOPO, $credenciais);

            return $conta->fetchAuthToken()['access_token'];
        });
    }
}

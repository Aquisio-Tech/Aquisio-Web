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
 * com tópicos separados por empresa (`aquisio_empresa_<empresaId>_usuario_<usuarioId>`
 * e `aquisio_empresa_<empresaId>`), mantendo `aquisio-default` para avisos globais.
 */
class FcmService
{
    private const ESCOPO = 'https://www.googleapis.com/auth/firebase.messaging';

    public const TOPICO_PADRAO = 'aquisio-default';

    public function topicoPadrao(): string
    {
        return self::TOPICO_PADRAO;
    }

    public function topicoEmpresa(int $empresaId): string
    {
        return "aquisio_empresa_{$empresaId}";
    }

    public function topicoUsuario(int $usuarioId, ?int $empresaId = null): string
    {
        if ($empresaId !== null && $empresaId > 0) {
            return "aquisio_empresa_{$empresaId}_usuario_{$usuarioId}";
        }

        return "aquisio_fcm_usuario_{$usuarioId}";
    }

    public function resolverEmpresaId(Notificacao $notificacao): ?int
    {
        $notificacao->loadMissing(['estabelecimento:id,empresa_id', 'usuario:id,empresa_id']);

        $empresaId = $notificacao->estabelecimento?->empresa_id ?? $notificacao->usuario?->empresa_id;

        return $empresaId !== null ? (int) $empresaId : null;
    }

    public function enviarNotificacao(Notificacao $notificacao): void
    {
        if (! $notificacao->usuario_destinatario_id) {
            return;
        }

        $empresaId = $this->resolverEmpresaId($notificacao);
        $topico = $this->topicoUsuario((int) $notificacao->usuario_destinatario_id, $empresaId);

        $this->enviarParaTopico(
            $topico,
            (string) $notificacao->assunto,
            (string) $notificacao->mensagem,
            [
                'id' => (string) $notificacao->id,
                'categoria' => (string) ($notificacao->categoria ?? 'sistema'),
                'destinatario_id' => (string) $notificacao->usuario_destinatario_id,
                'empresa_id' => $empresaId !== null ? (string) $empresaId : '',
                'estabelecimento_id' => $notificacao->estabelecimento_id ? (string) $notificacao->estabelecimento_id : '',
            ],
            (int) $notificacao->id,
        );
    }

    /**
     * Dispara uma notificação push para todos os usuários inscritos de uma empresa.
     *
     * @param  array<string, scalar|null>  $dados
     */
    public function enviarParaEmpresa(int $empresaId, string $titulo, string $mensagem, array $dados = []): bool
    {
        return $this->enviarParaTopico(
            $this->topicoEmpresa($empresaId),
            $titulo,
            $mensagem,
            array_merge(['empresa_id' => (string) $empresaId], $dados),
        );
    }

    /**
     * Dispara uma notificação push para um tópico FCM específico.
     *
     * @param  array<string, scalar|null>  $dados
     */
    public function enviarParaTopico(
        string $topico,
        string $titulo,
        string $mensagem,
        array $dados = [],
        ?int $notificacaoId = null,
    ): bool {
        $projetoId = config('services.fcm.project_id');
        $credenciais = $this->resolverCredenciais();

        if (! $projetoId || ! $credenciais || trim($topico) === '') {
            return false;
        }

        $payloadDados = array_merge([
            'titulo' => $titulo,
            'mensagem' => $mensagem,
            'topico' => $topico,
        ], array_map(static fn ($valor): string => (string) ($valor ?? ''), $dados));

        try {
            $resposta = Http::withToken($this->tokenDeAcesso($credenciais))
                ->timeout(5)
                ->post("https://fcm.googleapis.com/v1/projects/{$projetoId}/messages:send", [
                    'message' => [
                        'topic' => $topico,
                        'data' => $payloadDados,
                        'android' => ['priority' => 'high'],
                    ],
                ]);

            if ($resposta->failed()) {
                Log::warning('FCM: falha ao enviar notificação.', [
                    'notificacao_id' => $notificacaoId,
                    'topico' => $topico,
                    'status' => $resposta->status(),
                    'corpo' => $resposta->body(),
                ]);

                return false;
            }

            return true;
        } catch (Throwable $e) {
            Log::warning('FCM: erro ao enviar notificação.', [
                'notificacao_id' => $notificacaoId,
                'topico' => $topico,
                'erro' => $e->getMessage(),
            ]);

            return false;
        }
    }

    private function resolverCredenciais(): ?string
    {
        $credenciais = config('services.fcm.credentials');
        if (is_string($credenciais) && $credenciais !== '' && is_file($credenciais)) {
            return $credenciais;
        }

        if (is_string($credenciais) && $credenciais !== '' && ! app()->environment('testing')) {
            $padrao = storage_path('app/firebase/service-account.json');
            if (is_file($padrao)) {
                return $padrao;
            }
        }

        return null;
    }

    private function tokenDeAcesso(string $credenciais): string
    {
        return Cache::remember('fcm_access_token', now()->addMinutes(50), function () use ($credenciais) {
            $conta = new ServiceAccountCredentials(self::ESCOPO, $credenciais);

            return $conta->fetchAuthToken()['access_token'];
        });
    }
}

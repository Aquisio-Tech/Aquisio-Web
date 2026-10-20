<?php

namespace App\Observers;

use App\Enums\PerfilUsuario;
use App\Models\NotaFiscal;
use App\Services\NotificacaoService;
use Illuminate\Contracts\Events\ShouldHandleEventsAfterCommit;

/**
 * Avisa a contabilidade sobre notas recebidas e o responsável quando a nota
 * é lançada ou cancelada.
 */
class NotaFiscalObserver implements ShouldHandleEventsAfterCommit
{
    public function __construct(private NotificacaoService $notificacoes) {}

    public function created(NotaFiscal $nota): void
    {
        if ($nota->status !== 'nao_lancada') {
            return;
        }

        $this->notificacoes->notificar(
            $this->notificacoes->responsaveisDoEstabelecimento($nota->estabelecimento_id, [PerfilUsuario::Contabilidade]),
            'nota',
            "NF-e {$this->numero($nota)} aguardando lançamento",
            "A NF-e {$this->numero($nota)} de {$this->fornecedor($nota)}, no valor de {$this->valor($nota)}, foi recebida e aguarda conferência e lançamento.",
            $nota->estabelecimento_id,
        );
    }

    public function updated(NotaFiscal $nota): void
    {
        if (! $nota->wasChanged('status')) {
            return;
        }

        $numero = $this->numero($nota);

        match ($nota->status) {
            'lancada' => $this->notificacoes->notificar(
                [$nota->usuario_responsavel_id],
                'nota',
                "NF-e {$numero} lançada",
                "A NF-e {$numero} de {$this->fornecedor($nota)} ({$this->valor($nota)}) foi lançada com sucesso.",
                $nota->estabelecimento_id,
                excluirAutor: true,
            ),
            'cancelada' => $this->notificacoes->notificar(
                [$nota->usuario_responsavel_id],
                'alerta',
                "NF-e {$numero} cancelada",
                "A NF-e {$numero} de {$this->fornecedor($nota)} foi cancelada.",
                $nota->estabelecimento_id,
                excluirAutor: true,
            ),
            default => null,
        };
    }

    private function numero(NotaFiscal $nota): string
    {
        return $nota->serie ? "{$nota->numero}/{$nota->serie}" : (string) $nota->numero;
    }

    private function fornecedor(NotaFiscal $nota): string
    {
        return $nota->fornecedor?->nome_fantasia
            ?: $nota->fornecedor?->razao_social
            ?: 'fornecedor não identificado';
    }

    private function valor(NotaFiscal $nota): string
    {
        return 'R$ '.number_format((float) $nota->valor_total, 2, ',', '.');
    }
}

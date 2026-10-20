<?php

namespace App\Observers;

use App\Enums\PerfilUsuario;
use App\Models\OrdemCompra;
use App\Services\NotificacaoService;
use Illuminate\Contracts\Events\ShouldHandleEventsAfterCommit;

/**
 * Notifica aprovadores e compradores sobre a evolução das ordens de compra.
 */
class OrdemCompraObserver implements ShouldHandleEventsAfterCommit
{
    public function __construct(private NotificacaoService $notificacoes) {}

    public function created(OrdemCompra $ordem): void
    {
        if ($ordem->status !== 'aberto') {
            return;
        }

        $numero = $this->numero($ordem);

        $this->notificacoes->notificar(
            $this->notificacoes->responsaveisDoEstabelecimento($ordem->estabelecimento_id, [PerfilUsuario::Gerente]),
            'ordem',
            "Ordem de compra {$numero} aguardando autorização",
            "A ordem de compra {$numero} para {$this->fornecedor($ordem)}, no valor de {$this->valor($ordem)}, aguarda autorização.",
            $ordem->estabelecimento_id,
        );
    }

    public function updated(OrdemCompra $ordem): void
    {
        if (! $ordem->wasChanged('status')) {
            return;
        }

        $numero = $this->numero($ordem);
        $comprador = [$ordem->comprador_responsavel_id];
        $estabelecimentoId = $ordem->estabelecimento_id;

        match ($ordem->status) {
            'autorizado' => $this->notificacoes->notificar(
                $comprador,
                'ordem',
                "Ordem de compra {$numero} autorizada",
                "A ordem de compra {$numero} ({$this->valor($ordem)}) foi autorizada e pode ser enviada para {$this->fornecedor($ordem)}.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            'enviado' => $this->notificacoes->notificar(
                $this->notificacoes->responsaveisDoEstabelecimento($estabelecimentoId, [PerfilUsuario::Contabilidade], comFallback: false),
                'ordem',
                "Ordem de compra {$numero} enviada ao fornecedor",
                "A ordem de compra {$numero} foi enviada para {$this->fornecedor($ordem)}. Aguarde a nota fiscal de entrada.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            'concluido' => $this->notificacoes->notificar(
                $comprador,
                'ordem',
                "Ordem de compra {$numero} concluída",
                "Todos os itens da ordem de compra {$numero} foram recebidos.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            'cancelado' => $this->notificacoes->notificar(
                $comprador,
                'alerta',
                "Ordem de compra {$numero} cancelada",
                "A ordem de compra {$numero} para {$this->fornecedor($ordem)} foi cancelada.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            default => null,
        };
    }

    private function numero(OrdemCompra $ordem): string
    {
        return '#'.($ordem->numero ?: $ordem->id);
    }

    private function fornecedor(OrdemCompra $ordem): string
    {
        return $ordem->fornecedor?->nome_fantasia
            ?: $ordem->fornecedor?->razao_social
            ?: 'o fornecedor';
    }

    private function valor(OrdemCompra $ordem): string
    {
        return 'R$ '.number_format((float) $ordem->valor_total, 2, ',', '.');
    }
}

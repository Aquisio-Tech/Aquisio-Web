<?php

namespace App\Observers;

use App\Enums\PerfilUsuario;
use App\Mail\OrdemCompraEmitidaMail;
use App\Models\OrdemCompra;
use App\Services\NotificacaoService;
use Illuminate\Contracts\Events\ShouldHandleEventsAfterCommit;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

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
        $numero = $this->numero($ordem);
        $comprador = [$ordem->comprador_responsavel_id];
        $estabelecimentoId = $ordem->estabelecimento_id;

        if ($ordem->wasChanged('aceite_fornecedor') && $ordem->aceite_fornecedor !== null) {
            $aceite = (bool) $ordem->aceite_fornecedor;
            $this->notificacoes->notificar(
                $comprador,
                $aceite ? 'ordem' : 'alerta',
                $aceite
                    ? "Aceite confirmado na ordem de compra {$numero}"
                    : "Ordem de compra {$numero} recusada pelo fornecedor",
                $aceite
                    ? "{$this->fornecedor($ordem)} confirmou o aceite da ordem de compra {$numero} ({$this->valor($ordem)})."
                    : "{$this->fornecedor($ordem)} recusou o atendimento da ordem de compra {$numero}.",
                $estabelecimentoId,
            );
        }

        if (! $ordem->wasChanged('status')) {
            return;
        }

        if (in_array($ordem->status, ['autorizado', 'enviado'], true)) {
            $ordem->loadMissing('fornecedor');
            if ($ordem->fornecedor && filled($ordem->fornecedor->email)) {
                try {
                    Mail::to($ordem->fornecedor->email)->send(new OrdemCompraEmitidaMail($ordem));
                } catch (\Throwable $e) {
                    Log::warning("Falha ao enviar e-mail da ordem de compra {$numero} para {$ordem->fornecedor->email}: ".$e->getMessage());
                }
            }
        }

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
            'parcialmente_atendido' => $this->notificacoes->notificar(
                $comprador,
                'ordem',
                "Ordem de compra {$numero} parcialmente atendida",
                "Parte dos itens da ordem de compra {$numero} foi recebida e vinculada em nota fiscal.",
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

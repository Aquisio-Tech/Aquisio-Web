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
 * Notifica aprovadores, compradores, solicitantes e gerentes dos departamentos
 * solicitantes sobre a evolução das ordens de compra.
 */
class OrdemCompraObserver implements ShouldHandleEventsAfterCommit
{
    public function __construct(private NotificacaoService $notificacoes) {}

    public function created(OrdemCompra $ordem): void
    {
        $ordemAtual = $ordem->exists ? ($ordem->fresh() ?? $ordem) : $ordem;

        if ($ordemAtual->status !== 'aberto') {
            return;
        }

        $temItensAtivos = $ordemAtual->itens()->where('status', '!=', 'cancelado')->exists();
        if (! $temItensAtivos) {
            return;
        }

        $numero = $this->numero($ordemAtual);
        $gerentes = $this->notificacoes->responsaveisDoEstabelecimento($ordemAtual->estabelecimento_id, [PerfilUsuario::Gerente]);

        // Notifica gerentes/aprovadores para autorização
        $this->notificacoes->notificar(
            $gerentes,
            'ordem',
            "Ordem de compra {$numero} aguardando autorização",
            "A ordem de compra {$numero} para {$this->fornecedor($ordemAtual)}, no valor de {$this->valor($ordemAtual)}, aguarda autorização.",
            $ordemAtual->estabelecimento_id,
        );

        // Notifica solicitante e gerente do departamento de origem que ainda não receberam aviso de autorização
        $envolvidosOrigem = array_values(array_diff($this->notificacoes->envolvidosDaOrdem($ordemAtual), $gerentes));
        $this->notificacoes->notificar(
            $envolvidosOrigem,
            'ordem',
            "Ordem de compra {$numero} emitida",
            "A ordem de compra {$numero} ({$this->valor($ordemAtual)}) foi gerada para {$this->fornecedor($ordemAtual)} e aguarda autorização.",
            $ordemAtual->estabelecimento_id,
            excluirAutor: true,
        );
    }

    public function updated(OrdemCompra $ordem): void
    {
        $numero = $this->numero($ordem);
        $envolvidos = $this->notificacoes->envolvidosDaOrdem($ordem);
        $estabelecimentoId = $ordem->estabelecimento_id;
        $aceiteAlterado = ($ordem->wasChanged('aceite_fornecedor') || $ordem->wasChanged('data_aceite_fornecedor'))
            && $ordem->aceite_fornecedor !== null;
        $recusaNoUpdate = $aceiteAlterado && $ordem->aceite_fornecedor === false;

        if ($aceiteAlterado) {
            $aceite = (bool) $ordem->aceite_fornecedor;
            $this->notificacoes->notificar(
                $envolvidos,
                $aceite ? 'ordem' : 'alerta',
                $aceite
                    ? "Aceite confirmado na ordem de compra {$numero}"
                    : "Ordem de compra {$numero} recusada pelo fornecedor",
                $aceite
                    ? "{$this->fornecedor($ordem)} confirmou o aceite da ordem de compra {$numero} ({$this->valor($ordem)})."
                    : "{$this->fornecedor($ordem)} recusou o atendimento da ordem de compra {$numero} e a ordem foi cancelada.",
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
                $envolvidos,
                'ordem',
                "Ordem de compra {$numero} autorizada",
                "A ordem de compra {$numero} ({$this->valor($ordem)}) foi autorizada e pode ser enviada para {$this->fornecedor($ordem)}.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            'enviado' => $this->notificarEnvio($ordem, $numero, $envolvidos, $estabelecimentoId),
            'parcialmente_atendido' => $this->notificacoes->notificar(
                $envolvidos,
                'ordem',
                "Ordem de compra {$numero} parcialmente atendida",
                "Parte dos itens da ordem de compra {$numero} foi recebida e vinculada em nota fiscal.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            'concluido' => $this->notificacoes->notificar(
                $envolvidos,
                'ordem',
                "Ordem de compra {$numero} concluída",
                "Todos os itens da ordem de compra {$numero} foram recebidos.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            'cancelado' => $recusaNoUpdate ? null : $this->notificacoes->notificar(
                $envolvidos,
                'alerta',
                "Ordem de compra {$numero} cancelada",
                "A ordem de compra {$numero} para {$this->fornecedor($ordem)} foi cancelada.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            default => null,
        };
    }

    /**
     * @param  list<int>  $envolvidos
     */
    private function notificarEnvio(OrdemCompra $ordem, string $numero, array $envolvidos, ?int $estabelecimentoId): void
    {
        $destinatarios = array_values(array_unique(array_merge(
            $envolvidos,
            $this->notificacoes->responsaveisDoEstabelecimento($estabelecimentoId, [PerfilUsuario::Contabilidade], comFallback: false)
        )));

        $this->notificacoes->notificar(
            $destinatarios,
            'ordem',
            "Ordem de compra {$numero} enviada ao fornecedor",
            "A ordem de compra {$numero} foi enviada para {$this->fornecedor($ordem)}. Aguarde a nota fiscal de entrada.",
            $estabelecimentoId,
            excluirAutor: true,
        );
    }

    private function numero(OrdemCompra $ordem): string
    {
        return $ordem->codigo;
    }

    private function fornecedor(OrdemCompra $ordem): string
    {
        return $ordem->fornecedor?->nome_fantasia
            ?: $ordem->fornecedor?->razao_social
            ?: 'fornecedor não identificado';
    }

    private function valor(OrdemCompra $ordem): string
    {
        return 'R$ '.number_format((float) $ordem->valor_total, 2, ',', '.');
    }
}

<?php

namespace App\Observers;

use App\Enums\PerfilUsuario;
use App\Models\SolicitacaoProduto;
use App\Services\NotificacaoService;
use Illuminate\Contracts\Events\ShouldHandleEventsAfterCommit;

/**
 * Notifica gerentes, solicitantes e compradores conforme a solicitação
 * avança no fluxo de aprovação.
 */
class SolicitacaoProdutoObserver implements ShouldHandleEventsAfterCommit
{
    public function __construct(private NotificacaoService $notificacoes) {}

    public function created(SolicitacaoProduto $solicitacao): void
    {
        if ($solicitacao->status !== 'aberto') {
            return;
        }

        $aprovadores = $solicitacao->gerente_responsavel_id
            ? [$solicitacao->gerente_responsavel_id]
            : $this->notificacoes->responsaveisDoEstabelecimento($solicitacao->estabelecimento_id, [PerfilUsuario::Gerente]);

        $solicitante = $solicitacao->usuarioSolicitante?->nome ?? 'Um colaborador';

        $this->notificacoes->notificar(
            $aprovadores,
            'solicitacao',
            "Solicitação {$this->numero($solicitacao)} aguardando autorização",
            "{$solicitante} abriu a solicitação {$this->numero($solicitacao)} e ela aguarda sua análise para seguir para cotação.",
            $solicitacao->estabelecimento_id,
        );
    }

    public function updated(SolicitacaoProduto $solicitacao): void
    {
        if (! $solicitacao->wasChanged('status')) {
            return;
        }

        $numero = $this->numero($solicitacao);
        $estabelecimentoId = $solicitacao->estabelecimento_id;

        match ($solicitacao->status) {
            'autorizado' => $this->notificarAutorizacao($solicitacao, $numero),
            'em_cotacao' => $this->notificacoes->notificar(
                [$solicitacao->usuario_solicitante_id],
                'cotacao',
                "Solicitação {$numero} em cotação",
                "O setor de compras iniciou a cotação dos itens da solicitação {$numero}.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            'concluido' => $this->notificacoes->notificar(
                [$solicitacao->usuario_solicitante_id],
                'solicitacao',
                "Solicitação {$numero} concluída",
                "A solicitação {$numero} foi concluída e os itens seguiram para pedido de compra.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            'cancelado' => $this->notificacoes->notificar(
                [$solicitacao->usuario_solicitante_id],
                'alerta',
                "Solicitação {$numero} cancelada",
                "A solicitação {$numero} foi cancelada. Consulte o histórico para ver o motivo.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            default => null,
        };
    }

    private function notificarAutorizacao(SolicitacaoProduto $solicitacao, string $numero): void
    {
        $this->notificacoes->notificar(
            [$solicitacao->usuario_solicitante_id],
            'solicitacao',
            "Solicitação {$numero} autorizada",
            "Sua solicitação {$numero} foi autorizada e foi encaminhada ao setor de compras.",
            $solicitacao->estabelecimento_id,
            excluirAutor: true,
        );

        $this->notificacoes->notificar(
            $this->notificacoes->responsaveisDoEstabelecimento($solicitacao->estabelecimento_id, [PerfilUsuario::Comprador]),
            'cotacao',
            "Solicitação {$numero} pronta para cotação",
            "A solicitação {$numero} foi autorizada e aguarda abertura de cotação com fornecedores.",
            $solicitacao->estabelecimento_id,
        );
    }

    private function numero(SolicitacaoProduto $solicitacao): string
    {
        return '#'.($solicitacao->numero ?: $solicitacao->id);
    }
}

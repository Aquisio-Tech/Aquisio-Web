<?php

namespace App\Observers;

use App\Enums\PerfilUsuario;
use App\Models\SolicitacaoProduto;
use App\Services\NotificacaoService;
use Illuminate\Contracts\Events\ShouldHandleEventsAfterCommit;

/**
 * Notifica gerentes do departamento solicitante, solicitantes e compradores
 * conforme a solicitação avança ou é atualizada no fluxo.
 */
class SolicitacaoProdutoObserver implements ShouldHandleEventsAfterCommit
{
    public function __construct(private NotificacaoService $notificacoes) {}

    public function created(SolicitacaoProduto $solicitacao): void
    {
        if ($solicitacao->status !== 'aberto') {
            return;
        }

        $aprovadores = array_values(array_unique(array_filter(array_merge(
            [$solicitacao->gerente_responsavel_id],
            $this->notificacoes->gerentesDoDepartamento(
                $solicitacao->departamento_solicitante_id,
                $solicitacao->estabelecimento_id,
                comFallback: true
            )
        ))));

        $solicitante = $solicitacao->usuarioSolicitante?->nome ?? 'Um colaborador';
        $depto = $solicitacao->departamentoSolicitante?->nome;
        $setorTexto = $depto ? " pelo departamento {$depto}" : '';

        $this->notificacoes->notificar(
            $aprovadores,
            'solicitacao',
            "Solicitação {$this->numero($solicitacao)} aguardando autorização",
            "{$solicitante} abriu a solicitação {$this->numero($solicitacao)}{$setorTexto} e ela aguarda sua análise para seguir para cotação.",
            $solicitacao->estabelecimento_id,
        );
    }

    public function updated(SolicitacaoProduto $solicitacao): void
    {
        $numero = $this->numero($solicitacao);
        $estabelecimentoId = $solicitacao->estabelecimento_id;
        $envolvidos = $this->notificacoes->envolvidosDaSolicitacao($solicitacao);

        if (! $solicitacao->wasChanged('status')) {
            if ($solicitacao->wasChanged(['justificativa', 'departamento_solicitante_id'])) {
                $this->notificacoes->notificar(
                    $envolvidos,
                    'solicitacao',
                    "Solicitação {$numero} atualizada",
                    "Os dados da solicitação {$numero} foram atualizados.",
                    $estabelecimentoId,
                    excluirAutor: true,
                );
            }

            return;
        }

        match ($solicitacao->status) {
            'autorizado' => $this->notificarAutorizacao($solicitacao, $numero, $envolvidos),
            'em_cotacao' => $this->notificacoes->notificar(
                $envolvidos,
                'cotacao',
                "Solicitação {$numero} em cotação",
                "O setor de compras iniciou a cotação dos itens da solicitação {$numero}.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            'concluido' => $this->notificacoes->notificar(
                $envolvidos,
                'solicitacao',
                "Solicitação {$numero} concluída",
                "A solicitação {$numero} foi concluída e atendida no ciclo de compras.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            'cancelado' => $this->notificacoes->notificar(
                $envolvidos,
                'alerta',
                "Solicitação {$numero} cancelada",
                "A solicitação {$numero} foi cancelada. Consulte o histórico para ver o motivo.",
                $estabelecimentoId,
                excluirAutor: true,
            ),
            default => null,
        };
    }

    /**
     * @param  list<int>  $envolvidos
     */
    private function notificarAutorizacao(SolicitacaoProduto $solicitacao, string $numero, array $envolvidos): void
    {
        $compradores = $this->notificacoes->responsaveisDoEstabelecimento(
            $solicitacao->estabelecimento_id,
            [PerfilUsuario::Comprador]
        );
        $envolvidosSemCompradores = array_values(array_diff($envolvidos, $compradores));

        $this->notificacoes->notificar(
            $envolvidosSemCompradores,
            'solicitacao',
            "Solicitação {$numero} autorizada",
            "A solicitação {$numero} foi autorizada pela gerência e encaminhada ao setor de compras.",
            $solicitacao->estabelecimento_id,
            excluirAutor: true,
        );

        $this->notificacoes->notificar(
            $compradores,
            'cotacao',
            "Solicitação {$numero} pronta para cotação",
            "A solicitação {$numero} foi autorizada e aguarda abertura de cotação com fornecedores.",
            $solicitacao->estabelecimento_id,
        );
    }

    private function numero(SolicitacaoProduto $solicitacao): string
    {
        return $solicitacao->codigo;
    }
}

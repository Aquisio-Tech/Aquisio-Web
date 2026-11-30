<?php

namespace App\Observers;

use App\Models\CotacaoFornecedor;
use App\Services\NotificacaoService;
use Illuminate\Contracts\Events\ShouldHandleEventsAfterCommit;

/**
 * Avisa o comprador responsável, o solicitante e o gerente do departamento
 * quando um fornecedor responde ao convite de cotação pelo portal.
 */
class CotacaoFornecedorObserver implements ShouldHandleEventsAfterCommit
{
    public function __construct(private NotificacaoService $notificacoes) {}

    public function updated(CotacaoFornecedor $convite): void
    {
        if (! $convite->wasChanged('numero_envios') || $convite->status_convite !== 'respondido') {
            return;
        }

        $cotacao = $convite->cotacao;
        if (! $cotacao) {
            return;
        }

        $fornecedor = $convite->fornecedor?->nome_fantasia
            ?: $convite->fornecedor?->razao_social
            ?: 'Um fornecedor';
        $numero = $cotacao->codigo;
        $versao = (int) $convite->numero_envios;

        $this->notificacoes->notificar(
            $this->notificacoes->envolvidosDaCotacao($cotacao),
            'cotacao',
            $versao > 1 ? "Proposta revisada na cotação {$numero}" : "Nova proposta na cotação {$numero}",
            $versao > 1
                ? "{$fornecedor} enviou a versão {$versao} da proposta para a cotação {$numero}."
                : "{$fornecedor} respondeu ao convite e enviou proposta para a cotação {$numero}.",
            $cotacao->estabelecimento_id,
        );
    }
}

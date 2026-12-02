<?php

namespace App\Services;

use App\Enums\PerfilUsuario;
use App\Models\Cotacao;
use App\Models\Notificacao;
use App\Models\OrdemCompra;
use App\Models\SolicitacaoProduto;
use App\Models\Usuario;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Centraliza a geração de notificações disparadas pelos eventos reais do
 * ciclo de compras (solicitação → cotação → ordem → nota fiscal) e
 * cadastros organizacionais (usuário, departamento, estabelecimento).
 */
class NotificacaoService
{
    /** @var list<string> */
    private const CATEGORIAS = ['solicitacao', 'cotacao', 'ordem', 'nota', 'alerta', 'sistema'];

    /**
     * Cria uma notificação para cada destinatário único.
     *
     * Falhas são registradas em log e nunca interrompem a operação de negócio
     * que originou o evento.
     *
     * @param  iterable<int|null>  $destinatarioIds
     */
    public function notificar(
        iterable $destinatarioIds,
        string $categoria,
        string $assunto,
        string $mensagem,
        ?int $estabelecimentoId = null,
        bool $excluirAutor = false,
    ): int {
        if (! in_array($categoria, self::CATEGORIAS, true)) {
            $categoria = 'sistema';
        }

        $autorId = $excluirAutor ? Auth::id() : null;
        $ids = collect($destinatarioIds)
            ->filter()
            ->map(fn (int|string $id): int => (int) $id)
            ->unique()
            ->reject(fn (int $id): bool => $autorId !== null && $id === (int) $autorId)
            ->values();

        $assuntoLimitado = mb_substr($assunto, 0, 255);
        $criadas = 0;

        foreach ($ids as $usuarioId) {
            try {
                $duplicadaRecente = Notificacao::query()
                    ->where('usuario_destinatario_id', $usuarioId)
                    ->where('categoria', $categoria)
                    ->where('assunto', $assuntoLimitado)
                    ->where('mensagem', $mensagem)
                    ->where('data', '>=', now()->subMinutes(2))
                    ->exists();

                if ($duplicadaRecente) {
                    continue;
                }

                Notificacao::create([
                    'usuario_destinatario_id' => $usuarioId,
                    'estabelecimento_id' => $estabelecimentoId,
                    'assunto' => $assuntoLimitado,
                    'mensagem' => $mensagem,
                    'categoria' => $categoria,
                    'lida' => false,
                    'data' => now(),
                ]);
                $criadas++;
            } catch (Throwable $exception) {
                Log::warning('Falha ao gerar notificação.', [
                    'usuario_id' => $usuarioId,
                    'categoria' => $categoria,
                    'erro' => $exception->getMessage(),
                ]);
            }
        }

        return $criadas;
    }

    /**
     * Retorna os gerentes ativos responsáveis por um departamento específico.
     *
     * @return list<int>
     */
    public function gerentesDoDepartamento(?int $departamentoId, ?int $estabelecimentoId = null, bool $comFallback = true): array
    {
        $ids = [];

        if ($departamentoId) {
            $ids = Usuario::query()
                ->where('usuario.status', true)
                ->where('usuario.departamento_id', $departamentoId)
                ->where('usuario.perfil', PerfilUsuario::Gerente->value)
                ->pluck('usuario.id')
                ->map(fn ($id): int => (int) $id)
                ->all();
        }

        if ($ids === [] && $comFallback && $estabelecimentoId) {
            $ids = $this->responsaveisDoEstabelecimento($estabelecimentoId, [PerfilUsuario::Gerente]);
        }

        return array_values(array_unique($ids));
    }

    /**
     * Retorna os envolvidos diretos de uma solicitação (usuário solicitante + gerente do departamento).
     *
     * @return list<int>
     */
    public function envolvidosDaSolicitacao(?SolicitacaoProduto $solicitacao): array
    {
        if (! $solicitacao) {
            return [];
        }

        $gerentes = $this->gerentesDoDepartamento(
            $solicitacao->departamento_solicitante_id,
            $solicitacao->estabelecimento_id,
            comFallback: false
        );

        return array_values(array_unique(array_filter(array_merge(
            [$solicitacao->usuario_solicitante_id, $solicitacao->gerente_responsavel_id],
            $gerentes
        ))));
    }

    /**
     * Retorna os envolvidos diretos de uma cotação (comprador + solicitantes e gerentes dos departamentos das solicitações vinculadas).
     *
     * @return list<int>
     */
    public function envolvidosDaCotacao(?Cotacao $cotacao): array
    {
        if (! $cotacao) {
            return [];
        }

        $cotacao->loadMissing(['solicitacaoProduto', 'solicitacoesProduto']);
        $ids = [$cotacao->comprador_responsavel_id];

        if ($cotacao->solicitacaoProduto) {
            $ids = array_merge($ids, $this->envolvidosDaSolicitacao($cotacao->solicitacaoProduto));
        }

        foreach ($cotacao->solicitacoesProduto as $sol) {
            $ids = array_merge($ids, $this->envolvidosDaSolicitacao($sol));
        }

        return array_values(array_unique(array_filter($ids)));
    }

    /**
     * Retorna os envolvidos diretos de uma ordem de compra (comprador + aprovador + solicitantes e gerentes dos departamentos de origem).
     *
     * @return list<int>
     */
    public function envolvidosDaOrdem(?OrdemCompra $ordem): array
    {
        if (! $ordem) {
            return [];
        }

        $ordem->loadMissing(['solicitacaoProduto', 'cotacao.solicitacaoProduto', 'cotacao.solicitacoesProduto']);
        $ids = [$ordem->comprador_responsavel_id, $ordem->aprovador_id];

        if ($ordem->solicitacaoProduto) {
            $ids = array_merge($ids, $this->envolvidosDaSolicitacao($ordem->solicitacaoProduto));
        }

        if ($ordem->cotacao) {
            $ids = array_merge($ids, $this->envolvidosDaCotacao($ordem->cotacao));
        }

        return array_values(array_unique(array_filter($ids)));
    }

    /**
     * Retorna os usuários ativos vinculados ao estabelecimento com algum dos
     * perfis informados. Quando nenhum responsável é encontrado, recorre aos
     * administradores do estabelecimento para que a pendência nunca fique órfã.
     *
     * @param  list<PerfilUsuario>  $perfis
     * @return list<int>
     */
    public function responsaveisDoEstabelecimento(?int $estabelecimentoId, array $perfis, bool $comFallback = true): array
    {
        if (! $estabelecimentoId) {
            return [];
        }

        $ids = $this->usuariosPorPerfil($estabelecimentoId, $perfis);

        if ($ids === [] && $comFallback) {
            $ids = $this->usuariosPorPerfil($estabelecimentoId, [
                PerfilUsuario::Administrador,
                PerfilUsuario::Superadmin,
            ]);
        }

        return $ids;
    }

    /**
     * @param  list<PerfilUsuario>  $perfis
     * @return list<int>
     */
    private function usuariosPorPerfil(int $estabelecimentoId, array $perfis): array
    {
        $valores = array_map(fn (PerfilUsuario $perfil): string => $perfil->value, $perfis);

        return Usuario::query()
            ->where('usuario.status', true)
            ->whereHas('estabelecimentos', function ($query) use ($estabelecimentoId, $valores): void {
                $query->where('estabelecimento.id', $estabelecimentoId)
                    ->where('usuario_estabelecimento.status', true)
                    ->whereIn('usuario_estabelecimento.perfil', $valores);
            })
            ->pluck('usuario.id')
            ->map(fn ($id): int => (int) $id)
            ->all();
    }
}

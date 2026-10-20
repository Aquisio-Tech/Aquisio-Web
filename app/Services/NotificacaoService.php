<?php

namespace App\Services;

use App\Enums\PerfilUsuario;
use App\Models\Notificacao;
use App\Models\Usuario;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Centraliza a geração de notificações disparadas pelos eventos reais do
 * ciclo de compras (solicitação → cotação → ordem → nota fiscal).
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

        $criadas = 0;

        foreach ($ids as $usuarioId) {
            try {
                Notificacao::create([
                    'usuario_destinatario_id' => $usuarioId,
                    'estabelecimento_id' => $estabelecimentoId,
                    'assunto' => mb_substr($assunto, 0, 255),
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

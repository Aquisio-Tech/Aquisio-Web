<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Categoria;
use App\Models\ClienteSaas;
use App\Models\Cotacao;
use App\Models\CotacaoItem;
use App\Models\Departamento;
use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Fornecedor;
use App\Models\HistoricoAlteracao;
use App\Models\NotaFiscal;
use App\Models\OrdemCompra;
use App\Models\Produto;
use App\Models\SolicitacaoProduto;
use App\Models\Usuario;
use App\Support\Tenancy\EmpresaContext;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function resumo(Request $request, EmpresaContext $context): JsonResponse
    {
        /** @var Usuario|null $user */
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Não autenticado.'], 401);
        }

        $user->loadMissing('departamento');
        $periodoKey = in_array($request->query('periodo'), ['hoje', '7d', 'mes', 'trimestre'], true)
            ? (string) $request->query('periodo')
            : 'mes';
        $escopo = $request->query('escopo') === 'setor' ? 'setor' : 'minhas';

        $janela = $this->resolverJanelaPeriodo($periodoKey);

        if ($user->perfil === 'superadmin') {
            return response()->json($this->resumoSuperadmin($user, $janela));
        }

        $context->resolve($request, $user);

        $empresaId = $context->empresaId();
        $estabelecimentoId = $context->estabelecimentoId();

        $perfilEfetivo = $user->perfil ?? 'usuario';
        if ($perfilEfetivo === 'gerente') {
            $perfilEfetivo = $user->isGerenteDeCompras() ? 'gerente_compras' : 'gerente_departamento';
        }

        $payload = match ($perfilEfetivo) {
            'administrador' => $this->resumoAdmin($user, $empresaId, $estabelecimentoId, $janela),
            'gerente_compras' => $this->resumoGerenteCompras($user, $empresaId, $estabelecimentoId, $janela),
            'gerente_departamento' => $this->resumoGerenteDepartamento($user, $empresaId, $estabelecimentoId, $janela),
            'comprador' => $this->resumoComprador($user, $empresaId, $estabelecimentoId, $janela),
            'contabilidade' => $this->resumoContabilidade($user, $empresaId, $estabelecimentoId, $janela),
            'cadastrador' => $this->resumoCadastrador($user, $empresaId, $estabelecimentoId, $janela),
            default => $this->resumoUsuario($user, $empresaId, $estabelecimentoId, $janela, $escopo),
        };

        $payload['contexto'] = [
            'empresaNome' => $context->empresa()?->nome_fantasia ?? $context->empresa()?->razao_social ?? 'Empresa',
            'estabelecimentoNome' => $context->estabelecimento()?->nome_fantasia ?? $context->estabelecimento()?->codigo ?? 'Matriz',
            'departamentoNome' => $user->departamento?->nome,
            'departamentoCodigo' => $user->departamento?->codigo,
        ];
        $payload['podeCriarSolicitacao'] = in_array('solicitacoes.create', $user->permissoes_efetivas, true);

        return response()->json($payload);
    }

    /**
     * @return array{key: string, label: string, start: Carbon, end: Carbon}
     */
    private function resolverJanelaPeriodo(string $periodo): array
    {
        $now = now();

        return match ($periodo) {
            'hoje' => [
                'key' => 'hoje',
                'label' => 'Hoje',
                'start' => $now->copy()->startOfDay(),
                'end' => $now->copy()->endOfDay(),
            ],
            '7d' => [
                'key' => '7d',
                'label' => 'Últimos 7 dias',
                'start' => $now->copy()->subDays(6)->startOfDay(),
                'end' => $now->copy()->endOfDay(),
            ],
            'trimestre' => [
                'key' => 'trimestre',
                'label' => 'Trimestre atual',
                'start' => $now->copy()->firstOfQuarter()->startOfDay(),
                'end' => $now->copy()->endOfDay(),
            ],
            default => [
                'key' => 'mes',
                'label' => 'Mês atual',
                'start' => $now->copy()->startOfMonth(),
                'end' => $now->copy()->endOfDay(),
            ],
        };
    }

    private function formatBRL(float $valor): string
    {
        return 'R$ '.number_format($valor, 2, ',', '.');
    }

    /**
     * Monta um cartão de quantidade seguindo a regra canônica de todas as homes:
     * - O destaque (valor) é SEMPRE uma quantidade inteira em um status.
     * - Cartão zerado (0) fica neutro com a mensagem "Em dia".
     * - Valores em R$ ou informações de apoio entram apenas em linha secundária.
     */
    private function cartaoQuantidade(
        string $id,
        string $titulo,
        int $quantidade,
        string $rota,
        string $detalhe,
        ?string $apoioQuandoAtivo = null,
        string $direcaoQuandoAtivo = 'warning'
    ): array {
        if ($quantidade <= 0) {
            return [
                'id' => $id,
                'titulo' => $titulo,
                'valor' => '0',
                'comparativo' => 'Em dia',
                'direcao' => 'neutral',
                'detalhe' => $detalhe,
                'rota' => $rota,
            ];
        }

        return [
            'id' => $id,
            'titulo' => $titulo,
            'valor' => (string) $quantidade,
            'comparativo' => $apoioQuandoAtivo ?? ($quantidade === 1 ? '1 item aguardando' : "{$quantidade} itens aguardando"),
            'direcao' => $direcaoQuandoAtivo,
            'detalhe' => $detalhe,
            'rota' => $rota,
        ];
    }

    private function diasParadoDesde(mixed $referencia): int
    {
        if (! $referencia) {
            return 0;
        }
        $dt = $referencia instanceof Carbon ? $referencia : Carbon::parse($referencia);

        return max(0, (int) floor($dt->diffInHours(now(), false) / 24));
    }

    private function textoDiasParado(int $dias, mixed $referencia = null): string
    {
        if ($dias <= 0) {
            if ($referencia) {
                $dt = $referencia instanceof Carbon ? $referencia : Carbon::parse($referencia);
                $horas = max(0, (int) floor($dt->diffInHours(now(), false)));
                if ($horas > 0) {
                    return $horas.'h';
                }
            }

            return 'Hoje';
        }

        return $dias === 1 ? '1 dia' : $dias.' dias';
    }

    private function rotuloStatusOrdem(string $status): string
    {
        return match ($status) {
            'aberto' => 'Aguardando Autorização',
            'autorizado' => 'Autorizada (Aguardando Envio)',
            'enviado' => 'Enviada (Aguardando Aceite)',
            'parcialmente_atendido' => 'Parcialmente Recebida',
            'concluido' => 'Concluída',
            'cancelado' => 'Cancelada',
            default => ucfirst(str_replace('_', ' ', $status)),
        };
    }

    private function escopoTenant(Builder $query, ?int $empresaId, ?int $estabelecimentoId, bool $temEstabelecimento = true): Builder
    {
        $tabela = $query->getModel()->getTable();
        if ($empresaId !== null) {
            $query->where($tabela.'.empresa_id', $empresaId);
        }
        if ($temEstabelecimento && $estabelecimentoId !== null) {
            $query->where($tabela.'.estabelecimento_id', $estabelecimentoId);
        }

        return $query;
    }

    /**
     * Custo total de uma proposta para um item de cotação:
     * usa quantidade_disponivel (quando > 0) ou a quantidade_solicitada real (incluindo frações),
     * somando impostos, frete e taxas adicionais de forma unificada.
     */
    private function calcularTotalPropostaItem(object $proposta, float $qtdSolicitada): float
    {
        $qtdDisponivel = (float) ($proposta->quantidade_disponivel ?? 0);
        $qtdBase = $qtdDisponivel > 0 ? $qtdDisponivel : max(0.0, $qtdSolicitada);

        return ($qtdBase * (float) $proposta->preco_unitario)
            + (float) ($proposta->valor_impostos ?? 0)
            + (float) ($proposta->valor_frete ?? 0)
            + (float) ($proposta->taxas_adicionais ?? 0);
    }

    /**
     * Fórmula única e canônica de economia real sobre uma coleção de itens de cotação:
     * Para cada item com >= 2 propostas disponíveis e uma proposta vencedora,
     * soma max(0, média dos totais ofertados - total da proposta vencedora).
     *
     * @param  Collection<int, CotacaoItem>  $itens
     * @return array{valor: float|null, texto: string, itensComparados: int}
     */
    private function calcularEconomiaItens(Collection $itens): array
    {
        $economiaTotal = 0.0;
        $itensComparados = 0;

        foreach ($itens as $item) {
            $propostasValidas = $item->propostas->filter(
                fn ($p) => (bool) $p->disponivel && (float) ($p->preco_unitario ?? 0) > 0
            );

            if ($propostasValidas->count() < 2) {
                continue;
            }

            $vencedora = $propostasValidas->firstWhere('vencedora', true);
            if (! $vencedora) {
                continue;
            }

            $qtdSolicitada = max(0.0, (float) $item->quantidade_solicitada);
            if ($qtdSolicitada <= 0 && (float) ($vencedora->quantidade_disponivel ?? 0) <= 0) {
                continue;
            }

            $totais = $propostasValidas->map(
                fn ($p): float => $this->calcularTotalPropostaItem($p, $qtdSolicitada)
            );

            $mediaOfertada = (float) $totais->avg();
            $totalVencedora = $this->calcularTotalPropostaItem($vencedora, $qtdSolicitada);

            $itensComparados++;
            $economiaTotal += max(0.0, $mediaOfertada - $totalVencedora);
        }

        if ($itensComparados === 0) {
            return ['valor' => null, 'texto' => '—', 'itensComparados' => 0];
        }

        $economiaTotal = round($economiaTotal, 2);

        return [
            'valor' => $economiaTotal,
            'texto' => $this->formatBRL($economiaTotal),
            'itensComparados' => $itensComparados,
        ];
    }

    /**
     * Calcula economia real de uma cotação específica usando a fórmula unificada.
     */
    private function calcularEconomiaCotacao(?int $cotacaoId): ?float
    {
        if (! $cotacaoId) {
            return null;
        }

        $itens = CotacaoItem::with('propostas')->where('cotacao_id', $cotacaoId)->get();

        return $this->calcularEconomiaItens($itens)['valor'];
    }

    private function nomeGerenteDepartamento(?int $empresaId, ?int $departamentoId): string
    {
        if (! $departamentoId) {
            return 'Gerência do Setor';
        }

        $gerente = Usuario::query()
            ->when($empresaId !== null, fn ($q) => $q->where('empresa_id', $empresaId))
            ->where('departamento_id', $departamentoId)
            ->where('perfil', 'gerente')
            ->where('status', true)
            ->value('nome');

        return $gerente ? (string) $gerente : 'Setor sem gerente ativo';
    }

    private function nomeGerenteCompras(?int $empresaId): string
    {
        $gerente = Usuario::query()
            ->when($empresaId !== null, fn ($q) => $q->where('empresa_id', $empresaId))
            ->where('perfil', 'gerente')
            ->where('status', true)
            ->whereHas('departamento', function ($q): void {
                $q->where('eh_compras', true)
                    ->orWhereRaw('LOWER(codigo) IN (?, ?)', ['com', 'compras'])
                    ->orWhereRaw('LOWER(nome) LIKE ?', ['%compra%']);
            })
            ->value('nome');

        if ($gerente) {
            return (string) $gerente;
        }

        $admin = Usuario::query()
            ->when($empresaId !== null, fn ($q) => $q->where('empresa_id', $empresaId))
            ->where('perfil', 'administrador')
            ->where('status', true)
            ->value('nome');

        return $admin ? (string) $admin : 'Gerência de Compras';
    }

    /**
     * @param  Collection<int, int>  $solicitacaoIds
     * @return array<int, string>
     */
    private function motivosCancelamentoSolicitacoes(Collection $solicitacaoIds): array
    {
        if ($solicitacaoIds->isEmpty()) {
            return [];
        }

        $registros = HistoricoAlteracao::with('usuarioResponsavel')
            ->whereIn('entidade', ['solicitacao_produto', 'solicitacoes'])
            ->whereIn('entidade_id', $solicitacaoIds->all())
            ->orderByDesc('data_hora')
            ->get();

        $mapa = [];
        foreach ($registros as $reg) {
            $id = (int) $reg->entidade_id;
            if (isset($mapa[$id])) {
                continue;
            }
            $ehCancelamento = $reg->valor_atual === 'cancelado'
                || in_array($reg->evento, ['cancelamento', 'rejeicao', 'inativacao'], true);
            if (! $ehCancelamento) {
                continue;
            }

            $detalhes = is_array($reg->detalhes) ? $reg->detalhes : [];
            $motivo = $detalhes['motivo'] ?? $detalhes['observacao'] ?? null;
            $autor = $reg->usuarioResponsavel?->nome;
            if ($motivo && is_string($motivo) && trim($motivo) !== '') {
                $mapa[$id] = trim($motivo).($autor ? " ({$autor})" : '');
            } else {
                $mapa[$id] = $autor ? "Cancelada por {$autor}" : 'Cancelada no fluxo de aprovação';
            }
        }

        return $mapa;
    }

    /**
     * 1. PERFIL USUÁRIO (SOLICITANTE)
     * Objetivo: pedir e saber em que etapa cada pedido está.
     * Não mostrar: ordens, cotações, valores em R$ ou qualquer coisa de compras.
     */
    private function resumoUsuario(
        Usuario $user,
        ?int $empresaId,
        ?int $estabelecimentoId,
        array $janela,
        string $escopo
    ): array {
        $baseTenant = fn () => $this->escopoTenant(SolicitacaoProduto::query(), $empresaId, $estabelecimentoId);

        $minhasTotal = (clone $baseTenant())->where('usuario_solicitante_id', $user->id)->count();
        $setorTotal = $user->departamento_id
            ? (clone $baseTenant())->where('departamento_solicitante_id', $user->departamento_id)->count()
            : $minhasTotal;

        $escopoQuery = fn () => (clone $baseTenant())->when(
            $escopo === 'setor' && $user->departamento_id,
            fn ($q) => $q->where('departamento_solicitante_id', $user->departamento_id),
            fn ($q) => $q->where('usuario_solicitante_id', $user->id)
        );

        $abertas = (clone $escopoQuery())->where('status', 'aberto')->count();
        $autorizadas = (clone $escopoQuery())->where('status', 'autorizado')->count();
        $emCotacao = (clone $escopoQuery())->where('status', 'em_cotacao')->count();
        $atendidas = (clone $escopoQuery())->where('status', 'concluido')->count();
        $canceladas = (clone $escopoQuery())->where('status', 'cancelado')->count();

        $solicitacoesLista = (clone $escopoQuery())
            ->with(['departamentoSolicitante', 'usuarioSolicitante', 'gerenteResponsavel', 'itens', 'cotacoes.compradorResponsavel', 'cotacoesSelecionadas.compradorResponsavel'])
            ->orderByRaw("CASE WHEN status = 'aberto' THEN 0 WHEN status = 'autorizado' THEN 1 WHEN status = 'em_cotacao' THEN 2 WHEN status = 'cancelado' THEN 3 ELSE 4 END")
            ->orderByDesc('criado_em')
            ->limit(8)
            ->get();

        $solIds = $solicitacoesLista->pluck('id');
        $ordensPorSol = $solIds->isNotEmpty()
            ? OrdemCompra::with(['compradorResponsavel', 'notasFiscais'])
                ->whereIn('solicitacao_produto_id', $solIds)
                ->where('status', '!=', 'cancelado')
                ->get()
                ->groupBy('solicitacao_produto_id')
            : collect();

        $motivosCancelamento = $this->motivosCancelamentoSolicitacoes(
            $solicitacoesLista->where('status', 'cancelado')->pluck('id')
        );

        $etapasPadrao = ['Criada', 'Autorizada', 'Em Cotação', 'Ordem Emitida', 'Recebida'];

        $acoes = $solicitacoesLista->map(function (SolicitacaoProduto $s) use ($ordensPorSol, $motivosCancelamento, $etapasPadrao, $empresaId): array {
            $ordens = $ordensPorSol->get($s->id, collect());
            $ordemAtiva = $ordens->first();
            $temNotaLancada = $ordens->contains(fn ($oc) => $oc->notasFiscais->where('status', '!=', 'cancelada')->isNotEmpty());
            $cotacaoAtiva = $s->cotacoes->where('status', '!=', 'cancelado')->first()
                ?? $s->cotacoesSelecionadas->where('status', '!=', 'cancelado')->first();

            if ($s->status === 'cancelado') {
                $etapaIndice = -1;
                $etapaNome = 'Cancelada';
                $variant = 'error';
                $responsavel = $s->gerenteResponsavel?->nome ?? $this->nomeGerenteDepartamento($empresaId, $s->departamento_solicitante_id);
            } elseif ($s->status === 'concluido' || $temNotaLancada || ($ordemAtiva && $ordemAtiva->status === 'concluido')) {
                $etapaIndice = 4;
                $etapaNome = 'Recebida';
                $variant = 'success';
                $responsavel = $s->usuarioSolicitante?->nome ?? 'Almoxarifado';
            } elseif ($ordemAtiva) {
                $etapaIndice = 3;
                $etapaNome = 'Ordem Emitida';
                $variant = 'info';
                $responsavel = $ordemAtiva->compradorResponsavel?->nome ?? 'Compras';
            } elseif ($s->status === 'em_cotacao' || $cotacaoAtiva) {
                $etapaIndice = 2;
                $etapaNome = 'Em Cotação';
                $variant = 'info';
                $responsavel = $cotacaoAtiva?->compradorResponsavel?->nome ?? 'Compras';
            } elseif ($s->status === 'autorizado') {
                $etapaIndice = 1;
                $etapaNome = 'Autorizada';
                $variant = 'info';
                $responsavel = 'Compras';
            } else {
                $etapaIndice = 0;
                $etapaNome = 'Aguardando Gerente';
                $variant = 'warning';
                $responsavel = $s->gerenteResponsavel?->nome ?? $this->nomeGerenteDepartamento($empresaId, $s->departamento_solicitante_id);
            }

            $refTempo = $s->modificado_em ?? $s->criado_em;
            $diasParado = in_array($s->status, ['concluido', 'cancelado'], true) ? 0 : $this->diasParadoDesde($refTempo);
            $qtdItens = $s->itens->count();
            $motivo = $s->status === 'cancelado'
                ? ($motivosCancelamento[$s->id] ?? 'Cancelada no fluxo de aprovação')
                : null;

            return [
                'id' => $s->codigo,
                'codigo' => $s->codigo,
                'tipo' => 'Solicitação',
                'operacao' => $s->justificativa ? mb_strimwidth($s->justificativa, 0, 60, '…') : 'Requisição de produtos',
                'contraparte' => ($s->departamentoSolicitante?->nome ?? 'Meu Setor').' • '.($s->usuarioSolicitante?->nome ?? $s->codigo),
                'valor' => "{$qtdItens} item(ns)",
                'valorNumerico' => null,
                'diasParado' => $diasParado,
                'tempoParadoTexto' => in_array($s->status, ['concluido', 'cancelado'], true) ? 'Finalizada' : $this->textoDiasParado($diasParado, $refTempo),
                'responsavel' => $responsavel,
                'status' => $etapaNome,
                'variant' => $variant,
                'rota' => '/solicitacoes?open='.$s->id,
                'documentoTipo' => 'solicitacao',
                'documentoId' => (int) $s->id,
                'etapaIndice' => $etapaIndice,
                'etapas' => $etapasPadrao,
                'motivoCancelamento' => $motivo,
            ];
        })->values()->all();

        $totalEscopo = max(1, $abertas + $autorizadas + $emCotacao + $atendidas + $canceladas);

        return [
            'perfil' => 'usuario',
            'tituloPerfil' => 'Minhas Solicitações',
            'periodo' => $janela['key'],
            'periodoLabel' => $janela['label'],
            'escopo' => $escopo,
            'contagensEscopo' => [
                'minhas' => $minhasTotal,
                'setor' => $setorTotal,
            ],
            'acaoPrimaria' => [
                'label' => 'Nova solicitação',
                'rota' => '/solicitacoes?novo=1',
            ],
            'atalhos' => [],
            'widgets' => [
                $this->cartaoQuantidade('sol_abertas', 'Abertas, aguardando gerente', $abertas, '/solicitacoes?status=aberto', 'Editáveis enquanto abertas', 'Aguardando autorização', 'warning'),
                $this->cartaoQuantidade('sol_autorizadas', 'Autorizadas, aguardando compras', $autorizadas, '/solicitacoes?status=autorizado', 'Liberadas pela gerência do setor', 'Na fila de compras', 'neutral'),
                $this->cartaoQuantidade('sol_em_cotacao', 'Em cotação', $emCotacao, '/solicitacoes?status=em_cotacao', 'Em coleta de propostas com fornecedores', 'Em andamento', 'neutral'),
                $this->cartaoQuantidade('sol_atendidas', 'Atendidas', $atendidas, '/solicitacoes?status=concluido', 'Solicitações concluídas', 'Concluídas', 'up'),
                $this->cartaoQuantidade('sol_canceladas', 'Canceladas ou recusadas', $canceladas, '/solicitacoes?status=cancelado', 'Consulte o motivo na fila abaixo', 'Com motivo no histórico', 'neutral'),
            ],
            'filaTitulo' => $escopo === 'setor' ? 'Últimas Solicitações do Meu Setor' : 'Minhas Últimas Solicitações',
            'filaVerTodosRota' => '/solicitacoes',
            'filaVazia' => [
                'titulo' => 'Nenhuma solicitação encontrada neste escopo',
                'descricao' => 'Abra uma nova solicitação para iniciar o pedido ao seu departamento.',
                'acaoLabel' => 'Nova solicitação',
                'acaoRota' => '/solicitacoes?novo=1',
            ],
            'acoesImediatas' => $acoes,
            'pipeline' => [],
            'categoriasTitulo' => 'Resumo por Situação',
            'categorias' => [
                ['label' => 'Abertas (Aguardando Gerente)', 'pct' => (int) round(($abertas / $totalEscopo) * 100), 'valorTexto' => (string) $abertas],
                ['label' => 'Autorizadas (Aguardando Compras)', 'pct' => (int) round(($autorizadas / $totalEscopo) * 100), 'valorTexto' => (string) $autorizadas],
                ['label' => 'Em Cotação', 'pct' => (int) round(($emCotacao / $totalEscopo) * 100), 'valorTexto' => (string) $emCotacao],
                ['label' => 'Atendidas', 'pct' => (int) round(($atendidas / $totalEscopo) * 100), 'valorTexto' => (string) $atendidas],
                ['label' => 'Canceladas / Recusadas', 'pct' => (int) round(($canceladas / $totalEscopo) * 100), 'valorTexto' => (string) $canceladas],
            ],
            'painelSecundario' => null,
            'alertas' => [],
        ];
    }

    /**
     * 2. PERFIL GERENTE DE DEPARTAMENTO
     * Objetivo: decidir as solicitações do setor.
     * Não mostrar: ordens de compra, cotações e solicitações de outros departamentos.
     */
    private function resumoGerenteDepartamento(
        Usuario $user,
        ?int $empresaId,
        ?int $estabelecimentoId,
        array $janela
    ): array {
        $depId = $user->departamento_id;
        $baseSetor = fn () => $this->escopoTenant(SolicitacaoProduto::query(), $empresaId, $estabelecimentoId)
            ->when($depId !== null, fn ($q) => $q->where('departamento_solicitante_id', $depId));

        $aAutorizarQuery = (clone $baseSetor())->where('status', 'aberto')->orderBy('criado_em', 'asc');
        $aAutorizar = (clone $aAutorizarQuery)->count();
        $autorizadas = (clone $baseSetor())->where('status', 'autorizado')->count();
        $emCotacao = (clone $baseSetor())->where('status', 'em_cotacao')->count();
        $atendidas = (clone $baseSetor())->where('status', 'concluido')->count();
        $recusadas = (clone $baseSetor())->where('status', 'cancelado')->count();

        $maisAntiga = (clone $aAutorizarQuery)->first();
        $apoioAntiga = $maisAntiga
            ? 'Mais antiga há '.$this->textoDiasParado($this->diasParadoDesde($maisAntiga->criado_em), $maisAntiga->criado_em)
            : null;

        $fila = (clone $aAutorizarQuery)
            ->with(['usuarioSolicitante', 'departamentoSolicitante', 'itens'])
            ->limit(8)
            ->get()
            ->map(function (SolicitacaoProduto $s) use ($user): array {
                $dias = $this->diasParadoDesde($s->criado_em);
                $qtdItens = $s->itens->count();

                return [
                    'id' => $s->codigo,
                    'codigo' => $s->codigo,
                    'tipo' => 'Solicitação do Setor',
                    'operacao' => $s->justificativa ? mb_strimwidth($s->justificativa, 0, 60, '…') : 'Aguardando decisão da gerência',
                    'contraparte' => $s->usuarioSolicitante?->nome ?? 'Solicitante do setor',
                    'valor' => "{$qtdItens} item(ns)",
                    'valorNumerico' => null,
                    'diasParado' => $dias,
                    'tempoParadoTexto' => $this->textoDiasParado($dias, $s->criado_em),
                    'responsavel' => $user->nome,
                    'status' => 'Aguardando Autorização',
                    'variant' => $dias >= 2 ? 'error' : 'warning',
                    'rota' => '/solicitacoes/autorizacoes?open='.$s->id,
                    'documentoTipo' => 'solicitacao',
                    'documentoId' => (int) $s->id,
                ];
            })->values()->all();

        $porSolicitante = (clone $baseSetor())
            ->with('usuarioSolicitante')
            ->selectRaw('usuario_solicitante_id, COUNT(*) as total')
            ->groupBy('usuario_solicitante_id')
            ->orderByDesc('total')
            ->limit(5)
            ->get();
        $somaSol = max(1, (int) $porSolicitante->sum('total'));

        return [
            'perfil' => 'gerente_departamento',
            'tituloPerfil' => 'Gerência de Departamento'.($user->departamento?->nome ? ' • '.$user->departamento->nome : ''),
            'periodo' => $janela['key'],
            'periodoLabel' => $janela['label'],
            'acaoPrimaria' => [
                'label' => 'Fila de autorizações',
                'rota' => '/solicitacoes/autorizacoes',
            ],
            'atalhos' => [
                ['label' => 'Fila de autorizações', 'rota' => '/solicitacoes/autorizacoes'],
                ['label' => 'Solicitações do setor', 'rota' => '/solicitacoes'],
            ],
            'widgets' => [
                $this->cartaoQuantidade('ger_a_autorizar', 'Solicitações a autorizar', $aAutorizar, '/solicitacoes/autorizacoes', 'Abertas no seu departamento', $apoioAntiga, 'warning'),
                $this->cartaoQuantidade('ger_autorizadas', 'Autorizadas aguardando compras', $autorizadas, '/solicitacoes?status=autorizado', 'Já aprovadas pelo setor', 'Aguardando cotação', 'neutral'),
                $this->cartaoQuantidade('ger_em_cotacao', 'Em cotação', $emCotacao, '/solicitacoes?status=em_cotacao', 'Em negociação com fornecedores', 'Em andamento', 'neutral'),
                $this->cartaoQuantidade('ger_atendidas', 'Atendidas', $atendidas, '/solicitacoes?status=concluido', 'Pedidos do setor concluídos', 'Concluídas', 'up'),
                $this->cartaoQuantidade('ger_recusadas', 'Recusadas', $recusadas, '/solicitacoes?status=cancelado', 'Solicitações recusadas ou canceladas', 'Rejeitadas', 'neutral'),
            ],
            'filaTitulo' => 'Solicitações Abertas do Setor (Da Mais Antiga para a Mais Recente)',
            'filaVerTodosRota' => '/solicitacoes/autorizacoes',
            'filaVazia' => [
                'titulo' => 'Em dia — nenhuma solicitação aguardando autorização',
                'descricao' => 'Todas as solicitações abertas do seu departamento já foram decididas.',
                'acaoLabel' => 'Fila de autorizações',
                'acaoRota' => '/solicitacoes/autorizacoes',
            ],
            'acoesImediatas' => $fila,
            'pipeline' => [],
            'categoriasTitulo' => 'Solicitações do Setor por Solicitante',
            'categorias' => $porSolicitante->map(fn ($r) => [
                'label' => $r->usuarioSolicitante?->nome ?? 'Solicitante',
                'pct' => (int) round(((int) $r->total / $somaSol) * 100),
                'valorTexto' => (string) ((int) $r->total),
            ])->values()->all(),
            'painelSecundario' => null,
            'alertas' => [],
        ];
    }

    /**
     * 3. PERFIL GERENTE DE COMPRAS
     * Objetivo: liberar as ordens e acompanhar a equipe de compradores.
     */
    private function resumoGerenteCompras(
        Usuario $user,
        ?int $empresaId,
        ?int $estabelecimentoId,
        array $janela
    ): array {
        $baseOc = fn () => $this->escopoTenant(OrdemCompra::query(), $empresaId, $estabelecimentoId);

        $ordensAguardandoQuery = (clone $baseOc())
            ->where('status', 'aberto')
            ->orderByRaw('COALESCE(data_emissao, criado_em) ASC');

        $qtdAguardandoAut = (clone $ordensAguardandoQuery)->count();
        $valorAguardandoAut = (float) (clone $ordensAguardandoQuery)->sum('valor_total');

        $qtdAutorizadasAguardandoEnvio = (clone $baseOc())->where('status', 'autorizado')->count();
        $qtdEnviadasAguardandoAceite = (clone $baseOc())->where('status', 'enviado')->where('aceite_fornecedor', false)->count();
        $qtdRecusadasFornecedor = (clone $baseOc())
            ->where(function ($q): void {
                $q->where('status', 'cancelado')
                    ->orWhere(fn ($sq) => $sq->whereNotNull('data_envio')->where('aceite_fornecedor', false)->where('status', 'cancelado'));
            })
            ->count();

        $cotacoesAbertasEquipe = $this->escopoTenant(Cotacao::query(), $empresaId, $estabelecimentoId)
            ->where('status', 'aberto')
            ->count();

        $solicitacoesProprioSetor = $user->departamento_id
            ? $this->escopoTenant(SolicitacaoProduto::query(), $empresaId, $estabelecimentoId)
                ->where('departamento_solicitante_id', $user->departamento_id)
                ->where('status', 'aberto')
                ->count()
            : 0;

        $ordensAguardandoLista = (clone $ordensAguardandoQuery)
            ->with(['fornecedor', 'compradorResponsavel', 'cotacao'])
            ->limit(8)
            ->get();

        $fila = $ordensAguardandoLista->map(function (OrdemCompra $oc) use ($user): array {
            $ref = $oc->data_emissao ?? $oc->criado_em;
            $dias = $this->diasParadoDesde($ref);
            $economiaOc = $this->calcularEconomiaCotacao($oc->cotacao_id);
            $origemTexto = $oc->cotacao?->codigo
                ? 'Origem '.$oc->cotacao->codigo.($economiaOc !== null ? ' • Econ. '.$this->formatBRL($economiaOc) : '')
                : 'Compra direta (sem cotação)';

            return [
                'id' => $oc->codigo,
                'codigo' => $oc->codigo,
                'tipo' => 'Ordem de Compra',
                'operacao' => $origemTexto,
                'contraparte' => $oc->fornecedor?->razao_social ?? 'Fornecedor',
                'valor' => $this->formatBRL((float) $oc->valor_total),
                'valorNumerico' => (float) $oc->valor_total,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $ref),
                'responsavel' => $oc->compradorResponsavel?->nome ?? $user->nome,
                'status' => 'Aguardando Autorização',
                'variant' => $dias >= 2 ? 'error' : 'warning',
                'rota' => '/ordens-compra/autorizacoes?open='.$oc->id,
                'documentoTipo' => 'ordem',
                'documentoId' => (int) $oc->id,
            ];
        })->values()->all();

        $compradores = Usuario::query()
            ->when($empresaId !== null, fn ($q) => $q->where('empresa_id', $empresaId))
            ->where('perfil', 'comprador')
            ->where('status', true)
            ->get();

        $itensCompradores = $compradores->map(function (Usuario $comp) use ($empresaId, $estabelecimentoId): array {
            $cotsAbertas = $this->escopoTenant(Cotacao::query(), $empresaId, $estabelecimentoId)
                ->where('comprador_responsavel_id', $comp->id)
                ->where('status', 'aberto')
                ->count();
            $ocsEmitidas = $this->escopoTenant(OrdemCompra::query(), $empresaId, $estabelecimentoId)
                ->where('comprador_responsavel_id', $comp->id)
                ->where('status', '!=', 'cancelado')
                ->count();

            return [
                'id' => 'comp-'.$comp->id,
                'titulo' => $comp->nome,
                'subtitulo' => "{$cotsAbertas} cotação(ões) aberta(s) • {$ocsEmitidas} ordem(ns) emitida(s)",
                'metrica' => "{$cotsAbertas} cot. / {$ocsEmitidas} OC",
                'badge' => $cotsAbertas > 0 ? 'Em cotação' : 'Em dia',
                'variant' => $cotsAbertas > 0 ? 'info' : 'neutral',
                'rota' => '/ordens-compra',
            ];
        })->values()->all();

        return [
            'perfil' => 'gerente_compras',
            'tituloPerfil' => 'Gerência de Compras',
            'periodo' => $janela['key'],
            'periodoLabel' => $janela['label'],
            'acaoPrimaria' => [
                'label' => 'Autorizações de OC',
                'rota' => '/ordens-compra/autorizacoes',
            ],
            'atalhos' => [
                ['label' => 'Autorizações de OC', 'rota' => '/ordens-compra/autorizacoes'],
                ['label' => 'Cotações da equipe', 'rota' => '/cotacoes'],
                ['label' => 'Solicitações de Compras', 'rota' => '/solicitacoes/autorizacoes'],
            ],
            'widgets' => [
                $this->cartaoQuantidade(
                    'oc_aguardando_aut',
                    'Ordens aguardando autorização',
                    $qtdAguardandoAut,
                    '/ordens-compra/autorizacoes',
                    $qtdAguardandoAut > 0 ? 'Total na fila: '.$this->formatBRL($valorAguardandoAut) : 'Nenhuma ordem pendente de alçada',
                    'Aguardando decisão',
                    'warning'
                ),
                $this->cartaoQuantidade(
                    'oc_autorizadas_envio',
                    'Ordens autorizadas, aguardando envio',
                    $qtdAutorizadasAguardandoEnvio,
                    '/ordens-compra?status=autorizado',
                    'Liberadas pela gerência para envio ao fornecedor',
                    'Prontas p/ envio',
                    'neutral'
                ),
                $this->cartaoQuantidade(
                    'oc_enviadas_aceite',
                    'Ordens enviadas, aguardando aceite',
                    $qtdEnviadasAguardandoAceite,
                    '/ordens-compra?status=enviado',
                    'Enviadas ao fornecedor sem confirmação de aceite',
                    'Aguardando fornecedor',
                    'neutral'
                ),
                $this->cartaoQuantidade(
                    'oc_recusadas',
                    'Ordens recusadas ou canceladas',
                    $qtdRecusadasFornecedor,
                    '/ordens-compra?status=cancelado',
                    'Ordens recusadas pelo fornecedor ou canceladas',
                    'Verificar histórico',
                    'neutral'
                ),
                $this->cartaoQuantidade(
                    'cot_abertas_equipe',
                    'Cotações abertas na equipe',
                    $cotacoesAbertasEquipe,
                    '/cotacoes?status=aberta',
                    'Conduzidas pelos compradores do setor',
                    'Em negociação',
                    'neutral'
                ),
                $this->cartaoQuantidade(
                    'sol_setor_compras',
                    'Solicitações abertas do setor de Compras',
                    $solicitacoesProprioSetor,
                    '/solicitacoes/autorizacoes',
                    'Pedidos internos do próprio departamento de Compras',
                    'Aguardando autorização',
                    'warning'
                ),
            ],
            'filaTitulo' => 'Ordens de Compra Aguardando Autorização',
            'filaVerTodosRota' => '/ordens-compra/autorizacoes',
            'filaVazia' => [
                'titulo' => 'Em dia — nenhuma ordem aguardando autorização',
                'descricao' => 'Todas as ordens de compra emitidas pela equipe já foram avaliadas.',
                'acaoLabel' => 'Ver Ordens de Compra',
                'acaoRota' => '/ordens-compra',
            ],
            'acoesImediatas' => $fila,
            'pipeline' => [],
            'categoriasTitulo' => 'Cotações Abertas e Ordens Emitidas por Comprador',
            'categorias' => $compradores->map(function (Usuario $c) use ($empresaId, $estabelecimentoId): array {
                $ocs = $this->escopoTenant(OrdemCompra::query(), $empresaId, $estabelecimentoId)
                    ->where('comprador_responsavel_id', $c->id)
                    ->where('status', '!=', 'cancelado')
                    ->count();

                return [
                    'label' => $c->nome,
                    'pct' => min(100, $ocs * 20),
                    'valorTexto' => "{$ocs} OC(s)",
                ];
            })->values()->all(),
            'painelSecundario' => [
                'titulo' => 'Equipe de Compradores',
                'tipo' => 'tabela_compradores',
                'itens' => $itensCompradores,
            ],
            'alertas' => [],
        ];
    }

    /**
     * 4. PERFIL COMPRADOR
     * Objetivo: não deixar nenhuma etapa travar. Cartões e fila seguem a exata ordem do trabalho dele.
     * Não mostrar: gráfico de cadastros por categoria e total geral de cotações.
     */
    private function resumoComprador(
        Usuario $user,
        ?int $empresaId,
        ?int $estabelecimentoId,
        array $janela
    ): array {
        // 1. Solicitações autorizadas sem cotação
        $solSemCotacaoQuery = $this->escopoTenant(SolicitacaoProduto::query(), $empresaId, $estabelecimentoId)
            ->where('status', 'autorizado')
            ->whereDoesntHave('cotacoes', fn ($q) => $q->where('status', '!=', 'cancelado'))
            ->whereDoesntHave('cotacoesSelecionadas', fn ($q) => $q->where('cotacao.status', '!=', 'cancelado'))
            ->whereNotExists(function ($q): void {
                $q->select(DB::raw(1))
                    ->from('ordem_compra')
                    ->whereColumn('ordem_compra.solicitacao_produto_id', 'solicitacao_produto.id')
                    ->whereNull('ordem_compra.deletado_em')
                    ->where('ordem_compra.status', '!=', 'cancelado');
            });

        $solSemCotacao = (clone $solSemCotacaoQuery)
            ->with(['departamentoSolicitante', 'usuarioSolicitante', 'itens'])
            ->orderBy('data_autorizacao', 'asc')
            ->limit(4)
            ->get();
        $qtdSolSemCotacao = (clone $solSemCotacaoQuery)->count();

        // 2, 3, 4. Cotações abertas, prontas para comparar e com prazo vencido ou vencendo
        $cotacoesAtivas = $this->escopoTenant(Cotacao::query(), $empresaId, $estabelecimentoId)
            ->with(['fornecedores', 'itens.propostas', 'compradorResponsavel'])
            ->whereIn('status', ['aberto', 'fechado'])
            ->orderBy('data_encerramento', 'asc')
            ->get();

        $cotacoesAbertas = $cotacoesAtivas->where('status', 'aberto');
        $qtdCotacoesAbertas = $cotacoesAbertas->count();

        $prontasParaComparar = $cotacoesAtivas->filter(function (Cotacao $c): bool {
            $ativos = $c->fornecedores->whereNotIn('status_convite', ['cancelado', 'revogado']);
            $respondidos = $ativos->where('status_convite', 'respondido')->count();
            $prazoVencido = $c->data_encerramento && Carbon::parse($c->data_encerramento)->isPast();

            return $respondidos >= 2 || ($respondidos >= 1 && ($c->status === 'fechado' || $prazoVencido || $respondidos === $ativos->count()));
        });

        $cotacoesVencendo = $cotacoesAbertas->filter(function (Cotacao $c): bool {
            if (! $c->data_encerramento) {
                return false;
            }
            $horas = now()->diffInHours(Carbon::parse($c->data_encerramento), false);

            return $horas <= 48;
        });

        // 5, 6, 7. Ordens autorizadas aguardando envio, enviadas aguardando aceite, e recusadas
        $baseOc = fn () => $this->escopoTenant(OrdemCompra::query(), $empresaId, $estabelecimentoId);

        $ordensAutorizadasQuery = (clone $baseOc())->where('status', 'autorizado')->orderBy('data_autorizacao', 'asc');
        $qtdOrdensAutorizadas = (clone $ordensAutorizadasQuery)->count();

        $ordensEnviadasSemAceiteQuery = (clone $baseOc())->where('status', 'enviado')->where('aceite_fornecedor', false)->orderBy('data_envio', 'asc');
        $qtdOrdensEnviadasSemAceite = (clone $ordensEnviadasSemAceiteQuery)->count();

        $ordensRecusadasQuery = (clone $baseOc())->where('status', 'cancelado')->orderByDesc('modificado_em');
        $qtdOrdensRecusadas = (clone $ordensRecusadasQuery)->count();

        // Fila na mesma ordem dos cartões (de 5 a 10 itens)
        $fila = collect();

        foreach ($solSemCotacao->take(3) as $sol) {
            $ref = $sol->data_autorizacao ?? $sol->criado_em;
            $dias = $this->diasParadoDesde($ref);
            $fila->push([
                'id' => $sol->codigo,
                'codigo' => $sol->codigo,
                'tipo' => '1. Solicitação Autorizada',
                'operacao' => 'Aguardando abertura de cotação',
                'contraparte' => ($sol->departamentoSolicitante?->nome ?? 'Setor').' • '.($sol->usuarioSolicitante?->nome ?? ''),
                'valor' => $sol->itens->count().' item(ns)',
                'valorNumerico' => null,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $ref),
                'responsavel' => $user->nome,
                'status' => 'Autorizada s/ Cotação',
                'variant' => 'warning',
                'rota' => '/solicitacoes?open='.$sol->id,
                'documentoTipo' => 'solicitacao',
                'documentoId' => (int) $sol->id,
            ]);
        }

        foreach ($prontasParaComparar->take(2) as $cot) {
            $ativos = $cot->fornecedores->whereNotIn('status_convite', ['cancelado', 'revogado'])->count();
            $resp = $cot->fornecedores->where('status_convite', 'respondido')->count();
            $ref = $cot->data_abertura ?? $cot->criado_em;
            $dias = $this->diasParadoDesde($ref);
            $fila->push([
                'id' => $cot->codigo,
                'codigo' => $cot->codigo,
                'tipo' => '2. Propostas p/ Comparar',
                'operacao' => "{$resp} de {$ativos} fornecedor(es) responderam",
                'contraparte' => $cot->itens->count().' item(ns) cotado(s)',
                'valor' => "{$resp} proposta(s)",
                'valorNumerico' => null,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $ref),
                'responsavel' => $cot->compradorResponsavel?->nome ?? $user->nome,
                'status' => 'Pronta p/ Comparar',
                'variant' => 'info',
                'rota' => '/cotacoes?comparar='.$cot->id,
                'documentoTipo' => 'cotacao',
                'documentoId' => (int) $cot->id,
            ]);
        }

        foreach ($cotacoesVencendo->diff($prontasParaComparar)->take(2) as $cot) {
            $ativos = $cot->fornecedores->whereNotIn('status_convite', ['cancelado', 'revogado'])->count();
            $resp = $cot->fornecedores->where('status_convite', 'respondido')->count();
            $dias = $this->diasParadoDesde($cot->data_abertura ?? $cot->criado_em);
            $fila->push([
                'id' => $cot->codigo,
                'codigo' => $cot->codigo,
                'tipo' => '3. Cotação Vencendo',
                'operacao' => 'Encerra em '.Carbon::parse($cot->data_encerramento)->format('d/m/Y'),
                'contraparte' => "Convites: {$resp} de {$ativos} respondidos",
                'valor' => $cot->itens->count().' item(ns)',
                'valorNumerico' => null,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $cot->data_abertura),
                'responsavel' => $cot->compradorResponsavel?->nome ?? $user->nome,
                'status' => 'Prazo Vencendo',
                'variant' => 'warning',
                'rota' => '/cotacoes?open='.$cot->id,
                'documentoTipo' => 'cotacao',
                'documentoId' => (int) $cot->id,
            ]);
        }

        foreach ((clone $ordensAutorizadasQuery)->with(['fornecedor', 'compradorResponsavel'])->limit(2)->get() as $oc) {
            $ref = $oc->data_autorizacao ?? $oc->criado_em;
            $dias = $this->diasParadoDesde($ref);
            $fila->push([
                'id' => $oc->codigo,
                'codigo' => $oc->codigo,
                'tipo' => '4. Ordem Autorizada',
                'operacao' => 'Aguardando envio ao fornecedor',
                'contraparte' => $oc->fornecedor?->razao_social ?? 'Fornecedor',
                'valor' => $this->formatBRL((float) $oc->valor_total),
                'valorNumerico' => (float) $oc->valor_total,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $ref),
                'responsavel' => $oc->compradorResponsavel?->nome ?? $user->nome,
                'status' => 'Aguardando Envio',
                'variant' => 'info',
                'rota' => '/ordens-compra?open='.$oc->id,
                'documentoTipo' => 'ordem',
                'documentoId' => (int) $oc->id,
            ]);
        }

        foreach ((clone $ordensEnviadasSemAceiteQuery)->with(['fornecedor', 'compradorResponsavel'])->limit(2)->get() as $oc) {
            $ref = $oc->data_envio ?? $oc->criado_em;
            $dias = $this->diasParadoDesde($ref);
            $fila->push([
                'id' => $oc->codigo,
                'codigo' => $oc->codigo,
                'tipo' => '5. Ordem Enviada',
                'operacao' => 'Aguardando aceite do fornecedor',
                'contraparte' => $oc->fornecedor?->razao_social ?? 'Fornecedor',
                'valor' => $this->formatBRL((float) $oc->valor_total),
                'valorNumerico' => (float) $oc->valor_total,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $ref),
                'responsavel' => $oc->compradorResponsavel?->nome ?? $user->nome,
                'status' => 'Aguardando Aceite',
                'variant' => 'warning',
                'rota' => '/ordens-compra?open='.$oc->id,
                'documentoTipo' => 'ordem',
                'documentoId' => (int) $oc->id,
            ]);
        }

        $primeiraProntaComparar = $prontasParaComparar->first();
        $rotaComparar = $primeiraProntaComparar
            ? '/cotacoes?comparar='.$primeiraProntaComparar->id
            : '/cotacoes?status=aberta';

        $totalEtapas = max(1, $qtdSolSemCotacao + $qtdCotacoesAbertas + $prontasParaComparar->count() + $qtdOrdensAutorizadas + $qtdOrdensEnviadasSemAceite);

        return [
            'perfil' => 'comprador',
            'tituloPerfil' => 'Mesa Operacional de Compras',
            'periodo' => $janela['key'],
            'periodoLabel' => $janela['label'],
            'acaoPrimaria' => [
                'label' => 'Solicitações autorizadas',
                'rota' => '/solicitacoes?status=autorizado',
            ],
            'atalhos' => [
                ['label' => 'Cotações', 'rota' => '/cotacoes'],
                ['label' => 'Ordens de Compra', 'rota' => '/ordens-compra'],
            ],
            'widgets' => [
                $this->cartaoQuantidade('comp_sol_sem_cotacao', 'Solicitações autorizadas sem cotação', $qtdSolSemCotacao, '/solicitacoes?status=autorizado', 'Prontas para iniciar cotação', 'Iniciar cotação', 'warning'),
                $this->cartaoQuantidade('comp_cot_abertas', 'Cotações abertas', $qtdCotacoesAbertas, '/cotacoes?status=aberta', 'Recebendo propostas de fornecedores', 'Em andamento', 'neutral'),
                $this->cartaoQuantidade('comp_cot_comparar', 'Propostas prontas para comparar', $prontasParaComparar->count(), $rotaComparar, 'Cotações aptas para mapa comparativo', 'Prontas p/ comparar', 'up'),
                $this->cartaoQuantidade('comp_cot_vencendo', 'Cotações com prazo vencido ou vencendo', $cotacoesVencendo->count(), '/cotacoes?status=aberta', 'Encerramento em até 48h ou já vencido', 'Verificar prazo', 'warning'),
                $this->cartaoQuantidade('comp_oc_aguardando_envio', 'Ordens autorizadas, aguardando envio', $qtdOrdensAutorizadas, '/ordens-compra?status=autorizado', 'Liberadas pela gerência de compras', 'Enviar ao fornecedor', 'warning'),
                $this->cartaoQuantidade('comp_oc_aguardando_aceite', 'Ordens enviadas, aguardando aceite', $qtdOrdensEnviadasSemAceite, '/ordens-compra?status=enviado', 'Pendentes de confirmação do fornecedor', 'Cobrar aceite', 'neutral'),
                $this->cartaoQuantidade('comp_oc_recusadas', 'Ordens recusadas pelo fornecedor', $qtdOrdensRecusadas, '/ordens-compra?status=cancelado', 'Recusadas ou canceladas após emissão', 'Verificar motivo', 'neutral'),
            ],
            'filaTitulo' => 'Itens que Exigem Ação (Na Ordem do Fluxo de Compras)',
            'filaVerTodosRota' => '/solicitacoes?status=autorizado',
            'filaVazia' => [
                'titulo' => 'Em dia — nenhuma etapa travada na carteira de compras',
                'descricao' => 'Todas as solicitações autorizadas já estão em cotação ou com ordem encaminhada.',
                'acaoLabel' => 'Solicitações autorizadas',
                'acaoRota' => '/solicitacoes?status=autorizado',
            ],
            'acoesImediatas' => $fila->take(8)->values()->all(),
            'pipeline' => [],
            'categoriasTitulo' => 'Distribuição da Carteira Ativa por Etapa',
            'categorias' => [
                ['label' => 'Solicitações s/ Cotação', 'pct' => (int) round(($qtdSolSemCotacao / $totalEtapas) * 100), 'valorTexto' => (string) $qtdSolSemCotacao],
                ['label' => 'Cotações Abertas', 'pct' => (int) round(($qtdCotacoesAbertas / $totalEtapas) * 100), 'valorTexto' => (string) $qtdCotacoesAbertas],
                ['label' => 'Prontas p/ Comparar', 'pct' => (int) round(($prontasParaComparar->count() / $totalEtapas) * 100), 'valorTexto' => (string) $prontasParaComparar->count()],
                ['label' => 'OCs Aguardando Envio', 'pct' => (int) round(($qtdOrdensAutorizadas / $totalEtapas) * 100), 'valorTexto' => (string) $qtdOrdensAutorizadas],
                ['label' => 'OCs Aguardando Aceite', 'pct' => (int) round(($qtdOrdensEnviadasSemAceite / $totalEtapas) * 100), 'valorTexto' => (string) $qtdOrdensEnviadasSemAceite],
            ],
            'painelSecundario' => null,
            'alertas' => [],
        ];
    }

    /**
     * 5. PERFIL CONTABILIDADE
     * Objetivo: receber, conferir e lançar as notas.
     * Não mostrar: nada de solicitações ou cotações, só o que alimenta a nota.
     */
    private function resumoContabilidade(
        Usuario $user,
        ?int $empresaId,
        ?int $estabelecimentoId,
        array $janela
    ): array {
        $baseNf = fn () => $this->escopoTenant(NotaFiscal::query(), $empresaId, $estabelecimentoId);
        $baseOc = fn () => $this->escopoTenant(OrdemCompra::query(), $empresaId, $estabelecimentoId);

        $notasAtivas = (clone $baseNf())
            ->with(['fornecedor', 'usuarioResponsavel', 'ordensCompra.itens', 'itens'])
            ->where('status', '!=', 'cancelada')
            ->orderBy('criado_em', 'asc')
            ->get();

        // Notas não lançadas (nenhum item vinculado a ordem_compra_item_id) vs Em conferência (parcialmente vinculadas)
        $notasPendentes = $notasAtivas->where('status', 'nao_lancada');
        $notasEmConferencia = $notasPendentes->filter(function (NotaFiscal $nf): bool {
            $itens = $nf->itens;
            $vinculados = $itens->whereNotNull('ordem_compra_item_id')->count();

            return $itens->isNotEmpty() && $vinculados > 0 && $vinculados < $itens->count();
        });
        $notasNaoLancadasPuras = $notasPendentes->diff($notasEmConferencia);

        $notasComDivergencia = $notasAtivas->filter(
            fn (NotaFiscal $nf) => count($nf->calcularDivergenciasContraOrdens()) > 0
        );

        $ordensAguardandoNfQuery = (clone $baseOc())
            ->with(['fornecedor', 'compradorResponsavel', 'itens', 'notasFiscais.itens'])
            ->whereIn('status', ['autorizado', 'enviado', 'parcialmente_atendido'])
            ->orderByRaw('COALESCE(data_envio, data_autorizacao, data_emissao, criado_em) ASC');
        $qtdOrdensAguardandoNf = (clone $ordensAguardandoNfQuery)->count();

        $lancadasPeriodoQuery = (clone $baseNf())
            ->where('status', 'lancada')
            ->whereBetween(DB::raw('COALESCE(data_entrada, data_emissao, criado_em)'), [$janela['start'], $janela['end']]);
        $qtdLancadasPeriodo = (clone $lancadasPeriodoQuery)->count();
        $valorLancadoPeriodo = (float) (clone $lancadasPeriodoQuery)->sum('valor_total');

        $fila = collect();

        foreach ($notasPendentes->sortByDesc(fn (NotaFiscal $nf) => count($nf->calcularDivergenciasContraOrdens()))->take(5) as $nf) {
            $divs = $nf->calcularDivergenciasContraOrdens();
            $ref = $nf->data_entrada ?? $nf->data_emissao ?? $nf->criado_em;
            $dias = $this->diasParadoDesde($ref);
            $numeroFormatado = 'NF '.str_pad((string) $nf->numero, 6, '0', STR_PAD_LEFT);
            $ocsVinculadas = $nf->ordensCompra->pluck('codigo')->implode(', ');

            $fila->push([
                'id' => $numeroFormatado,
                'codigo' => $numeroFormatado,
                'tipo' => count($divs) > 0 ? 'NF-e com Divergência' : 'NF-e Pendente',
                'operacao' => count($divs) > 0
                    ? $divs[0]
                    : ($ocsVinculadas ? "Ordem vinculada: {$ocsVinculadas}" : 'Sem ordem vinculada'),
                'contraparte' => $nf->fornecedor?->razao_social ?? 'Fornecedor',
                'valor' => $this->formatBRL((float) $nf->valor_total),
                'valorNumerico' => (float) $nf->valor_total,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $ref),
                'responsavel' => $nf->usuarioResponsavel?->nome ?? $user->nome,
                'status' => count($divs) > 0 ? 'Com Divergência' : ($notasEmConferencia->contains('id', $nf->id) ? 'Em Conferência' : 'Não Lançada'),
                'variant' => count($divs) > 0 ? 'error' : 'warning',
                'rota' => '/notas-fiscais?open='.$nf->id,
                'documentoTipo' => 'nota',
                'documentoId' => (int) $nf->id,
            ]);
        }

        foreach ((clone $ordensAguardandoNfQuery)->limit(4)->get() as $oc) {
            $ref = $oc->data_envio ?? $oc->data_autorizacao ?? $oc->data_emissao ?? $oc->criado_em;
            $dias = $this->diasParadoDesde($ref);
            $fila->push([
                'id' => $oc->codigo,
                'codigo' => $oc->codigo,
                'tipo' => 'Ordem sem Nota',
                'operacao' => $oc->status === 'parcialmente_atendido' ? 'Recebimento parcial (aguardando NF complementar)' : 'Ordem emitida aguardando NF-e',
                'contraparte' => $oc->fornecedor?->razao_social ?? 'Fornecedor',
                'valor' => $this->formatBRL((float) $oc->valor_total),
                'valorNumerico' => (float) $oc->valor_total,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $ref),
                'responsavel' => $oc->compradorResponsavel?->nome ?? 'Recebimento',
                'status' => 'Aguardando NF-e',
                'variant' => 'info',
                'rota' => '/ordens-compra?open='.$oc->id,
                'documentoTipo' => 'ordem',
                'documentoId' => (int) $oc->id,
            ]);
        }

        $somaFiscal = max(1, $notasNaoLancadasPuras->count() + $notasEmConferencia->count() + $notasComDivergencia->count() + $qtdOrdensAguardandoNf + $qtdLancadasPeriodo);

        return [
            'perfil' => 'contabilidade',
            'tituloPerfil' => 'Conferência e Escrituração Fiscal',
            'periodo' => $janela['key'],
            'periodoLabel' => $janela['label'],
            'acaoPrimaria' => [
                'label' => 'Importar NF-e (XML)',
                'rota' => '/notas-fiscais/importar',
            ],
            'atalhos' => [
                ['label' => 'Notas de Entrada', 'rota' => '/notas-fiscais'],
                ['label' => 'Ordens de Compra', 'rota' => '/ordens-compra'],
            ],
            'widgets' => [
                $this->cartaoQuantidade('nf_nao_lancadas', 'Notas não lançadas', $notasNaoLancadasPuras->count(), '/notas-fiscais?status=nao_lancada', 'Importadas aguardando início da conferência', 'Aguardando lançamento', 'warning'),
                $this->cartaoQuantidade('nf_em_conferencia', 'Notas em conferência', $notasEmConferencia->count(), '/notas-fiscais?status=conferencia', 'Com conciliação de itens iniciada', 'Em conferência', 'neutral'),
                $this->cartaoQuantidade('nf_com_divergencia', 'Notas com divergência contra a ordem', $notasComDivergencia->count(), '/notas-fiscais?status=divergencia', 'Diferença de valor, quantidade ou fornecedor vs OC', 'Revisar divergência', 'down'),
                $this->cartaoQuantidade('oc_aguardando_nf', 'Ordens aguardando nota fiscal', $qtdOrdensAguardandoNf, '/ordens-compra?status=aguardando_nf', 'Pedidos autorizados/enviados ainda sem nota', 'Aguardando NF-e', 'neutral'),
                $this->cartaoQuantidade(
                    'nf_lancadas_periodo',
                    'Notas lançadas ('.$janela['label'].')',
                    $qtdLancadasPeriodo,
                    '/notas-fiscais?status=lancada',
                    $qtdLancadasPeriodo > 0 ? 'Total escriturado: '.$this->formatBRL($valorLancadoPeriodo) : 'Nenhuma nota lançada no período',
                    'Escrituradas',
                    'up'
                ),
            ],
            'filaTitulo' => 'Notas Pendentes e Ordens Aguardando Nota Fiscal',
            'filaVerTodosRota' => '/notas-fiscais',
            'filaVazia' => [
                'titulo' => 'Em dia — nenhuma nota pendente de lançamento',
                'descricao' => 'Importe um arquivo XML de NF-e para iniciar a conferência contra a ordem de compra.',
                'acaoLabel' => 'Importar NF-e (XML)',
                'acaoRota' => '/notas-fiscais/importar',
            ],
            'acoesImediatas' => $fila->take(8)->values()->all(),
            'pipeline' => [],
            'categoriasTitulo' => 'Resumo Fiscal por Situação',
            'categorias' => [
                ['label' => 'Notas Não Lançadas', 'pct' => (int) round(($notasNaoLancadasPuras->count() / $somaFiscal) * 100), 'valorTexto' => (string) $notasNaoLancadasPuras->count()],
                ['label' => 'Notas em Conferência', 'pct' => (int) round(($notasEmConferencia->count() / $somaFiscal) * 100), 'valorTexto' => (string) $notasEmConferencia->count()],
                ['label' => 'Com Divergência vs OC', 'pct' => (int) round(($notasComDivergencia->count() / $somaFiscal) * 100), 'valorTexto' => (string) $notasComDivergencia->count()],
                ['label' => 'Ordens Aguardando NF', 'pct' => (int) round(($qtdOrdensAguardandoNf / $somaFiscal) * 100), 'valorTexto' => (string) $qtdOrdensAguardandoNf],
                ['label' => 'Lançadas ('.$janela['label'].')', 'pct' => (int) round(($qtdLancadasPeriodo / $somaFiscal) * 100), 'valorTexto' => (string) $qtdLancadasPeriodo],
            ],
            'painelSecundario' => null,
            'alertas' => [],
        ];
    }

    /**
     * 6. PERFIL CADASTRADOR
     * Objetivo: manter a base completa, porque ela alimenta cotação e nota.
     */
    private function resumoCadastrador(
        Usuario $user,
        ?int $empresaId,
        ?int $estabelecimentoId,
        array $janela
    ): array {
        $fornQuery = Fornecedor::query()->when($empresaId !== null, fn ($q) => $q->where('empresa_id', $empresaId));
        $prodQuery = Produto::query()->when($empresaId !== null, fn ($q) => $q->where('empresa_id', $empresaId));
        $catQuery = Categoria::query()->when($empresaId !== null, fn ($q) => $q->where(fn ($sq) => $sq->where('empresa_id', $empresaId)->orWhereNull('empresa_id')));
        $depQuery = Departamento::query()->when($empresaId !== null, fn ($q) => $q->where('empresa_id', $empresaId));

        $prodSemCat = (clone $prodQuery)->where('status', true)->where(fn ($q) => $q->whereNull('categoria_id')->orWhereDoesntHave('categoria'))->orderBy('criado_em', 'asc')->get();
        $fornSemCat = (clone $fornQuery)->where('status', true)->whereDoesntHave('categorias')->orderBy('criado_em', 'asc')->get();
        $prodSemFiscal = (clone $prodQuery)->where('status', true)->whereDoesntHave('fiscal')->orderBy('criado_em', 'asc')->get();
        $prodSemUnidade = (clone $prodQuery)->where('status', true)->whereDoesntHave('unidades', fn ($q) => $q->where('principal', true))->orderBy('criado_em', 'asc')->get();
        $fornIncompleto = (clone $fornQuery)->where('status', true)->where(function ($q): void {
            $q->whereDoesntHave('enderecos')
                ->orWhereNull('email')
                ->orWhere('email', '');
        })->orderBy('criado_em', 'asc')->get();

        $totalInativos = (clone $fornQuery)->where('status', false)->count()
            + (clone $prodQuery)->where('status', false)->count()
            + (clone $catQuery)->where('status', false)->count()
            + (clone $depQuery)->where('status', false)->count();

        $fila = collect();

        foreach ($prodSemCat->take(2) as $p) {
            $dias = $this->diasParadoDesde($p->criado_em);
            $fila->push([
                'id' => $p->codigo,
                'codigo' => $p->codigo,
                'tipo' => 'Produto sem Categoria',
                'operacao' => 'Vincular categoria ao produto',
                'contraparte' => $p->nome,
                'valor' => 'Catálogo',
                'valorNumerico' => null,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $p->criado_em),
                'responsavel' => $user->nome,
                'status' => 'Sem Categoria',
                'variant' => 'warning',
                'rota' => '/cadastros/produtos?open='.$p->id,
                'documentoTipo' => 'produto',
                'documentoId' => (int) $p->id,
            ]);
        }

        foreach ($fornSemCat->take(3) as $f) {
            $dias = $this->diasParadoDesde($f->criado_em);
            $fila->push([
                'id' => $f->codigo,
                'codigo' => $f->codigo,
                'tipo' => 'Fornecedor sem Categoria',
                'operacao' => 'Vincular categoria de fornecimento',
                'contraparte' => $f->razao_social,
                'valor' => $f->cnpj ?: ($f->cpf ?: '—'),
                'valorNumerico' => null,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $f->criado_em),
                'responsavel' => $user->nome,
                'status' => 'Sem Categoria',
                'variant' => 'warning',
                'rota' => '/cadastros/fornecedores?open='.$f->id,
                'documentoTipo' => 'fornecedor',
                'documentoId' => (int) $f->id,
            ]);
        }

        foreach ($prodSemFiscal->take(2) as $p) {
            $dias = $this->diasParadoDesde($p->criado_em);
            $fila->push([
                'id' => $p->codigo.'-FISC',
                'codigo' => $p->codigo,
                'tipo' => 'Produto sem Dados Fiscais',
                'operacao' => 'Preencher NCM, CFOP e CST',
                'contraparte' => $p->nome,
                'valor' => 'Fiscal pendente',
                'valorNumerico' => null,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $p->criado_em),
                'responsavel' => $user->nome,
                'status' => 'Sem Fiscal',
                'variant' => 'info',
                'rota' => '/cadastros/produtos?open='.$p->id,
                'documentoTipo' => 'produto',
                'documentoId' => (int) $p->id,
            ]);
        }

        foreach ($prodSemUnidade->take(2) as $p) {
            $dias = $this->diasParadoDesde($p->criado_em);
            $fila->push([
                'id' => $p->codigo.'-UM',
                'codigo' => $p->codigo,
                'tipo' => 'Produto sem Unidade Principal',
                'operacao' => 'Definir unidade principal do produto',
                'contraparte' => $p->nome,
                'valor' => 'Unidade pendente',
                'valorNumerico' => null,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $p->criado_em),
                'responsavel' => $user->nome,
                'status' => 'Sem Unidade',
                'variant' => 'info',
                'rota' => '/cadastros/produtos?open='.$p->id,
                'documentoTipo' => 'produto',
                'documentoId' => (int) $p->id,
            ]);
        }

        foreach ($fornIncompleto->diff($fornSemCat)->take(2) as $f) {
            $dias = $this->diasParadoDesde($f->criado_em);
            $fila->push([
                'id' => $f->codigo.'-INC',
                'codigo' => $f->codigo,
                'tipo' => 'Fornecedor Incompleto',
                'operacao' => 'Completar endereço ou e-mail para cotação',
                'contraparte' => $f->razao_social,
                'valor' => 'Cadastro incompleto',
                'valorNumerico' => null,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $f->criado_em),
                'responsavel' => $user->nome,
                'status' => 'Incompleto',
                'variant' => 'info',
                'rota' => '/cadastros/fornecedores?open='.$f->id,
                'documentoTipo' => 'fornecedor',
                'documentoId' => (int) $f->id,
            ]);
        }

        $somaPendencias = max(1, $prodSemCat->count() + $fornSemCat->count() + $prodSemFiscal->count() + $prodSemUnidade->count() + $fornIncompleto->count());

        return [
            'perfil' => 'cadastrador',
            'tituloPerfil' => 'Manutenção e Qualidade de Cadastros',
            'periodo' => $janela['key'],
            'periodoLabel' => $janela['label'],
            'acaoPrimaria' => [
                'label' => 'Novo produto',
                'rota' => '/cadastros/produtos?novo=1',
            ],
            'atalhos' => [
                ['label' => 'Novo fornecedor', 'rota' => '/cadastros/fornecedores?novo=1'],
                ['label' => 'Nova categoria', 'rota' => '/cadastros/categorias?novo=1'],
                ['label' => 'Novo departamento', 'rota' => '/cadastros/departamentos?novo=1'],
            ],
            'widgets' => [
                $this->cartaoQuantidade('cad_prod_sem_cat', 'Produtos sem categoria', $prodSemCat->count(), '/cadastros/produtos?pendencia=sem_categoria', 'Produtos ativos sem classificação', 'Classificar produtos', 'warning'),
                $this->cartaoQuantidade('cad_forn_sem_cat', 'Fornecedores sem categoria', $fornSemCat->count(), '/cadastros/fornecedores?pendencia=sem_categoria', 'Fornecedores ativos sem segmento vinculado', 'Vincular categoria', 'warning'),
                $this->cartaoQuantidade('cad_prod_sem_fiscal', 'Produtos sem dados fiscais', $prodSemFiscal->count(), '/cadastros/produtos?pendencia=sem_fiscal', 'NCM, CFOP ou CST pendentes de preenchimento', 'Completar fiscal', 'warning'),
                $this->cartaoQuantidade('cad_prod_sem_um', 'Produtos sem unidade principal', $prodSemUnidade->count(), '/cadastros/produtos?pendencia=sem_unidade', 'Itens sem unidade padrão de medida', 'Definir unidade', 'warning'),
                $this->cartaoQuantidade('cad_forn_incompleto', 'Fornecedores com cadastro incompleto', $fornIncompleto->count(), '/cadastros/fornecedores?pendencia=incompleto', 'Sem endereço cadastrado ou sem e-mail para convite', 'Completar dados', 'warning'),
                $this->cartaoQuantidade('cad_inativos', 'Registros inativos', $totalInativos, '/cadastros/fornecedores?status=inativo', 'Cadastros inativados no catálogo mestre', 'Inativos', 'neutral'),
            ],
            'filaTitulo' => 'Cadastros Incompletos para Correção Direta',
            'filaVerTodosRota' => '/cadastros/produtos',
            'filaVazia' => [
                'titulo' => 'Em dia — todos os cadastros estão completos',
                'descricao' => 'Produtos e fornecedores ativos possuem categoria, unidade principal, endereço e dados fiscais.',
                'acaoLabel' => 'Novo produto',
                'acaoRota' => '/cadastros/produtos?novo=1',
            ],
            'acoesImediatas' => $fila->take(8)->values()->all(),
            'pipeline' => [],
            'categoriasTitulo' => 'Pendências Cadastrais por Tipo',
            'categorias' => [
                ['label' => 'Produtos s/ Categoria', 'pct' => (int) round(($prodSemCat->count() / $somaPendencias) * 100), 'valorTexto' => (string) $prodSemCat->count()],
                ['label' => 'Fornecedores s/ Categoria', 'pct' => (int) round(($fornSemCat->count() / $somaPendencias) * 100), 'valorTexto' => (string) $fornSemCat->count()],
                ['label' => 'Produtos s/ Dados Fiscais', 'pct' => (int) round(($prodSemFiscal->count() / $somaPendencias) * 100), 'valorTexto' => (string) $prodSemFiscal->count()],
                ['label' => 'Produtos s/ Unidade Principal', 'pct' => (int) round(($prodSemUnidade->count() / $somaPendencias) * 100), 'valorTexto' => (string) $prodSemUnidade->count()],
                ['label' => 'Fornecedores Incompletos', 'pct' => (int) round(($fornIncompleto->count() / $somaPendencias) * 100), 'valorTexto' => (string) $fornIncompleto->count()],
            ],
            'painelSecundario' => null,
            'alertas' => [],
        ];
    }

    /**
     * 7. PERFIL ADMINISTRADOR DA EMPRESA
     * Objetivo: ver quantos itens estão em cada etapa do processo e onde acumulam.
     * Observação: ele acompanha o processo, não decide por ninguém dentro da home.
     */
    private function resumoAdmin(
        Usuario $user,
        ?int $empresaId,
        ?int $estabelecimentoId,
        array $janela
    ): array {
        $baseSol = fn () => $this->escopoTenant(SolicitacaoProduto::query(), $empresaId, $estabelecimentoId);
        $baseCot = fn () => $this->escopoTenant(Cotacao::query(), $empresaId, $estabelecimentoId);
        $baseOc = fn () => $this->escopoTenant(OrdemCompra::query(), $empresaId, $estabelecimentoId);
        $baseNf = fn () => $this->escopoTenant(NotaFiscal::query(), $empresaId, $estabelecimentoId);

        // 1. Solicitações abertas, autorizadas e em cotação
        $solAbertas = (clone $baseSol())->where('status', 'aberto')->count();
        $solAutorizadas = (clone $baseSol())->where('status', 'autorizado')->count();
        $solEmCotacao = (clone $baseSol())->where('status', 'em_cotacao')->count();
        $solAtivasTotal = $solAbertas + $solAutorizadas + $solEmCotacao;

        // 2. Cotações abertas
        $cotAbertas = (clone $baseCot())->where('status', 'aberto')->count();

        // 3. Ordens aguardando autorização, autorizadas e enviadas
        $ocAguardandoAut = (clone $baseOc())->where('status', 'aberto')->count();
        $ocAutorizadas = (clone $baseOc())->where('status', 'autorizado')->count();
        $ocEnviadas = (clone $baseOc())->where('status', 'enviado')->count();
        $ocEmAndamentoTotal = $ocAguardandoAut + $ocAutorizadas + $ocEnviadas;
        $valorOcEmAndamento = (float) (clone $baseOc())->whereIn('status', ['aberto', 'autorizado', 'enviado'])->sum('valor_total');

        // 4. Notas não lançadas
        $nfNaoLancadas = (clone $baseNf())->where('status', 'nao_lancada')->count();

        // 5. Governança: Departamentos sem gerente
        $departamentosSemGerente = Departamento::query()
            ->when($empresaId !== null, fn ($q) => $q->where('empresa_id', $empresaId))
            ->where('status', true)
            ->whereNotExists(function ($q): void {
                $q->select(DB::raw(1))
                    ->from('usuario')
                    ->whereColumn('usuario.departamento_id', 'departamento.id')
                    ->where('usuario.perfil', 'gerente')
                    ->where('usuario.status', true)
                    ->whereNull('usuario.deletado_em');
            })
            ->count();

        // 6. Governança: Usuários inativos ou sem departamento
        $usuariosInativosOuSemDepto = Usuario::query()
            ->when($empresaId !== null, fn ($q) => $q->where('empresa_id', $empresaId))
            ->where(function ($q): void {
                $q->where('status', false)->orWhereNull('departamento_id');
            })
            ->count();

        // Fila: os itens parados há mais tempo em qualquer etapa (sem botões de decisão na home)
        $gargalos = collect();

        foreach ((clone $baseSol())->with(['departamentoSolicitante', 'usuarioSolicitante', 'itens'])->whereIn('status', ['aberto', 'autorizado', 'em_cotacao'])->orderBy('criado_em', 'asc')->limit(4)->get() as $s) {
            $dias = $this->diasParadoDesde($s->criado_em);
            $gargalos->push([
                'id' => $s->codigo,
                'codigo' => $s->codigo,
                'tipo' => 'Solicitação',
                'operacao' => 'Status: '.ucfirst(str_replace('_', ' ', $s->status)),
                'contraparte' => ($s->departamentoSolicitante?->nome ?? 'Setor').' • '.($s->usuarioSolicitante?->nome ?? ''),
                'valor' => $s->itens->count().' item(ns)',
                'valorNumerico' => null,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $s->criado_em),
                'responsavel' => $s->status === 'aberto'
                    ? $this->nomeGerenteDepartamento($empresaId, $s->departamento_solicitante_id)
                    : 'Compras',
                'status' => $s->status === 'aberto' ? 'Aguardando Gerente' : ($s->status === 'autorizado' ? 'Autorizada' : 'Em Cotação'),
                'variant' => $dias >= 2 ? 'warning' : 'info',
                'rota' => '/solicitacoes?open='.$s->id,
                'documentoTipo' => 'solicitacao',
                'documentoId' => (int) $s->id,
            ]);
        }

        foreach ((clone $baseCot())->with(['compradorResponsavel', 'fornecedores', 'itens'])->where('status', 'aberto')->orderBy('data_abertura', 'asc')->limit(3)->get() as $c) {
            $ref = $c->data_abertura ?? $c->criado_em;
            $dias = $this->diasParadoDesde($ref);
            $resp = $c->fornecedores->where('status_convite', 'respondido')->count();
            $tot = $c->fornecedores->whereNotIn('status_convite', ['cancelado', 'revogado'])->count();
            $gargalos->push([
                'id' => $c->codigo,
                'codigo' => $c->codigo,
                'tipo' => 'Cotação Aberta',
                'operacao' => "Propostas: {$resp} de {$tot} respondidas",
                'contraparte' => $c->itens->count().' item(ns)',
                'valor' => "{$resp} proposta(s)",
                'valorNumerico' => null,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $ref),
                'responsavel' => $c->compradorResponsavel?->nome ?? 'Compras',
                'status' => 'Em Cotação',
                'variant' => 'info',
                'rota' => '/cotacoes?open='.$c->id,
                'documentoTipo' => 'cotacao',
                'documentoId' => (int) $c->id,
            ]);
        }

        foreach ((clone $baseOc())->with(['fornecedor', 'compradorResponsavel'])->whereIn('status', ['aberto', 'autorizado', 'enviado'])->orderBy('criado_em', 'asc')->limit(4)->get() as $oc) {
            $ref = $oc->data_emissao ?? $oc->criado_em;
            $dias = $this->diasParadoDesde($ref);
            $gargalos->push([
                'id' => $oc->codigo,
                'codigo' => $oc->codigo,
                'tipo' => 'Ordem de Compra',
                'operacao' => $this->rotuloStatusOrdem((string) $oc->status),
                'contraparte' => $oc->fornecedor?->razao_social ?? 'Fornecedor',
                'valor' => $this->formatBRL((float) $oc->valor_total),
                'valorNumerico' => (float) $oc->valor_total,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $ref),
                'responsavel' => $oc->status === 'aberto'
                    ? $this->nomeGerenteCompras($empresaId)
                    : ($oc->compradorResponsavel?->nome ?? 'Compras'),
                'status' => $this->rotuloStatusOrdem((string) $oc->status),
                'variant' => $oc->status === 'aberto' ? 'warning' : 'info',
                'rota' => '/ordens-compra?open='.$oc->id,
                'documentoTipo' => 'ordem',
                'documentoId' => (int) $oc->id,
            ]);
        }

        foreach ((clone $baseNf())->with(['fornecedor', 'usuarioResponsavel'])->where('status', 'nao_lancada')->orderBy('criado_em', 'asc')->limit(3)->get() as $nf) {
            $ref = $nf->data_entrada ?? $nf->criado_em;
            $dias = $this->diasParadoDesde($ref);
            $codNf = 'NF '.str_pad((string) $nf->numero, 6, '0', STR_PAD_LEFT);
            $gargalos->push([
                'id' => $codNf,
                'codigo' => $codNf,
                'tipo' => 'Nota Fiscal',
                'operacao' => 'Aguardando lançamento fiscal',
                'contraparte' => $nf->fornecedor?->razao_social ?? 'Fornecedor',
                'valor' => $this->formatBRL((float) $nf->valor_total),
                'valorNumerico' => (float) $nf->valor_total,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $ref),
                'responsavel' => $nf->usuarioResponsavel?->nome ?? 'Contabilidade',
                'status' => 'Não Lançada',
                'variant' => 'warning',
                'rota' => '/notas-fiscais?open='.$nf->id,
                'documentoTipo' => 'nota',
                'documentoId' => (int) $nf->id,
            ]);
        }

        $somaFunil = max(1, $solAtivasTotal + $cotAbertas + $ocEmAndamentoTotal + $nfNaoLancadas);

        return [
            'perfil' => 'administrador',
            'tituloPerfil' => 'Acompanhamento de Processos e Governança',
            'periodo' => $janela['key'],
            'periodoLabel' => $janela['label'],
            'acaoPrimaria' => [
                'label' => 'Usuários e Acessos',
                'rota' => '/cadastros/usuarios',
            ],
            'atalhos' => [
                ['label' => 'Usuários e Acessos', 'rota' => '/cadastros/usuarios'],
                ['label' => 'Departamentos', 'rota' => '/cadastros/departamentos'],
                ['label' => 'Autorizações de OC', 'rota' => '/ordens-compra/autorizacoes'],
            ],
            'widgets' => [
                $this->cartaoQuantidade(
                    'adm_solicitacoes_etapa',
                    'Solicitações em andamento',
                    $solAtivasTotal,
                    '/solicitacoes?status=em_andamento',
                    "{$solAbertas} aberta(s) • {$solAutorizadas} autorizada(s) • {$solEmCotacao} em cotação",
                    "{$solAbertas} aguardando gerente",
                    $solAbertas > 0 ? 'warning' : 'neutral'
                ),
                $this->cartaoQuantidade(
                    'adm_cotacoes_abertas',
                    'Cotações abertas',
                    $cotAbertas,
                    '/cotacoes?status=aberta',
                    'Processos de cotação em coleta de propostas',
                    'Em cotação',
                    'neutral'
                ),
                $this->cartaoQuantidade(
                    'adm_ordens_etapa',
                    'Ordens em andamento',
                    $ocEmAndamentoTotal,
                    '/ordens-compra?status=em_andamento',
                    "{$ocAguardandoAut} aguard. aut. • {$ocAutorizadas} aut. • {$ocEnviadas} enviada(s) ({$this->formatBRL($valorOcEmAndamento)})",
                    "{$ocAguardandoAut} aguardando autorização",
                    $ocAguardandoAut > 0 ? 'warning' : 'neutral'
                ),
                $this->cartaoQuantidade(
                    'adm_notas_nao_lancadas',
                    'Notas não lançadas',
                    $nfNaoLancadas,
                    '/notas-fiscais?status=nao_lancada',
                    'NF-es recebidas aguardando conferência e lançamento',
                    'Aguardando lançamento',
                    'warning'
                ),
                $this->cartaoQuantidade(
                    'adm_dep_sem_gerente',
                    'Departamentos sem gerente',
                    $departamentosSemGerente,
                    '/cadastros/departamentos',
                    'Departamentos ativos sem usuário gerente vinculado',
                    'Vincular gerente',
                    'warning'
                ),
                $this->cartaoQuantidade(
                    'adm_usuarios_gov',
                    'Usuários inativos ou sem departamento',
                    $usuariosInativosOuSemDepto,
                    '/cadastros/usuarios',
                    'Contas inativas ou sem vínculo departamental',
                    'Revisar acessos',
                    'neutral'
                ),
            ],
            'filaTitulo' => 'Itens Parados Há Mais Tempo por Etapa',
            'filaVerTodosRota' => '/ordens-compra',
            'filaVazia' => [
                'titulo' => 'Em dia — nenhum item acumulado nas etapas',
                'descricao' => 'Solicitações, cotações, ordens e notas fiscais estão fluindo sem acúmulo.',
                'acaoLabel' => 'Ver Ordens de Compra',
                'acaoRota' => '/ordens-compra',
            ],
            'acoesImediatas' => $gargalos->sortByDesc('diasParado')->take(8)->values()->all(),
            'pipeline' => [],
            'categoriasTitulo' => 'Acúmulo Atual por Etapa do Processo',
            'categorias' => [
                ['label' => 'Solicitações (Abertas / Aut. / Cotação)', 'pct' => (int) round(($solAtivasTotal / $somaFunil) * 100), 'valorTexto' => (string) $solAtivasTotal],
                ['label' => 'Cotações Abertas', 'pct' => (int) round(($cotAbertas / $somaFunil) * 100), 'valorTexto' => (string) $cotAbertas],
                ['label' => 'Ordens (Aguard. Aut. / Aut. / Enviadas)', 'pct' => (int) round(($ocEmAndamentoTotal / $somaFunil) * 100), 'valorTexto' => (string) $ocEmAndamentoTotal],
                ['label' => 'Notas Não Lançadas', 'pct' => (int) round(($nfNaoLancadas / $somaFunil) * 100), 'valorTexto' => (string) $nfNaoLancadas],
            ],
            'painelSecundario' => null,
            'alertas' => [],
        ];
    }

    /**
     * 8. PERFIL SUPERADMIN (PLATAFORMA)
     * Objetivo: gerir os clientes da plataforma, não as compras.
     */
    private function resumoSuperadmin(Usuario $user, array $janela): array
    {
        $clientes = ClienteSaas::with(['empresas.estabelecimentos'])->get();
        $clientesAtivos = $clientes->filter(fn (ClienteSaas $c) => ($c->status?->value ?? (string) $c->status) === 'ativo')->count();
        $clientesSuspensosOuInativos = $clientes->count() - $clientesAtivos;

        $empresas = Empresa::withCount([
            'estabelecimentos as estabelecimentos_ativos_count' => fn ($q) => $q->where('status', true),
        ])->get();
        $empresasAtivas = $empresas->where('status', true)->count();
        $estabelecimentosAtivos = Estabelecimento::where('status', true)->count();
        $usuariosAtivos = Usuario::where('status', true)->count();

        $fila = collect();
        $clientesComPendenciaCount = 0;

        foreach ($empresas as $emp) {
            $temAdminAtivo = Usuario::where('empresa_id', $emp->id)
                ->where('perfil', 'administrador')
                ->where('status', true)
                ->exists();
            $semUnidade = (int) $emp->estabelecimentos_ativos_count === 0;

            if ($semUnidade || ! $temAdminAtivo || ! $emp->status) {
                $clientesComPendenciaCount++;
                $dias = $this->diasParadoDesde($emp->criado_em);
                $problema = ! $emp->status
                    ? 'Empresa inativa na plataforma'
                    : ($semUnidade ? 'Sem estabelecimento ativo vinculado' : 'Sem usuário Administrador ativo');

                $fila->push([
                    'id' => 'EMP'.$emp->id,
                    'codigo' => 'EMP'.str_pad((string) $emp->id, 3, '0', STR_PAD_LEFT),
                    'tipo' => 'Onboarding Pendente',
                    'operacao' => $problema,
                    'contraparte' => $emp->razao_social,
                    'valor' => ((int) $emp->estabelecimentos_ativos_count).' estab.',
                    'valorNumerico' => null,
                    'diasParado' => $dias,
                    'tempoParadoTexto' => $this->textoDiasParado($dias, $emp->criado_em),
                    'responsavel' => $user->nome,
                    'status' => ! $emp->status ? 'Inativa' : 'Onboarding Pendente',
                    'variant' => 'warning',
                    'rota' => '/superadmin',
                    'documentoTipo' => 'empresa',
                    'documentoId' => (int) $emp->id,
                ]);
            }
        }

        foreach ($clientes as $cli) {
            $empIds = $cli->empresas->pluck('id');
            $qtdUsersCli = Usuario::where('status', true)
                ->where(function ($q) use ($cli, $empIds): void {
                    $q->where('cliente_saas_id', $cli->id);
                    if ($empIds->isNotEmpty()) {
                        $q->orWhereIn('empresa_id', $empIds);
                    }
                })->count();
            $maxUsers = max(1, (int) $cli->max_usuarios);
            $statusVal = $cli->status?->value ?? (string) $cli->status;
            $planoVal = $cli->plano?->value ?? (string) $cli->plano;
            $dias = $this->diasParadoDesde($cli->criado_em);

            if ($statusVal !== 'ativo' || $cli->empresas->isEmpty()) {
                $clientesComPendenciaCount++;
            }

            $fila->push([
                'id' => 'CLI'.$cli->id,
                'codigo' => 'CLI'.str_pad((string) $cli->id, 3, '0', STR_PAD_LEFT),
                'tipo' => 'Cliente SaaS',
                'operacao' => $cli->empresas->count().'/'.((int) $cli->max_empresas).' empresa(s) • '.$qtdUsersCli.'/'.$maxUsers.' usuário(s)',
                'contraparte' => $cli->razao_social,
                'valor' => ucfirst($planoVal),
                'valorNumerico' => null,
                'diasParado' => $dias,
                'tempoParadoTexto' => $this->textoDiasParado($dias, $cli->criado_em),
                'responsavel' => $cli->email ?: 'Conta SaaS',
                'status' => ucfirst($statusVal),
                'variant' => $statusVal === 'ativo' ? 'success' : 'warning',
                'rota' => '/superadmin/clientes',
                'documentoTipo' => 'cliente_saas',
                'documentoId' => (int) $cli->id,
            ]);
        }

        $porPlano = $clientes->groupBy(fn (ClienteSaas $c) => ucfirst($c->plano?->value ?? (string) $c->plano));
        $totalCli = max(1, $clientes->count());
        $planosChart = $porPlano->map(fn ($grupo, $plano) => [
            'label' => 'Plano '.$plano,
            'pct' => (int) round(($grupo->count() / $totalCli) * 100),
            'valorTexto' => (string) $grupo->count(),
        ])->values()->all();

        return [
            'perfil' => 'superadmin',
            'tituloPerfil' => 'Governança da Plataforma SaaS',
            'contexto' => [
                'empresaNome' => 'Plataforma Global Aquisio',
                'estabelecimentoNome' => 'Todos os Clientes SaaS',
                'departamentoNome' => 'Plataforma',
                'departamentoCodigo' => 'ROOT',
            ],
            'podeCriarSolicitacao' => false,
            'periodo' => $janela['key'],
            'periodoLabel' => $janela['label'],
            'acaoPrimaria' => [
                'label' => 'Clientes SaaS',
                'rota' => '/superadmin/clientes',
            ],
            'atalhos' => [
                ['label' => 'Console Superadmin', 'rota' => '/superadmin'],
            ],
            'widgets' => [
                $this->cartaoQuantidade(
                    'saas_clientes',
                    'Clientes SaaS ativos e suspensos',
                    $clientesAtivos,
                    '/superadmin/clientes',
                    "{$clientesAtivos} ativo(s) • {$clientesSuspensosOuInativos} suspenso(s)/inativo(s)",
                    "{$clientes->count()} contrato(s) total",
                    'neutral'
                ),
                $this->cartaoQuantidade('saas_empresas', 'Empresas ativas', $empresasAtivas, '/superadmin', 'Empresas habilitadas nos clientes SaaS', 'Operacionais', 'neutral'),
                $this->cartaoQuantidade('saas_estabelecimentos', 'Estabelecimentos ativos', $estabelecimentosAtivos, '/cadastros/empresas', 'Matrizes e filiais ativas na plataforma', 'Unidades ativas', 'neutral'),
                $this->cartaoQuantidade('saas_usuarios', 'Usuários ativos', $usuariosAtivos, '/superadmin', 'Contas ativas em todos os tenants', 'Contas ativas', 'neutral'),
                $this->cartaoQuantidade('saas_onboarding_pendente', 'Clientes com cadastro ou onboarding pendente', $clientesComPendenciaCount, '/superadmin/clientes', 'Sem estabelecimento ativo, sem administrador ou suspensos', 'Requer atenção', 'warning'),
            ],
            'filaTitulo' => 'Clientes e Empresas que Precisam de Atenção',
            'filaVerTodosRota' => '/superadmin/clientes',
            'filaVazia' => [
                'titulo' => 'Em dia — nenhum cliente com pendência de onboarding',
                'descricao' => 'Todos os clientes SaaS possuem empresas, estabelecimentos e administradores configurados.',
                'acaoLabel' => 'Clientes SaaS',
                'acaoRota' => '/superadmin/clientes',
            ],
            'acoesImediatas' => $fila->take(8)->values()->all(),
            'pipeline' => [],
            'categoriasTitulo' => 'Clientes SaaS por Plano',
            'categorias' => $planosChart,
            'painelSecundario' => null,
            'alertas' => [],
        ];
    }
}

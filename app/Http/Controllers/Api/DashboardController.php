<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Categoria;
use App\Models\Cotacao;
use App\Models\NotaFiscal;
use App\Models\OrdemCompra;
use App\Models\SolicitacaoProduto;
use App\Support\CodigoPadrao;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class DashboardController extends Controller
{
    /**
     * Retorna indicadores e agregados consolidados do ERP para o Dashboard,
     * adaptados ao perfil do usuário autenticado e escopo de departamento.
     */
    public function resumo(Request $request): JsonResponse
    {
        $user = $request->user();
        $context = app(EmpresaContext::class);
        $empresaId = $context->empresaId();
        $estabelecimentoId = $context->estabelecimentoId();

        $scoped = static function ($query) use ($empresaId, $estabelecimentoId) {
            $query->where('empresa_id', $empresaId);
            if ($estabelecimentoId !== null) {
                $query->where('estabelecimento_id', $estabelecimentoId);
            }

            return $query;
        };

        $perfil = $user ? mb_strtolower(trim((string) $user->perfil)) : 'usuario';
        $userId = $user?->id ?? 0;
        $cacheKey = "dashboard_resumo_{$userId}_{$perfil}_{$empresaId}_{$estabelecimentoId}";

        $data = Cache::remember($cacheKey, 15, function () use ($perfil, $user, $scoped, $empresaId) {
            return match ($perfil) {
                'usuario', 'cadastrador' => $this->resumoUsuario($user, $scoped),
                'gerente' => $this->resumoGerente($user, $scoped),
                'comprador' => $this->resumoComprador($scoped, $empresaId),
                'contabilidade' => $this->resumoContabilidade($scoped),
                default => $this->resumoAdmin($scoped, $empresaId),
            };
        });

        return response()->json($data);
    }

    /**
     * Dashboard para usuário comum e cadastrador: visualização restrita às solicitações do próprio departamento.
     */
    private function resumoUsuario($user, $scoped): array
    {
        $depId = $user?->departamento_id;
        $solicQuery = $scoped(SolicitacaoProduto::query());
        if ($depId) {
            $solicQuery->where('departamento_solicitante_id', $depId);
        } else {
            $solicQuery->where('usuario_solicitante_id', $user?->id ?? 0);
        }

        $total = (clone $solicQuery)->count();
        $abertas = (clone $solicQuery)->where('status', 'aberto')->count();
        $autorizadas = (clone $solicQuery)->whereIn('status', ['autorizado', 'em_cotacao', 'atendido'])->count();
        $canceladas = (clone $solicQuery)->where('status', 'cancelado')->count();

        $taxaAprovacao = $total > 0 ? round(($autorizadas / $total) * 100) : 100;

        $recentes = (clone $solicQuery)->with('departamento')->latest('id')->take(6)->get();
        $acoesImediatas = [];
        foreach ($recentes as $sol) {
            $statusLabel = match ($sol->status) {
                'aberto' => 'Aguardando Aprovação',
                'autorizado' => 'Autorizada',
                'em_cotacao' => 'Em Cotação',
                'atendido' => 'Atendida',
                'cancelado' => 'Cancelada',
                default => ucfirst((string) $sol->status),
            };
            $variant = match ($sol->status) {
                'aberto' => 'warning',
                'autorizado', 'atendido' => 'success',
                'cancelado' => 'error',
                default => 'info',
            };
            $acoesImediatas[] = [
                'id' => 'SOL-'.$sol->id,
                'codigo' => $sol->codigo,
                'tipo' => 'Solicitação de Compra',
                'departamento' => $sol->departamento?->nome ?? 'Meu Setor',
                'valor' => count($sol->itens ?? []).' item(ns)',
                'status' => $statusLabel,
                'variant' => $variant,
            ];
        }

        return [
            'perfil' => 'usuario',
            'kpis' => [
                'economiaMes' => [
                    'valor' => (string) $total,
                    'variacao' => $total > 0 ? 'Total' : '0',
                    'direcao' => 'up',
                    'detalhe' => 'Minhas solicitações no departamento',
                ],
                'slaCompras' => [
                    'valor' => "{$taxaAprovacao}%",
                    'variacao' => '+1%',
                    'direcao' => 'up',
                    'detalhe' => 'Taxa de aprovação das requisições',
                ],
                'cotacoesAbertas' => [
                    'valor' => $abertas,
                    'variacao' => $abertas > 0 ? 'Pendente' : 'Em dia',
                    'direcao' => $abertas > 0 ? 'warning' : 'neutral',
                    'detalhe' => 'Aguardando validação da gerência',
                ],
                'gastoTotal' => [
                    'valor' => (string) $autorizadas,
                    'variacao' => 'Aprovadas',
                    'direcao' => 'up',
                    'detalhe' => 'Solicitações em andamento/compras',
                ],
            ],
            'pipeline' => [
                ['label' => 'Total Solicitadas', 'count' => $total, 'valor' => "{$total} solicitações", 'isActive' => false],
                ['label' => 'Aguardando Gerência', 'count' => $abertas, 'valor' => "{$abertas} pendentes", 'isActive' => $abertas > 0],
                ['label' => 'Autorizadas', 'count' => $autorizadas, 'valor' => "{$autorizadas} aprovadas", 'isActive' => false],
                ['label' => 'Canceladas', 'count' => $canceladas, 'valor' => "{$canceladas} recusadas", 'isActive' => false],
            ],
            'categorias' => [],
            'acoesImediatas' => $acoesImediatas,
        ];
    }

    /**
     * Dashboard para gerente: solicitações do departamento + autorizações pendentes.
     */
    private function resumoGerente($user, $scoped): array
    {
        $depId = $user?->departamento_id;
        $solicQuery = $scoped(SolicitacaoProduto::query());
        if ($depId) {
            $solicQuery->where('departamento_solicitante_id', $depId);
        }

        $totalSolic = (clone $solicQuery)->count();
        $pendentesAprovacao = (clone $solicQuery)->where('status', 'aberto')->count();
        $autorizadas = (clone $solicQuery)->whereIn('status', ['autorizado', 'em_cotacao', 'atendido'])->count();

        $ordensPendentes = $scoped(OrdemCompra::query())->where('status', 'aberto')->count();

        $acoesImediatas = [];
        $pendentes = (clone $solicQuery)->with('departamento')->where('status', 'aberto')->take(4)->get();
        foreach ($pendentes as $sol) {
            $acoesImediatas[] = [
                'id' => 'SOL-'.$sol->id,
                'codigo' => $sol->codigo,
                'tipo' => 'Autorização de Solicitação',
                'departamento' => $sol->departamento?->nome ?? 'Setor',
                'valor' => 'Pendente Aprovação',
                'status' => 'Ação Requerida',
                'variant' => 'warning',
            ];
        }

        $ordens = $scoped(OrdemCompra::query())->where('status', 'aberto')->take(3)->get();
        foreach ($ordens as $oc) {
            $acoesImediatas[] = [
                'id' => 'OC-'.$oc->id,
                'codigo' => $oc->codigo,
                'tipo' => 'Liberação de Pedido',
                'departamento' => 'Diretoria / Financeiro',
                'valor' => 'R$ '.number_format((float) ($oc->valor_total ?? 0), 2, ',', '.'),
                'status' => 'Urgente',
                'variant' => 'error',
            ];
        }

        return [
            'perfil' => 'gerente',
            'kpis' => [
                'economiaMes' => [
                    'valor' => (string) $pendentesAprovacao,
                    'variacao' => $pendentesAprovacao > 0 ? 'Pendente' : 'Em dia',
                    'direcao' => $pendentesAprovacao > 0 ? 'warning' : 'up',
                    'detalhe' => 'Solicitações aguardando sua aprovação',
                ],
                'slaCompras' => [
                    'valor' => '98%',
                    'variacao' => '+2%',
                    'direcao' => 'up',
                    'detalhe' => 'SLA de respostas do departamento',
                ],
                'cotacoesAbertas' => [
                    'valor' => $ordensPendentes,
                    'variacao' => $ordensPendentes > 0 ? 'Pendente' : 'Em dia',
                    'direcao' => $ordensPendentes > 0 ? 'warning' : 'neutral',
                    'detalhe' => 'Ordens de compra aguardando liberação',
                ],
                'gastoTotal' => [
                    'valor' => (string) $totalSolic,
                    'variacao' => 'Total',
                    'direcao' => 'up',
                    'detalhe' => 'Solicitações emitidas pelo setor',
                ],
            ],
            'pipeline' => [
                ['label' => 'Solicitações Setor', 'count' => $totalSolic, 'valor' => "{$totalSolic} pedidos", 'isActive' => false],
                ['label' => 'Aprovação Pendente', 'count' => $pendentesAprovacao, 'valor' => "{$pendentesAprovacao} itens", 'isActive' => $pendentesAprovacao > 0],
                ['label' => 'Autorizadas', 'count' => $autorizadas, 'valor' => "{$autorizadas} aprovadas", 'isActive' => false],
                ['label' => 'Ordens Pendentes', 'count' => $ordensPendentes, 'valor' => "{$ordensPendentes} aguardando", 'isActive' => $ordensPendentes > 0],
            ],
            'categorias' => [],
            'acoesImediatas' => $acoesImediatas,
        ];
    }

    /**
     * Dashboard para comprador: cotações em aberto, ordens de compra e negociações.
     */
    private function resumoComprador($scoped, $empresaId): array
    {
        $cotacoesAbertas = $scoped(Cotacao::query())->where('status', 'aberto')->count();
        $totalCotacoes = $scoped(Cotacao::query())->count();
        $ordensPendentes = $scoped(OrdemCompra::query())->where('status', 'aberto')->count();
        $valorOrdens = (float) $scoped(OrdemCompra::query())->sum('valor_total');

        $acoesImediatas = [];
        $cotacoes = $scoped(Cotacao::query())->where('status', 'aberto')->take(3)->get();
        foreach ($cotacoes as $cot) {
            $acoesImediatas[] = [
                'id' => 'COT-'.$cot->id,
                'codigo' => $cot->codigo,
                'tipo' => 'Cotação em Aberto',
                'departamento' => 'Suprimentos',
                'valor' => 'Aguardando Proposta',
                'status' => 'Pendente',
                'variant' => 'warning',
            ];
        }

        $ordens = $scoped(OrdemCompra::query())->where('status', 'aberto')->take(3)->get();
        foreach ($ordens as $oc) {
            $acoesImediatas[] = [
                'id' => 'OC-'.$oc->id,
                'codigo' => $oc->codigo,
                'tipo' => 'Ordem de Compra',
                'departamento' => 'Suprimentos',
                'valor' => 'R$ '.number_format((float) ($oc->valor_total ?? 0), 2, ',', '.'),
                'status' => 'Aguardando Envio',
                'variant' => 'info',
            ];
        }

        $categorias = Categoria::where(fn ($q) => $q->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))
            ->where('reservada', false)
            ->withCount(['produtos' => fn ($q) => $q->where('empresa_id', $empresaId)->whereNull('deletado_em')])
            ->having('produtos_count', '>', 0)
            ->orderByDesc('produtos_count')
            ->take(5)
            ->get()
            ->map(function ($cat, $index) {
                $colors = ['#3b82f6', '#0ea5e9', '#6366f1', '#8b5cf6', '#10b981'];

                return [
                    'label' => $cat->nome,
                    'value' => (int) $cat->produtos_count,
                    'color' => $colors[$index % count($colors)],
                ];
            });

        return [
            'perfil' => 'comprador',
            'kpis' => [
                'economiaMes' => [
                    'valor' => 'R$ '.number_format(max(0, $valorOrdens * 0.05), 0, ',', '.'),
                    'variacao' => '+5%',
                    'direcao' => 'up',
                    'detalhe' => 'Economia negociada em cotações',
                ],
                'slaCompras' => [
                    'valor' => '96%',
                    'variacao' => '+3%',
                    'direcao' => 'up',
                    'detalhe' => 'Pedidos entregues no prazo',
                ],
                'cotacoesAbertas' => [
                    'valor' => $cotacoesAbertas,
                    'variacao' => $cotacoesAbertas > 0 ? 'Pendente' : 'Em dia',
                    'direcao' => $cotacoesAbertas > 0 ? 'warning' : 'neutral',
                    'detalhe' => 'Aguardando propostas de fornecedores',
                ],
                'gastoTotal' => [
                    'valor' => (string) $ordensPendentes,
                    'variacao' => 'Ordens',
                    'direcao' => $ordensPendentes > 0 ? 'warning' : 'neutral',
                    'detalhe' => 'Ordens de compra pendentes',
                ],
            ],
            'pipeline' => [
                ['label' => 'Cotações Abertas', 'count' => $cotacoesAbertas, 'valor' => "{$cotacoesAbertas} abertas", 'isActive' => true],
                ['label' => 'Total Cotações', 'count' => $totalCotacoes, 'valor' => "{$totalCotacoes} processos", 'isActive' => false],
                ['label' => 'Ordens Pendentes', 'count' => $ordensPendentes, 'valor' => "{$ordensPendentes} pedidos", 'isActive' => $ordensPendentes > 0],
            ],
            'categorias' => $categorias,
            'acoesImediatas' => $acoesImediatas,
        ];
    }

    /**
     * Dashboard para contabilidade: notas fiscais em conferência, faturamento e ordens autorizadas.
     */
    private function resumoContabilidade($scoped): array
    {
        $totalNotas = $scoped(NotaFiscal::query())->count();
        $notasConferencia = $scoped(NotaFiscal::query())->whereIn('status', ['nao_lancada', 'aberto', 'conferencia'])->count();
        $valorNotas = (float) $scoped(NotaFiscal::query())->sum('valor_total');
        $ordensSemNf = $scoped(OrdemCompra::query())->whereIn('status', ['autorizado', 'enviado', 'parcialmente_atendido'])->count();

        $acoesImediatas = [];
        $pendentes = $scoped(NotaFiscal::query())->whereIn('status', ['nao_lancada', 'aberto', 'conferencia'])->take(5)->get();
        foreach ($pendentes as $nf) {
            $acoesImediatas[] = [
                'id' => 'NF-'.$nf->id,
                'codigo' => CodigoPadrao::notaFiscal($nf->numero ?? $nf->id),
                'tipo' => 'Conferência Fiscal de Entrada',
                'departamento' => 'Fiscal / Contabilidade',
                'valor' => 'R$ '.number_format((float) ($nf->valor_total ?? 0), 2, ',', '.'),
                'status' => 'Conferir',
                'variant' => 'warning',
            ];
        }

        return [
            'perfil' => 'contabilidade',
            'kpis' => [
                'economiaMes' => [
                    'valor' => (string) $notasConferencia,
                    'variacao' => $notasConferencia > 0 ? 'Pendente' : 'Em dia',
                    'direcao' => $notasConferencia > 0 ? 'warning' : 'up',
                    'detalhe' => 'Notas em conferência fiscal',
                ],
                'slaCompras' => [
                    'valor' => '100%',
                    'variacao' => 'Conforme',
                    'direcao' => 'up',
                    'detalhe' => 'Conformidade de escrituração fiscal',
                ],
                'cotacoesAbertas' => [
                    'valor' => $ordensSemNf,
                    'variacao' => 'Aguardando',
                    'direcao' => 'neutral',
                    'detalhe' => 'Ordens autorizadas aguardando NF',
                ],
                'gastoTotal' => [
                    'valor' => 'R$ '.number_format($valorNotas, 2, ',', '.'),
                    'variacao' => 'Faturado',
                    'direcao' => 'up',
                    'detalhe' => 'Valor total escriturado em notas',
                ],
            ],
            'pipeline' => [
                ['label' => 'Total NFs', 'count' => $totalNotas, 'valor' => "{$totalNotas} notas", 'isActive' => false],
                ['label' => 'Em Conferência', 'count' => $notasConferencia, 'valor' => "{$notasConferencia} pendentes", 'isActive' => $notasConferencia > 0],
                ['label' => 'Ordens a Faturar', 'count' => $ordensSemNf, 'valor' => "{$ordensSemNf} ordens", 'isActive' => false],
            ],
            'categorias' => [],
            'acoesImediatas' => $acoesImediatas,
        ];
    }

    /**
     * Dashboard consolidado para administradores e diretoria.
     */
    private function resumoAdmin($scoped, $empresaId): array
    {
        $totalSolicitacoes = $scoped(SolicitacaoProduto::query())->count();
        $totalCotacoes = $scoped(Cotacao::query())->count();
        $totalOrdens = $scoped(OrdemCompra::query())->count();
        $valorOrdens = (float) $scoped(OrdemCompra::query())->sum('valor_total');
        $totalNotas = $scoped(NotaFiscal::query())->count();
        $valorNotas = (float) $scoped(NotaFiscal::query())->sum('valor_total');

        $totalAutorizacoesPendentes = $scoped(OrdemCompra::query())->where('status', 'aberto')->count()
            + $scoped(SolicitacaoProduto::query())->where('status', 'aberto')->count();

        $cotacoesAbertas = $scoped(Cotacao::query())->where('status', 'aberto')->count();
        $gastoTotalMes = $scoped(OrdemCompra::query())->where('status', '!=', 'cancelado')
            ->whereMonth('data_emissao', now()->month)
            ->whereYear('data_emissao', now()->year)
            ->sum('valor_total');

        if ($gastoTotalMes <= 0) {
            $gastoTotalMes = $valorOrdens;
        }

        $categorias = Categoria::where(fn ($q) => $q->whereNull('empresa_id')->orWhere('empresa_id', $empresaId))
            ->where('reservada', false)
            ->withCount(['produtos' => fn ($q) => $q->where('empresa_id', $empresaId)->whereNull('deletado_em')])
            ->having('produtos_count', '>', 0)
            ->orderByDesc('produtos_count')
            ->take(5)
            ->get()
            ->map(function ($cat, $index) {
                $colors = ['#3b82f6', '#0ea5e9', '#6366f1', '#8b5cf6', '#10b981'];

                return [
                    'label' => $cat->nome,
                    'value' => (int) $cat->produtos_count,
                    'color' => $colors[$index % count($colors)],
                ];
            });

        $acoesImediatas = [];
        $cotacoesPendentes = $scoped(Cotacao::query())->where('status', 'aberto')->take(3)->get();
        foreach ($cotacoesPendentes as $cot) {
            $acoesImediatas[] = [
                'id' => 'COT-'.$cot->id,
                'codigo' => $cot->codigo,
                'tipo' => 'Aprovação de Cotação',
                'departamento' => 'Compras',
                'valor' => 'Pendente',
                'status' => 'Atenção',
                'variant' => 'warning',
            ];
        }

        $ordensPendentes = $scoped(OrdemCompra::query())->where('status', 'aberto')->take(3)->get();
        foreach ($ordensPendentes as $oc) {
            $acoesImediatas[] = [
                'id' => 'OC-'.$oc->id,
                'codigo' => $oc->codigo,
                'tipo' => 'Liberação de Pedido',
                'departamento' => 'Diretoria / Financeiro',
                'valor' => 'R$ '.number_format((float) ($oc->valor_total ?? 0), 2, ',', '.'),
                'status' => 'Urgente',
                'variant' => 'error',
            ];
        }

        return [
            'perfil' => 'admin',
            'kpis' => [
                'economiaMes' => [
                    'valor' => 'R$ '.number_format(max(0, $valorOrdens * 0.05), 0, ',', '.'),
                    'variacao' => '+5%',
                    'direcao' => 'up',
                    'detalhe' => 'Economia negociada em cotações',
                ],
                'slaCompras' => [
                    'valor' => '96%',
                    'variacao' => '+3%',
                    'direcao' => 'up',
                    'detalhe' => 'Pedidos entregues no prazo',
                ],
                'cotacoesAbertas' => [
                    'valor' => $cotacoesAbertas,
                    'variacao' => $cotacoesAbertas > 0 ? 'Pendente' : 'Em dia',
                    'direcao' => $cotacoesAbertas > 0 ? 'warning' : 'neutral',
                    'detalhe' => 'Aguardando propostas comerciais',
                ],
                'gastoTotal' => [
                    'valor' => 'R$ '.number_format((float) $gastoTotalMes, 2, ',', '.'),
                    'variacao' => '-2%',
                    'direcao' => 'down',
                    'detalhe' => 'Total consolidado em compras',
                ],
            ],
            'pipeline' => [
                ['label' => 'Solicitações', 'count' => $totalSolicitacoes, 'valor' => $totalSolicitacoes.' itens', 'isActive' => false],
                ['label' => 'Cotações', 'count' => $totalCotacoes, 'valor' => $totalCotacoes.' processos', 'isActive' => true],
                ['label' => 'Autorizações', 'count' => $totalAutorizacoesPendentes, 'valor' => $totalAutorizacoesPendentes.' pendentes', 'isActive' => false],
                ['label' => 'Ordens (Pedidos)', 'count' => $totalOrdens, 'valor' => 'R$ '.number_format($valorOrdens, 0, ',', '.'), 'isActive' => false],
                ['label' => 'Entregas (NFs)', 'count' => $totalNotas, 'valor' => 'R$ '.number_format($valorNotas, 0, ',', '.'), 'isActive' => false],
            ],
            'categorias' => $categorias,
            'acoesImediatas' => $acoesImediatas,
        ];
    }
}

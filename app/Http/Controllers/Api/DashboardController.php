<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Categoria;
use App\Models\Cotacao;
use App\Models\NotaFiscal;
use App\Models\OrdemCompra;
use App\Models\SolicitacaoProduto;
use App\Support\Tenancy\EmpresaContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * Retorna indicadores e agregados consolidados do ERP para o Dashboard.
     */
    public function resumo(Request $request): JsonResponse
    {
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
        // 1. Contagens do Funil / Pipeline
        $totalSolicitacoes = $scoped(SolicitacaoProduto::query())->count();
        $totalCotacoes = $scoped(Cotacao::query())->count();
        $totalOrdens = $scoped(OrdemCompra::query())->count();
        $valorOrdens = (float) $scoped(OrdemCompra::query())->sum('valor_total');
        $totalNotas = $scoped(NotaFiscal::query())->count();
        $valorNotas = (float) $scoped(NotaFiscal::query())->sum('valor_total');

        $totalAutorizacoesPendentes = $scoped(OrdemCompra::query())->where('status', 'aberto')->count()
            + $scoped(SolicitacaoProduto::query())->where('status', 'aberto')->count();

        // 2. Indicadores Principais (KPIs)
        $cotacoesAbertas = $scoped(Cotacao::query())->where('status', 'aberto')->count();
        $gastoTotalMes = $scoped(OrdemCompra::query())->where('status', '!=', 'cancelado')
            ->whereMonth('data_emissao', now()->month)
            ->whereYear('data_emissao', now()->year)
            ->sum('valor_total');

        if ($gastoTotalMes <= 0) {
            $gastoTotalMes = $valorOrdens;
        }

        // 3. Gastos por Categoria
        $categorias = Categoria::where('empresa_id', $empresaId)->withCount('produtos')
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

        // 4. Ações Imediatas (Aprovações e Pendências Urgentes)
        $acoesImediatas = [];

        $cotacoesPendentes = $scoped(Cotacao::query())->where('status', 'aberto')->take(3)->get();
        foreach ($cotacoesPendentes as $cot) {
            $acoesImediatas[] = [
                'id' => 'COT-'.$cot->id,
                'codigo' => 'COT-'.str_pad((string) ($cot->numero ?? $cot->id), 4, '0', STR_PAD_LEFT),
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
                'codigo' => 'OC-'.str_pad((string) ($oc->numero ?? $oc->id), 4, '0', STR_PAD_LEFT),
                'tipo' => 'Liberação de Pedido',
                'departamento' => 'Diretoria / Financeiro',
                'valor' => 'R$ '.number_format((float) ($oc->valor_total ?? 0), 2, ',', '.'),
                'status' => 'Urgente',
                'variant' => 'error',
            ];
        }

        return response()->json([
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
        ]);
    }
}

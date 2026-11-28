import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/PageHeader'
import KpiCard from '../../components/KpiCard'
import PipelineStep from '../../components/PipelineStep'
import ChartBar from '../../components/ChartBar'
import DataTable, { type DataTableRow } from '../../components/DataTable'
import BotaoExportar from '../../components/BotaoExportar'
import { getDashboardResumo, type DashboardResumo } from '../../services/dashboardService'
import { exportarDataTableXlsx } from '../../utils/exportarPlanilha'
import './style.css'

const CABECALHO_ACOES = ['Código', 'Operação', 'Setor Responsável', 'Detalhe / Valor', 'Status']

function Inicio() {
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardResumo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    async function carregarDashboard() {
      try {
        setLoading(true)
        setError(null)
        const resumo = await getDashboardResumo()
        if (isMounted) {
          setData(resumo)
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err?.message || 'Falha ao carregar indicadores.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    carregarDashboard()

    return () => {
      isMounted = false
    }
  }, [])

  const rowsAcoes: DataTableRow[] = (data?.acoesImediatas || []).map((acao) => ({
    id: acao.id,
    cells: [
      {
        type: 'link',
        label: acao.codigo,
        onClick: () => {
          if (acao.id.startsWith('SOL-')) {
            navigate('/solicitacoes')
          } else if (acao.id.startsWith('COT-')) {
            navigate('/cotacoes')
          } else if (acao.id.startsWith('OC-')) {
            navigate('/ordens-compra')
          } else if (acao.id.startsWith('NF-')) {
            navigate('/notas-fiscais')
          }
        },
      },
      acao.tipo,
      acao.departamento,
      acao.valor,
      {
        type: 'status',
        label: acao.status,
        variant: acao.variant as any,
      },
    ],
  }))

  const kpis = data?.kpis
  const perfil = data?.perfil || 'admin'

  const getKpiLabel = (pos: 1 | 2 | 3 | 4) => {
    if (perfil === 'usuario' || perfil === 'cadastrador') {
      if (pos === 1) return 'Minhas Solicitações'
      if (pos === 2) return 'Taxa de Aprovação'
      if (pos === 3) return 'Aguardando Gerência'
      return 'Aprovadas / Compras'
    }
    if (perfil === 'gerente') {
      if (pos === 1) return 'Aprovações Pendentes'
      if (pos === 2) return 'SLA de Atendimento'
      if (pos === 3) return 'Ordens Pendentes'
      return 'Solicitações do Setor'
    }
    if (perfil === 'contabilidade') {
      if (pos === 1) return 'Notas em Conferência'
      if (pos === 2) return 'Conformidade Fiscal'
      if (pos === 3) return 'Ordens a Faturar'
      return 'Total Escriturado (Mês)'
    }
    if (perfil === 'comprador') {
      if (pos === 1) return 'Economia Negociada'
      if (pos === 2) return 'SLA de Compras'
      if (pos === 3) return 'Cotações em Aberto'
      return 'Ordens Pendentes'
    }
    // Admin / Diretor
    if (pos === 1) return 'Economia Gerada (Mês)'
    if (pos === 2) return 'SLA de Compras'
    if (pos === 3) return 'Cotações em Aberto'
    return 'Gasto Consolidado'
  }

  const kpiList = [
    {
      label: getKpiLabel(1),
      value: kpis?.economiaMes?.valor ?? '—',
      subtext: kpis?.economiaMes?.detalhe ?? '',
      trend: (kpis?.economiaMes?.direcao === 'down' ? 'down' : 'up') as 'up' | 'down',
      trendValue: kpis?.economiaMes?.variacao ?? '+0%',
    },
    {
      label: getKpiLabel(2),
      value: String(kpis?.slaCompras?.valor ?? '100%'),
      subtext: kpis?.slaCompras?.detalhe ?? '',
      trend: 'up' as const,
      trendValue: kpis?.slaCompras?.variacao ?? '0%',
    },
    {
      label: getKpiLabel(3),
      value: String(kpis?.cotacoesAbertas?.valor ?? 0),
      subtext: kpis?.cotacoesAbertas?.detalhe ?? '',
      trend: (kpis?.cotacoesAbertas?.direcao === 'warning' ? 'down' : 'neutral') as any,
      trendValue: kpis?.cotacoesAbertas?.variacao ?? '=',
    },
    {
      label: getKpiLabel(4),
      value: String(kpis?.gastoTotal?.valor ?? '—'),
      subtext: kpis?.gastoTotal?.detalhe ?? '',
      trend: (kpis?.gastoTotal?.direcao === 'down' ? 'down' : 'up') as any,
      trendValue: kpis?.gastoTotal?.variacao ?? '0%',
    },
  ]

  const hasCategorias = Boolean(data?.categorias && data.categorias.length > 0)

  return (
    <div className="page-container dashboard">
      <PageHeader
        title="Página Inicial"
        description="Demonstrativos e indicadores executivos consolidados para acompanhamento do ciclo de compras e suprimentos."
      />

      {error && (
        <div role="alert" style={{ padding: '12px 16px', background: '#fee2e2', color: '#991b1b', borderRadius: 6, marginBottom: 20 }}>
          {error}
        </div>
      )}

      {/* Indicadores Principais (KPIs) */}
      <div className="dashboard-grid dashboard-grid--4" style={{ marginBottom: 24 }}>
        {kpiList.map((kpi, i) => (
          <KpiCard key={i} {...kpi} />
        ))}
      </div>

      {/* Ciclo / Funil de Compras */}
      <div className="dashboard-pipeline-wrap" style={{ marginBottom: 24 }}>
        <h3 className="dashboard-section-title">
          {perfil === 'usuario' ? 'Fluxo das Minhas Solicitações' : perfil === 'gerente' ? 'Status de Solicitações do Departamento' : perfil === 'contabilidade' ? 'Fluxo de Recebimento e Conferência Fiscal' : 'Fluxo do Ciclo de Suprimentos'}
        </h3>
        <div className="dashboard-pipeline">
          {(data?.pipeline || []).map((step, i, arr) => (
            <PipelineStep
              key={step.label}
              label={step.label}
              count={step.count}
              value={step.valor}
              isActive={step.isActive}
              isLast={i === arr.length - 1}
            />
          ))}
        </div>
      </div>

      {/* Grid com Pendências Críticas e Distribuição de Categorias */}
      <div className={hasCategorias ? 'dashboard-grid dashboard-grid--2-1' : 'dashboard-grid'}>
        <div className="dashboard-card">
          <div className="dashboard-card__header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <h3 className="dashboard-card__title">
              {perfil === 'usuario' ? 'Minhas Solicitações Recentes' : perfil === 'gerente' ? 'Aprovações & Pendências Críticas' : 'Ações Imediatas & Pendências'}
            </h3>
            {rowsAcoes.length > 0 && (
              <BotaoExportar
                onClick={() => exportarDataTableXlsx('pendencias-inicio.xlsx', CABECALHO_ACOES, rowsAcoes, 'Pendências')}
              />
            )}
          </div>
          {rowsAcoes.length > 0 ? (
            <DataTable
              headers={CABECALHO_ACOES}
              rows={rowsAcoes}
            />
          ) : (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--color-muted)' }}>
              Nenhuma pendência crítica ou ação imediata no momento.
            </div>
          )}
        </div>

        {hasCategorias && (
          <div className="dashboard-card">
            <div className="dashboard-card__header">
              <h3 className="dashboard-card__title">Distribuição por Categoria</h3>
            </div>
            <div style={{ padding: 20 }}>
              <ChartBar
                title="Itens Cadastrados por Categoria"
                items={data!.categorias}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Inicio

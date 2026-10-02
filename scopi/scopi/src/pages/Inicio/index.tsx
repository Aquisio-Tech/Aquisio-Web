import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/PageHeader'
import KpiCard from '../../components/KpiCard'
import PipelineStep from '../../components/PipelineStep'
import ChartBar from '../../components/ChartBar'
import DataTable, { type DataTableRow } from '../../components/DataTable'
import { getDashboardResumo, type DashboardResumo } from '../../services/dashboardService'
import './style.css'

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
          if (acao.id.startsWith('COT-')) {
            navigate('/cotacoes')
          } else if (acao.id.startsWith('OC-')) {
            navigate('/ordens-compra')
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
  const kpiList = [
    {
      label: 'Economia Gerada (Mês)',
      value: kpis?.economiaMes?.valor ?? 'R$ 0',
      subtext: kpis?.economiaMes?.detalhe ?? 'Calculado com base em cotações',
      trend: (kpis?.economiaMes?.direcao === 'down' ? 'down' : 'up') as 'up' | 'down',
      trendValue: kpis?.economiaMes?.variacao ?? '+0%',
    },
    {
      label: 'SLA de Compras',
      value: String(kpis?.slaCompras?.valor ?? '100%'),
      subtext: kpis?.slaCompras?.detalhe ?? 'Pedidos dentro do prazo',
      trend: 'up' as const,
      trendValue: kpis?.slaCompras?.variacao ?? '0%',
    },
    {
      label: 'Cotações em Aberto',
      value: String(kpis?.cotacoesAbertas?.valor ?? 0),
      subtext: kpis?.cotacoesAbertas?.detalhe ?? 'Aguardando propostas',
      trend: (kpis?.cotacoesAbertas?.direcao === 'warning' ? 'down' : 'neutral') as any,
      trendValue: kpis?.cotacoesAbertas?.variacao ?? '=',
    },
    {
      label: 'Gasto Consolidado',
      value: String(kpis?.gastoTotal?.valor ?? 'R$ 0,00'),
      subtext: kpis?.gastoTotal?.detalhe ?? 'Total faturado/aprovado',
      trend: 'down' as const,
      trendValue: kpis?.gastoTotal?.variacao ?? '0%',
    },
  ]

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
        <h3 className="dashboard-section-title">Fluxo do Ciclo de Suprimentos</h3>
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
      <div className="dashboard-grid dashboard-grid--2-1">
        <div className="dashboard-card">
          <div className="dashboard-card__header">
            <h3 className="dashboard-card__title">Ações Imediatas & Pendências</h3>
          </div>
          {rowsAcoes.length > 0 ? (
            <DataTable
              headers={['Código', 'Operação', 'Setor Responsável', 'Valor', 'Status']}
              rows={rowsAcoes}
            />
          ) : (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--color-muted)' }}>
              Nenhuma pendência crítica ou cotação aguardando ação imediata.
            </div>
          )}
        </div>

        <div className="dashboard-card">
          <div className="dashboard-card__header">
            <h3 className="dashboard-card__title">Distribuição por Categoria</h3>
          </div>
          <div style={{ padding: 20 }}>
            {data?.categorias && data.categorias.length > 0 ? (
              <ChartBar
                title="Itens Cadastrados por Categoria"
                items={data.categorias}
              />
            ) : (
              <div style={{ textAlign: 'center', color: 'var(--color-muted)' }}>
                Nenhuma categoria cadastrada.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Inicio

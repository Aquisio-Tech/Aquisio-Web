import { useState } from 'react'
import PageHeader from '../../components/PageHeader'
import KpiCard from '../../components/KpiCard'
import PipelineStep from '../../components/PipelineStep'
import ChartBar from '../../components/ChartBar'
import DataTable from '../../components/DataTable'
import './style.css'

const KPI_DATA = [
  { label: 'Economia Gerada (Mês)', value: 'R$ 142k', subtext: '+12% vs. mês anterior', trend: 'up' as const, trendValue: '12%' },
  { label: 'SLA de Compras', value: '94%', subtext: 'Dentro do prazo', trend: 'up' as const, trendValue: '2%' },
  { label: 'Cotações em Aberto', value: '18', subtext: 'Atenção necessária', trend: 'neutral' as const, trendValue: '=' },
  { label: 'Gasto Total', value: 'R$ 1.2M', subtext: 'Orçamento consumido', trend: 'down' as const, trendValue: '5%' },
]

const PIPELINE_DATA = [
  { label: 'Solicitações', count: 42, value: 'R$ 84k', isActive: false },
  { label: 'Cotações', count: 18, value: 'R$ 35k', isActive: true },
  { label: 'Autorizações', count: 8, value: 'R$ 145k', isActive: false },
  { label: 'Ordens (Pedidos)', count: 12, value: 'R$ 210k', isActive: false },
  { label: 'Entregas (NFs)', count: 5, value: 'R$ 32k', isActive: false },
]

const AcoesImediatas = [
  {
    id: '1',
    cells: [
      { type: 'link', label: 'COT-2026-041', onClick: () => { } },
      'Aprovação de Cotação',
      'Diretoria',
      'R$ 45.000,00',
      { type: 'status', label: 'Urgente', variant: 'error' },
    ],
  },
  {
    id: '2',
    cells: [
      { type: 'link', label: 'OC-2026-089', onClick: () => { } },
      'Liberação de Pedido',
      'Financeiro',
      'R$ 12.800,00',
      { type: 'status', label: 'Atenção', variant: 'warning' },
    ],
  },
  {
    id: '3',
    cells: [
      { type: 'link', label: 'NF-000891', onClick: () => { } },
      'Divergência de Valor',
      'Fiscal',
      'R$ 4.380,00',
      { type: 'status', label: 'Erro', variant: 'error' },
    ],
  },
]

const CHART_CATEGORIAS = [
  { label: 'Matéria-Prima', value: 450, color: '#3b82f6' },
  { label: 'TI e Software', value: 280, color: '#0ea5e9' },
  { label: 'Serviços', value: 150, color: '#6366f1' },
  { label: 'Manutenção', value: 90, color: '#8b5cf6' },
]

const CHART_FORNECEDORES = [
  { label: 'Gerdau S/A', value: 520, color: '#10b981' },
  { label: 'Dell Computadores', value: 310, color: '#14b8a6' },
  { label: 'Localiza Frotas', value: 180, color: '#06b6d4' },
]

function Inicio() {
  return (
    <div className="page-container dashboard">
      <PageHeader
        title="Página Inicial"
        description="Demonstrativos e indicadores executivos para acompanhamento do ciclo de compras e faturamento corporativo."
      />

      {/* KPIs */}
      <div className="dashboard-grid dashboard-grid--4">
        {KPI_DATA.map((kpi, i) => (
          <KpiCard key={i} {...kpi} />
        ))}
      </div>

    </div>
  )
}

export default Inicio

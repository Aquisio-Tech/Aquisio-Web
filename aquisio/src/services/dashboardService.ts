import { apiRequest } from './api'

export type DashboardKpi = {
  valor: string | number
  variacao: string
  direcao: 'up' | 'down' | 'neutral' | 'warning'
  detalhe: string
}

export type DashboardPipelineItem = {
  label: string
  count: number
  valor: string
  isActive?: boolean
}

export type DashboardCategoriaItem = {
  label: string
  value: number
  color: string
}

export type DashboardAcaoImediata = {
  id: string
  codigo: string
  tipo: string
  departamento: string
  valor: string
  status: string
  variant: 'error' | 'warning' | 'info' | 'success'
}

export type DashboardResumo = {
  perfil?: string
  kpis: {
    economiaMes: DashboardKpi
    slaCompras: DashboardKpi
    cotacoesAbertas: DashboardKpi
    gastoTotal: DashboardKpi
  }
  pipeline: DashboardPipelineItem[]
  categorias: DashboardCategoriaItem[]
  acoesImediatas: DashboardAcaoImediata[]
}

export function getDashboardResumo(): Promise<DashboardResumo> {
  return apiRequest<DashboardResumo>('/dashboard/resumo')
}

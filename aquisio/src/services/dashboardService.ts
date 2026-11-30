import { apiRequest } from './api'

export type DashboardPerfil =
  | 'usuario'
  | 'gerente_departamento'
  | 'gerente_compras'
  | 'comprador'
  | 'contabilidade'
  | 'cadastrador'
  | 'administrador'
  | 'superadmin'

export type DashboardPeriodo = 'hoje' | '7d' | 'mes' | 'trimestre'
export type DashboardEscopo = 'minhas' | 'setor'
export type DashboardVariant = 'warning' | 'info' | 'error' | 'success' | 'neutral'

export interface DashboardWidget {
  id: string
  titulo: string
  valor: string
  comparativo?: string | null
  direcao?: 'up' | 'down' | 'neutral' | 'warning'
  detalhe?: string
  rota?: string
}

export interface DashboardAcaoRapida {
  tipo: string
  label: string
  rota?: string
}

export interface DashboardAcaoImediata {
  id: string
  codigo: string
  tipo: string
  operacao?: string
  contraparte: string
  valor: string
  valorNumerico?: number | null
  diasParado: number
  tempoParadoTexto: string
  responsavel: string
  status: string
  variant: DashboardVariant
  rota: string
  documentoTipo: string
  documentoId: number
  acoesRapidas?: DashboardAcaoRapida[]
  etapaIndice?: number
  etapas?: string[]
  motivoCancelamento?: string | null
}

export interface DashboardPipelineStep {
  label: string
  count: number
  valor?: string
  tempoMedio?: string
  rota?: string
  isActive: boolean
}

export interface DashboardCategoria {
  label: string
  pct: number
  valorTexto: string
}

export interface DashboardAlerta {
  id: string
  severidade: 'error' | 'warning' | 'info'
  titulo: string
  descricao: string
  rota: string
  acaoLabel: string
}

export interface DashboardPainelItem {
  id: string
  titulo: string
  subtitulo?: string
  metrica?: string
  badge?: string
  variant?: DashboardVariant
  rota?: string
}

export interface DashboardResumo {
  perfil: DashboardPerfil
  tituloPerfil: string
  periodo: DashboardPeriodo
  periodoLabel: string
  escopo?: DashboardEscopo
  contagensEscopo?: { minhas: number; setor: number }
  contexto: {
    empresaNome: string
    estabelecimentoNome: string
    departamentoNome?: string | null
    departamentoCodigo?: string | null
  }
  podeCriarSolicitacao: boolean
  acaoPrimaria?: { label: string; rota: string; acao?: string }
  atalhos?: Array<{ label: string; rota: string }>
  widgets: DashboardWidget[]
  filaTitulo: string
  filaVerTodosRota?: string
  filaVazia: { titulo: string; descricao: string; acaoLabel: string; acaoRota: string }
  acoesImediatas: DashboardAcaoImediata[]
  pipeline: DashboardPipelineStep[]
  temposEtapas?: Array<{ etapa: string; tempoMedio: string; amostra: number }>
  categoriasTitulo: string
  categorias: DashboardCategoria[]
  painelSecundario?: { titulo: string; tipo: string; itens: DashboardPainelItem[] } | null
  alertas?: DashboardAlerta[]
}

export const DashboardService = {
  getResumo: (periodo: DashboardPeriodo = 'mes', escopo: DashboardEscopo = 'minhas') => {
    const params = new URLSearchParams({ periodo, escopo })
    return apiRequest<DashboardResumo>(`/dashboard/resumo?${params.toString()}`)
  },
}

import type { StatusPillType } from '../../../../components/StatusPill'
import { codigoDocumento, dataBR } from '../../../../components/DocumentoModal/formatos'
import { SolicitacoesService, type SolicitacaoProduto } from '../../../../services/apiServices'

export type StatusSolicitacao = 'aberto' | 'autorizado' | 'em_cotacao' | 'concluido' | 'cancelado'

export const ROTULO_STATUS_SOL: Record<StatusSolicitacao, string> = {
  aberto: 'Aberto',
  autorizado: 'Autorizado',
  em_cotacao: 'Em Cotação',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

export const TIPO_STATUS_SOL: Record<StatusSolicitacao, StatusPillType> = {
  aberto: 'warning',
  autorizado: 'info',
  em_cotacao: 'info',
  concluido: 'success',
  cancelado: 'error',
}

export interface ItemSolicitacao {
  id: string
  produtoId: string
  produtoCodigo: string
  produtoNome: string
  unidade: string
  categoria: string
  quantidade: number
  observacao: string
}

export interface SolicitacaoDetalhe {
  id: string
  codigo: string
  numero: number
  status: StatusSolicitacao
  departamentoId: string
  departamentoNome: string
  solicitanteId: string
  solicitanteNome: string
  autorizadoPor: string
  dataAutorizacao: string
  criadoEm: string
  justificativa: string
  itens: ItemSolicitacao[]
}

export interface DadosCapaSolicitacao {
  departamentoId: string
  departamentoNome: string
  solicitanteId: string
  solicitanteNome: string
  justificativa: string
}

export function normalizarStatusSolicitacao(status?: string | null): StatusSolicitacao {
  const s = (status ?? '').toLowerCase()
  if (s === 'autorizado' || s === 'aprovada' || s === 'aprovado') return 'autorizado'
  if (s === 'em_cotacao' || s === 'em cotação' || s === 'em cotacao') return 'em_cotacao'
  if (s === 'concluido' || s === 'concluído' || s === 'fechada' || s === 'fechado') return 'concluido'
  if (s === 'cancelado' || s === 'cancelada') return 'cancelado'
  return 'aberto'
}

function mapearItens(rawItens?: Array<Record<string, unknown>>): ItemSolicitacao[] {
  if (!Array.isArray(rawItens)) return []
  return rawItens.map((it, idx) => ({
    id: String(it.id ?? `item-${idx}`),
    produtoId: String(it.produto_id ?? ''),
    produtoCodigo: String(it.produto_codigo ?? ''),
    produtoNome: String(it.produto_nome ?? ''),
    unidade: String(it.unidade_sigla ?? 'UN'),
    categoria: String(it.categoria_nome ?? ''),
    quantidade: Number(it.quantidade ?? 0) || 0,
    observacao: String(it.observacao ?? ''),
  }))
}

export function mapearSolicitacao(raw: SolicitacaoProduto, base?: SolicitacaoProduto | null): SolicitacaoDetalhe {
  const r = raw as SolicitacaoProduto & Record<string, unknown>
  const b = (base ?? {}) as Partial<SolicitacaoProduto> & Record<string, unknown>
  const numeroSol = Number(raw.numero ?? b.numero ?? raw.id ?? 0)
  const criadoEm = raw.criado_em ?? (typeof b.criado_em === 'string' ? b.criado_em : '') ?? ''

  return {
    id: String(raw.id),
    codigo: raw.codigo ? raw.codigo.replace(/-/g, '') : codigoDocumento('SOL', numeroSol, raw.exercicio ?? b.exercicio, criadoEm),
    numero: numeroSol,
    status: normalizarStatusSolicitacao(raw.status ?? b.status),
    departamentoId: String(raw.departamento_solicitante_id ?? b.departamento_solicitante_id ?? ''),
    departamentoNome: raw.departamento_nome ?? (typeof b.departamento_nome === 'string' ? b.departamento_nome : '') ?? '',
    solicitanteId: String(raw.usuario_solicitante_id ?? b.usuario_solicitante_id ?? ''),
    solicitanteNome: raw.solicitante_nome ?? (typeof b.solicitante_nome === 'string' ? b.solicitante_nome : '') ?? '',
    autorizadoPor: String(r.autorizado_por ?? b.autorizado_por ?? ''),
    dataAutorizacao: raw.data_autorizacao ?? (typeof b.data_autorizacao === 'string' ? b.data_autorizacao : '') ?? '',
    criadoEm,
    justificativa: raw.justificativa ?? (typeof b.justificativa === 'string' ? b.justificativa : '') ?? '',
    itens: mapearItens(raw.itens ?? (Array.isArray(b.itens) ? b.itens : [])),
  }
}

export async function carregarSolicitacao(id: string, base?: SolicitacaoProduto | null): Promise<SolicitacaoDetalhe> {
  const raw = await SolicitacoesService.getById(id)
  return mapearSolicitacao(raw, base)
}

/** Motivo para a solicitação ficar só de leitura (ou null quando pode editar). */
export function travaSolicitacao(doc: SolicitacaoDetalhe): string | null {
  if (doc.status !== 'aberto') {
    return `Situação da solicitação: ${ROTULO_STATUS_SOL[doc.status]}. Só solicitações com situação Aberto podem ser alteradas.`
  }
  return null
}

export async function salvarCapaSolicitacao(id: string, dados: DadosCapaSolicitacao, podeDelegar: boolean): Promise<void> {
  await SolicitacoesService.update(id, {
    departamento_solicitante_id: Number(dados.departamentoId),
    ...(podeDelegar && dados.solicitanteId ? { usuario_solicitante_id: Number(dados.solicitanteId) } : {}),
    justificativa: dados.justificativa.trim(),
  })
}

/** Grava a lista completa de itens (a API substitui os itens mantendo no mínimo 1 item). */
export async function salvarItensSolicitacao(id: string, itens: ItemSolicitacao[]): Promise<void> {
  await SolicitacoesService.update(id, {
    itens: itens.map((i) => ({
      produto_id: Number(i.produtoId),
      quantidade: i.quantidade,
      observacao: i.observacao.trim() || null,
    })),
  })
}

export async function cancelarSolicitacao(id: string): Promise<void> {
  await SolicitacoesService.update(id, { status: 'cancelado' })
}

export function formatarDataSolicitacao(dataIso: string): string {
  return dataBR(dataIso)
}

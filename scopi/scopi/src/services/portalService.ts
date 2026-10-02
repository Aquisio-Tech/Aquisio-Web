import { API_URL } from './api'

export type PortalCotacaoItem = {
  id: number
  produto_nome: string
  quantidade_solicitada: number
  prazo_entrega_sugerido?: number | null
}

export type PortalCotacao = {
  cotacao_numero: number
  fornecedor: string
  status_convite: string
  data_encerramento?: string | null
  observacao?: string | null
  itens: PortalCotacaoItem[]
  propostas: Record<string, unknown>
}

export type PropostaItemPayload = {
  cotacao_item_id: number
  disponivel: boolean
  modelo_ofertado?: string
  quantidade_disponivel?: number
  preco_unitario?: number
  prazo_entrega?: number
  garantia?: string
  observacao?: string
}

export type PropostaPayload = {
  condicao_pagamento_ofertada_id?: number
  modalidade_frete?: 'cif' | 'fob' | 'terceiros' | 'sem_frete'
  transportadora_id?: number
  validade_proposta?: string
  observacao?: string
  itens: PropostaItemPayload[]
}

async function tratarResposta<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(data?.message || `Erro ${response.status} no portal do fornecedor.`)
  }
  return data as T
}

/** Busca os dados reais da cotação pelo token do link (sem login). */
export async function getPortalCotacao(token: string): Promise<PortalCotacao> {
  const response = await fetch(`${API_URL}/portal/cotacao/${encodeURIComponent(token)}`, {
    headers: { Accept: 'application/json' },
  })
  const body = await tratarResposta<{ data: PortalCotacao }>(response)
  return body.data
}

/** Persiste a proposta comercial no backend (versionada em histórico). */
export async function enviarPortalProposta(
  token: string,
  payload: PropostaPayload,
): Promise<{ message: string; versao: number }> {
  const response = await fetch(`${API_URL}/portal/cotacao/${encodeURIComponent(token)}/proposta`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  })
  return tratarResposta(response)
}

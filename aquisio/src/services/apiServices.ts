import { apiRequest } from './api'

/**
 * Camada de acesso à API real (sem mocks, sem fallback silencioso).
 *
 * Convenção de envelope (BaseApiController): index/store/show/update
 * retornam `{ data: ... }`. O helper `unwrap` aceita tanto o envelope
 * quanto o payload direto (`resData.data ?? resData`), eliminando o
 * bug `id=undefined` após salvar.
 */

type ApiEnvelope<T> = { data: T; meta?: unknown }

function unwrap<T>(res: ApiEnvelope<T> | T): T {
  if (res !== null && typeof res === 'object' && 'data' in (res as Record<string, unknown>)) {
    return (res as ApiEnvelope<T>).data
  }
  return res as T
}

async function apiList<T>(path: string): Promise<T[]> {
  const res = await apiRequest<ApiEnvelope<T[]> | T[]>(path)
  const items = unwrap(res)
  return Array.isArray(items) ? items : []
}

async function apiGet<T>(path: string): Promise<T> {
  return unwrap(await apiRequest<ApiEnvelope<T> | T>(path))
}

async function apiMutate<T>(path: string, method: 'POST' | 'PUT' | 'PATCH', body?: unknown): Promise<T> {
  return unwrap(
    await apiRequest<ApiEnvelope<T> | T>(path, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  )
}

function makeService<TList, TCreate = Record<string, unknown>, TUpdate = Record<string, unknown>>(base: string) {
  return {
    list: (): Promise<TList[]> => apiList<TList>(base),
    getById: (id: string | number): Promise<TList> => apiGet<TList>(`${base}/${id}`),
    get: (id: string | number): Promise<TList> => apiGet<TList>(`${base}/${id}`),
    create: (data: TCreate): Promise<TList> => apiMutate<TList>(base, 'POST', data),
    update: (id: string | number, data: TUpdate): Promise<TList> =>
      apiMutate<TList>(`${base}/${id}`, 'PUT', data),
    remove: (id: string | number): Promise<void> =>
      apiRequest<void>(`${base}/${id}`, { method: 'DELETE' }).then(() => undefined),
    setStatus: (id: string | number, status: boolean): Promise<TList> =>
      apiMutate<TList>(`${base}/${id}`, 'PUT', { status }),
  }
}

// Tipos espelham o schema real da API (snake_case).
export type Departamento = {
  id: number
  codigo: string
  nome: string
  status: boolean
  criado_em?: string
}

export type Usuario = {
  id: number
  matricula?: string | null
  departamento_id: number
  nome: string
  email: string
  contato?: string | null
  perfil?: string
  status: boolean
  criado_em?: string
  departamento?: Departamento
}

export type Fornecedor = {
  id: number
  razao_social: string
  nome_fantasia?: string | null
  tipo_documento?: string | null
  cnpj?: string | null
  cpf?: string | null
  inscricao_estadual?: string | null
  nome_responsavel?: string | null
  fornecedor_matriz_id?: number | null
  matriz?: {
    id: number
    razao_social: string
    nome_fantasia?: string | null
    cnpj?: string | null
    cpf?: string | null
  } | null
  categorias?: Array<{
    id: number
    nome?: string
    descricao?: string
    reservada?: boolean
  }>
  endereco?: {
    pais?: string | null
    estado?: string | null
    cidade?: string | null
    cep?: string | null
    logradouro?: string | null
    numero?: string | null
    complemento?: string | null
    bairro?: string | null
  } | null
  email?: string | null
  telefone?: string | null
  status: boolean
  criado_em?: string
}

export type Categoria = {
  id: number
  nome: string
  status: boolean
  produtos_vinculados?: number
}

export type CondicaoPagamento = {
  id: number
  codigo: string
  descricao: string
  dias_medio?: number | null
  status: boolean
}

export type UnidadeMedida = {
  id: number
  sigla: string
  descricao?: string | null
  tipo?: string | null
  status: boolean
}

export type Produto = {
  id: number
  codigo: string
  nome: string
  descricao?: string | null
  categoria_id: number
  ncm?: string | null
  status: boolean
  categoria?: Categoria
}

export type SolicitacaoProduto = {
  id: number
  numero: number
  departamento_solicitante_id: number
  usuario_solicitante_id: number
  gerente_responsavel_id?: number | null
  justificativa: string
  status: string
  data_autorizacao?: string | null
  departamento_nome?: string
  solicitante_nome?: string
  itens?: Array<Record<string, unknown>>
  criado_em?: string
}

export type Cotacao = {
  id: number
  numero: number
  solicitacao_produto_id: number
  comprador_responsavel_id: number
  data_abertura?: string | null
  data_encerramento?: string | null
  fornecedores?: Array<Record<string, unknown>> | number[]
  convidados?: string
  status: string
  observacao?: string | null
  comprador_nome?: string
  empresa_nome?: string
  empresa?: { razao_social?: string; nome_fantasia?: string | null }
  origens?: Array<Record<string, unknown>>
  solicitacao_numero?: number
  total_convidados?: number
  total_respostas?: number
  itens?: Array<Record<string, unknown>>
  criado_em?: string
}

export type OrdemCompra = {
  id: number
  numero: number
  cotacao_id?: number | null
  solicitacao_produto_id: number
  fornecedor_id: number
  comprador_responsavel_id: number
  aprovador_id?: number | null
  condicao_pagamento_id: number
  valor_total?: number
  status: string
  observacao?: string | null
  fornecedor?: Fornecedor
  itens?: Array<Record<string, unknown>>
  criado_em?: string
}

export type NotaFiscal = {
  id: number
  chave_acesso: string
  serie: string
  numero: number
  fornecedor_id: number
  data_emissao: string
  valor_total?: number
  valor_produtos?: number
  valor_impostos?: number
  valor_frete?: number
  data_entrada?: string
  natureza_operacao?: string
  status: string
  xml_hash_sha256?: string
  fornecedor?: Fornecedor
  itens?: Array<Record<string, unknown>>
  ordens_compra?: Array<Record<string, unknown>>
  criado_em?: string
}

export const DepartamentosService = makeService<Departamento>('/departamentos')
export const UsuariosService = makeService<Usuario>('/usuarios')
export const FornecedoresService = {
  ...makeService<Fornecedor>('/fornecedores'),
  list: (): Promise<Fornecedor[]> => apiList<Fornecedor>('/fornecedores?per_page=all'),
}
export const CategoriasService = makeService<Categoria>('/categorias')
export const CondicoesPagamentoService = makeService<CondicaoPagamento>('/condicoes-pagamento')
export const UnidadesMedidaService = makeService<UnidadeMedida>('/unidades-medida')
export const ProdutosService = makeService<Produto>('/produtos')
export const SolicitacoesService = makeService<SolicitacaoProduto>('/solicitacoes')
export const CotacoesService = {
  ...makeService<Cotacao>('/cotacoes'),
  definirVencedor: (id: string | number, fornecedorId: number): Promise<Cotacao> =>
    apiMutate<Cotacao>(`/cotacoes/${id}/definir-vencedor`, 'POST', { fornecedor_id: fornecedorId }),
  gerarOrdemCompra: (id: string | number): Promise<OrdemCompra> =>
    apiMutate<OrdemCompra>(`/cotacoes/${id}/gerar-ordem-compra`, 'POST'),
  reenviarConvite: (id: string | number, fornecedorId: number): Promise<{ message: string; data: { token: string; link: string; full_url: string; fornecedor_id: number; fornecedor_nome: string; numero_envios: number } }> =>
    apiMutate(`/cotacoes/${id}/fornecedores/${fornecedorId}/reenviar-convite`, 'POST'),
}
export const OrdensCompraService = makeService<OrdemCompra>('/ordens-compra')
export const NotasEntradaService = makeService<NotaFiscal>('/notas-entrada')

export type HistoryItem = {
  id: string
  date: string
  user: string
  type?: 'creation' | 'edit' | 'status_change'
  actionLabel?: string
  description?: string
  changes?: Array<{
    field: string
    oldValue: string
    newValue: string
  }>
}

export const HistoricoService = {
  list: async (entidade: string, id: string | number): Promise<HistoryItem[]> => {
    const res = await apiRequest<any>(`/historico/${encodeURIComponent(entidade)}/${encodeURIComponent(id)}`)
    const items = unwrap<any>(res)
    return Array.isArray(items) ? items : []
  },
}

export type NotificacaoItem = {
  id: string
  type: 'info' | 'warning' | 'error' | 'success'
  categoria?: string
  title: string
  body: string
  time: string
  read: boolean
}

export const NotificacoesService = {
  list: async (): Promise<NotificacaoItem[]> => {
    try {
      const res = await apiRequest<{ data: NotificacaoItem[] } | NotificacaoItem[]>('/notificacoes')
      const items = unwrap(res)
      return Array.isArray(items) ? items : []
    } catch {
      return []
    }
  },
  count: async (): Promise<number> => {
    try {
      const res = await apiRequest<{ count: number }>('/notificacoes/count')
      return res?.count ?? 0
    } catch {
      return 0
    }
  },
  marcarLida: async (id: string | number): Promise<void> => {
    try {
      await apiRequest(`/notificacoes/${id}/lida`, { method: 'POST' })
      window.dispatchEvent(new Event('aquisio:notif-update'))
    } catch {
      // ignore
    }
  },
  marcarTodasLidas: async (): Promise<void> => {
    try {
      await apiRequest('/notificacoes/marcar-todas', { method: 'POST' })
      window.dispatchEvent(new Event('aquisio:notif-update'))
    } catch {
      // ignore
    }
  },
}

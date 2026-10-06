import { apiRequest } from './api'
import { onlyDigits } from '../utils/masks'

export type SaasCustomerStatus = 'ativo' | 'inativo' | 'suspenso'
export type SaasCustomerPlan = 'basico' | 'profissional' | 'enterprise'

export type SaasContact = {
  id?: number
  nome: string
  cargo?: string | null
  email: string
  telefone?: string | null
  principal?: boolean
}

export type SaasBilling = {
  tipo_pessoa: 'PF' | 'PJ'
  documento: string
  razao_social: string
  nome_fantasia?: string
  email: string
  inscricao_municipal?: string
  observacoes?: string
}

export type SaasAddress = {
  pais?: string
  estado?: string
  cidade?: string
  cep?: string
  logradouro?: string
  numero?: string
  complemento?: string
  bairro?: string
}

export type SaasCustomer = {
  id: number
  razao_social: string
  nome_fantasia?: string | null
  documento?: string | null
  status: SaasCustomerStatus
  plano: SaasCustomerPlan
  email?: string | null
  telefone?: string | null
  max_empresas: number
  max_matrizes: number
  max_filiais: number
  max_usuarios: number
  empresas_count?: number
  contatos?: SaasContact[]
  dados_faturamento?: SaasBilling | null
  endereco?: SaasAddress | null
  usuario_admin?: SaasAdmin | null
}

export type SaasAdmin = { id: number; nome: string; email: string; contato?: string | null; status: boolean; perfil: string }
export type SaasAdminUpdate = { id: number; nome?: string; email?: string; contato?: string | null; senha?: string; status?: boolean }
export type AdministratorOptions = {
  empresas: Array<{ id: number; razao_social: string; nome_fantasia?: string | null; estabelecimentos: Array<{ id: number; nome: string; matriz: boolean }>; departamentos: Array<{ id: number; nome: string }> }>
  usuarios: Array<{ id: number; nome: string; email: string; contato?: string | null }>
  requires_initial_empresa: boolean
}
export type AssignAdministratorPayload = {
  usuario_id?: number
  nome?: string
  email?: string
  senha?: string
  contato?: string | null
  empresa_id?: number
  estabelecimento_id?: number
  departamento_id?: number
  empresa_razao_social?: string
  empresa_nome_fantasia?: string | null
  empresa_cnpj?: string
  estabelecimento_codigo?: string
  estabelecimento_nome?: string
  departamento_codigo?: string
  departamento_nome?: string
}

export type SaasCustomerDraft = {
  razao_social: string
  nome_fantasia: string
  tipo_pessoa: 'PF' | 'PJ'
  documento: string
  email: string
  telefone: string
  contato_nome: string
  contato_cargo: string
  contato_email: string
  contato_telefone: string
  cep: string
  logradouro: string
  numero: string
  complemento: string
  bairro: string
  cidade: string
  estado: string
  plano: SaasCustomerPlan
  max_empresas: string
  max_matrizes: string
  max_filiais: string
  max_usuarios: string
  faturamento_tipo_pessoa: 'PF' | 'PJ'
  faturamento_documento: string
  faturamento_razao_social: string
  faturamento_nome_fantasia: string
  faturamento_email: string
  faturamento_inscricao_municipal: string
  status: SaasCustomerStatus
}

export const saasCustomerService = {
  async list(): Promise<SaasCustomer[]> {
    const response = await apiRequest<{ data: { data: SaasCustomer[] } }>('/admin/clientes-saas')
    return response.data.data
  },
  async show(id: number): Promise<SaasCustomer> {
    const response = await apiRequest<{ data: SaasCustomer }>(`/admin/clientes-saas/${id}`)
    return response.data
  },
  async create(input: SaasCustomerDraft): Promise<SaasCustomer> {
    const response = await apiRequest<{ data: SaasCustomer }>('/admin/clientes-saas', { method: 'POST', body: JSON.stringify(toPayload(input)) })
    return response.data
  },
  async update(id: number, input: Partial<SaasCustomerDraft>): Promise<SaasCustomer> {
    const response = await apiRequest<{ data: SaasCustomer }>(`/admin/clientes-saas/${id}`, { method: 'PUT', body: JSON.stringify(toPayload(input)) })
    return response.data
  },
  async updateWithAdmin(id: number, input: { razao_social: string; nome_fantasia: string; email: string; telefone: string; status: SaasCustomerStatus; usuario_admin?: SaasAdminUpdate }): Promise<SaasCustomer> {
    const response = await apiRequest<{ data: SaasCustomer }>(`/admin/clientes-saas/${id}`, { method: 'PUT', body: JSON.stringify({ ...input, telefone: input.telefone ? onlyDigits(input.telefone) : null, usuario_admin: input.usuario_admin ? { ...input.usuario_admin, contato: input.usuario_admin.contato ? onlyDigits(input.usuario_admin.contato) : null } : undefined }) })
    return response.data
  },
  async administratorOptions(id: number): Promise<AdministratorOptions> {
    const response = await apiRequest<{ data: AdministratorOptions }>(`/admin/clientes-saas/${id}/administrador-opcoes`)
    return response.data
  },
  async assignAdministrator(id: number, input: AssignAdministratorPayload): Promise<SaasCustomer> {
    const response = await apiRequest<{ data: SaasCustomer }>(`/admin/clientes-saas/${id}/administrador`, { method: 'POST', body: JSON.stringify(input) })
    return response.data
  },
}

function toPayload(input: Partial<SaasCustomerDraft>): Record<string, unknown> {
  return {
    ...(input.tipo_pessoa ? { tipo_pessoa: input.tipo_pessoa } : {}),
    ...(input.documento ? { documento: input.documento.replace(/\D/g, '') } : {}),
    razao_social: input.razao_social,
    nome_fantasia: input.nome_fantasia || null,
    email: input.email || null,
    telefone: input.telefone ? onlyDigits(input.telefone) : null,
    status: input.status,
    plano: input.plano,
    ...(input.max_empresas ? { max_empresas: Number(input.max_empresas) } : {}),
    ...(input.max_matrizes ? { max_matrizes: Number(input.max_matrizes) } : {}),
    ...(input.max_filiais ? { max_filiais: Number(input.max_filiais) } : {}),
    ...(input.max_usuarios ? { max_usuarios: Number(input.max_usuarios) } : {}),
    ...(input.contato_nome ? { contatos: [{ nome: input.contato_nome, cargo: input.contato_cargo || null, email: input.contato_email, telefone: input.contato_telefone ? onlyDigits(input.contato_telefone) : null, principal: true }] } : {}),
    ...(input.faturamento_documento ? { dados_faturamento: {
      tipo_pessoa: input.faturamento_tipo_pessoa,
      documento: input.faturamento_documento.replace(/\D/g, ''),
      razao_social: input.faturamento_razao_social,
      nome_fantasia: input.faturamento_nome_fantasia || null,
      email: input.faturamento_email,
      inscricao_municipal: input.faturamento_inscricao_municipal || null,
    } } : {}),
    endereco: {
    pais: 'Brasil', estado: input.estado?.toUpperCase(), cidade: input.cidade, cep: input.cep ? onlyDigits(input.cep) : null,
      logradouro: input.logradouro, numero: input.numero, complemento: input.complemento || null, bairro: input.bairro,
    },
  }
}

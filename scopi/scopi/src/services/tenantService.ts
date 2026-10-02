import { apiRequest } from './api'

export type Estabelecimento = {
  id: number
  empresa_id: number
  codigo: string
  nome: string
  cnpj: string
  matriz: boolean
  status: boolean
}

export type Empresa = {
  id: number
  razao_social: string
  nome_fantasia?: string | null
  cnpj: string
  status?: boolean
  estabelecimentos: Estabelecimento[]
}

export type AdminOverview = { empresas: number; empresas_ativas: number; estabelecimentos: number; usuarios: number }

export const tenantService = {
  async list(): Promise<Empresa[]> {
    const response = await apiRequest<{ data: Empresa[] }>('/auth/contextos')
    return response.data
  },

  async select(empresaId: number, estabelecimentoId?: number): Promise<void> {
    await apiRequest('/auth/contexto', {
      method: 'POST',
      body: JSON.stringify({ empresa_id: empresaId, estabelecimento_id: estabelecimentoId }),
    })
  },

  async createEmpresa(input: Pick<Empresa, 'razao_social' | 'nome_fantasia' | 'cnpj'>): Promise<Empresa> {
    const response = await apiRequest<{ data: Empresa }>('/admin/empresas', { method: 'POST', body: JSON.stringify(input) })
    return response.data
  },

  async createEstabelecimento(input: Omit<Estabelecimento, 'id' | 'empresa_id'>, empresaId: number): Promise<Estabelecimento> {
    const response = await apiRequest<{ data: Estabelecimento }>('/estabelecimentos', {
      method: 'POST',
      headers: { 'X-Empresa-Id': String(empresaId) },
      body: JSON.stringify(input),
    })
    return response.data
  },

  async listAdmin(): Promise<Empresa[]> {
    const response = await apiRequest<{ data: Empresa[] | { data: Empresa[] } }>('/admin/empresas')
    const data = Array.isArray(response.data) ? response.data : response.data.data
    return Promise.all(data.map(async (empresa) => ({
      ...empresa,
      estabelecimentos: await this.listEstabelecimentos(empresa.id),
    })))
  },

  async overview(): Promise<AdminOverview> {
    const response = await apiRequest<{ data: AdminOverview }>('/admin/visao-global')
    return response.data
  },

  async listEstabelecimentos(empresaId: number): Promise<Estabelecimento[]> {
    const response = await apiRequest<{ data: Estabelecimento[] }>(`/admin/empresas/${empresaId}/estabelecimentos`)
    return response.data
  },

  async createAdminEstabelecimento(empresaId: number, input: Omit<Estabelecimento, 'id' | 'empresa_id'>): Promise<Estabelecimento> {
    const response = await apiRequest<{ data: Estabelecimento }>(`/admin/empresas/${empresaId}/estabelecimentos`, {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return response.data
  },

  async updateEmpresa(id: number, input: Partial<Pick<Empresa, 'razao_social' | 'nome_fantasia' | 'cnpj' | 'status'>>): Promise<Empresa> {
    const response = await apiRequest<{ data: Empresa }>(`/admin/empresas/${id}`, { method: 'PUT', body: JSON.stringify(input) })
    return response.data
  },

  async deleteEmpresa(id: number): Promise<void> {
    await apiRequest(`/admin/empresas/${id}`, { method: 'DELETE' })
  },

  async updateAdminEstabelecimento(empresaId: number, id: number, input: Partial<Omit<Estabelecimento, 'id' | 'empresa_id'>>): Promise<Estabelecimento> {
    const response = await apiRequest<{ data: Estabelecimento }>(`/admin/empresas/${empresaId}/estabelecimentos/${id}`, { method: 'PUT', body: JSON.stringify(input) })
    return response.data
  },

  async deleteAdminEstabelecimento(empresaId: number, id: number): Promise<void> {
    await apiRequest(`/admin/empresas/${empresaId}/estabelecimentos/${id}`, { method: 'DELETE' })
  },
}

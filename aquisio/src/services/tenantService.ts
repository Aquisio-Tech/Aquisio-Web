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
  selectable?: boolean
  estabelecimentos: Estabelecimento[]
}

export type AdminOverview = { empresas: number; empresas_ativas: number; estabelecimentos: number; usuarios: number }

export type OnboardingInput = {
  razao_social: string
  nome_fantasia?: string
  cnpj: string
  codigo_estabelecimento?: string
  nome_estabelecimento: string
}

export type OnboardingResponse = {
  empresa: Empresa
  estabelecimento: Estabelecimento
  usuario?: { id: number; departamento_id: number; departamento?: unknown }
  contexto: { empresa_id: number; estabelecimento_id: number }
}
export type EffectiveTenantContext = { empresa?: Empresa | null; estabelecimento?: Estabelecimento | null; empresa_id?: number | null; estabelecimento_id?: number | null }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/**
 * A empresa returned by some endpoints does not eager-load establishments.
 * Keep that response usable without treating a missing context as valid.
 */
export function normalizeEmpresa(value: unknown): Empresa {
  if (!isRecord(value) || typeof value.id !== 'number') {
    throw new Error('A resposta de contexto contém uma empresa inválida.')
  }

  return {
    ...value,
    id: value.id,
    razao_social: typeof value.razao_social === 'string' ? value.razao_social : '',
    cnpj: typeof value.cnpj === 'string' ? value.cnpj : '',
    estabelecimentos: Array.isArray(value.estabelecimentos) ? value.estabelecimentos as Estabelecimento[] : [],
  } as Empresa
}

export const tenantService = {
  async list(): Promise<{ empresas: Empresa[]; contexto?: EffectiveTenantContext }> {
    const response = await apiRequest<{ data?: Empresa[]; contextos?: Empresa[]; contexto?: EffectiveTenantContext } | Empresa[]>('/auth/contextos')
    const data = Array.isArray(response) ? response : response.data ?? response.contextos
    if (!Array.isArray(data)) throw new Error('A resposta de contexto não contém uma lista de empresas.')
    return { empresas: data.map(normalizeEmpresa), contexto: Array.isArray(response) ? undefined : response.contexto }
  },

  async select(empresaId: number, estabelecimentoId?: number): Promise<EffectiveTenantContext> {
    const response = await apiRequest<{ data: EffectiveTenantContext }>('/auth/contexto', {
      method: 'POST',
      includeTenantContext: false,
      body: JSON.stringify({ empresa_id: empresaId, estabelecimento_id: estabelecimentoId }),
    })
    return response.data
  },

  async completeOnboarding(input: OnboardingInput): Promise<OnboardingResponse> {
    const response = await apiRequest<{ data?: OnboardingResponse } & Partial<OnboardingResponse>>('/onboarding/empresa', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    const data = response.data ?? response
    if (!isRecord(data) || !isRecord(data.empresa) || !isRecord(data.estabelecimento)) {
      throw new Error('A resposta do onboarding não contém o contexto criado.')
    }

    const empresa = normalizeEmpresa(data.empresa)
    const estabelecimento = data.estabelecimento as Estabelecimento
    if (typeof estabelecimento.id !== 'number' || typeof estabelecimento.empresa_id !== 'number') {
      throw new Error('A resposta do onboarding contém um estabelecimento inválido.')
    }

    return { ...data, empresa: { ...empresa, estabelecimentos: [estabelecimento] }, estabelecimento } as OnboardingResponse
  },

  async createEmpresa(input: Pick<Empresa, 'razao_social' | 'nome_fantasia' | 'cnpj'> & { codigo_estabelecimento?: string; nome_estabelecimento?: string }): Promise<Empresa> {
    const response = await apiRequest<{ data: Empresa }>('/empresas', {
      method: 'POST',
      body: JSON.stringify({
        ...input,
        nome_estabelecimento: input.nome_estabelecimento || input.nome_fantasia || input.razao_social,
      }),
    })
    return response.data
  },

  async createEmpresaAdmin(input: {
    razao_social: string
    nome_fantasia?: string | null
    cnpj: string
    status?: boolean
    cliente_saas_id: number
  }): Promise<Empresa> {
    const response = await apiRequest<{ data: Empresa }>('/admin/empresas', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return response.data
  },

  async listEstabelecimentosTenant(empresaId: number, incluirInativos = true): Promise<Estabelecimento[]> {
    const query = incluirInativos ? '?incluir_inativos=1' : ''
    const response = await apiRequest<{ data: Estabelecimento[] }>(`/estabelecimentos${query}`, {
      includeTenantContext: false,
      headers: { 'X-Empresa-Id': String(empresaId) },
    })
    return response.data
  },

  async createEstabelecimento(input: Omit<Estabelecimento, 'id' | 'empresa_id'>, empresaId: number): Promise<Estabelecimento> {
    const response = await apiRequest<{ data: Estabelecimento }>('/estabelecimentos', {
      method: 'POST',
      includeTenantContext: false,
      headers: { 'X-Empresa-Id': String(empresaId) },
      body: JSON.stringify(input),
    })
    return response.data
  },

  async updateEstabelecimentoTenant(empresaId: number, id: number, input: Partial<Omit<Estabelecimento, 'id' | 'empresa_id'>>): Promise<Estabelecimento> {
    const response = await apiRequest<{ data: Estabelecimento }>(`/estabelecimentos/${id}`, {
      method: 'PUT',
      includeTenantContext: false,
      headers: { 'X-Empresa-Id': String(empresaId) },
      body: JSON.stringify(input),
    })
    return response.data
  },

  async deleteEstabelecimentoTenant(empresaId: number, id: number): Promise<void> {
    await apiRequest(`/estabelecimentos/${id}`, {
      method: 'DELETE',
      includeTenantContext: false,
      headers: { 'X-Empresa-Id': String(empresaId) },
    })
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

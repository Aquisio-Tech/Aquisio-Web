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
  estabelecimentos: Estabelecimento[]
}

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
}

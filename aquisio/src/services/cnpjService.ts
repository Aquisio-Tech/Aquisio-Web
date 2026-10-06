export interface CnpjCompany {
  razao_social?: string
  nome_fantasia?: string
  logradouro?: string
  numero?: string
  complemento?: string
  bairro?: string
  municipio?: string
  uf?: string
  cep?: string
  telefone?: string
}

import { apiRequest } from './api'

export async function lookupCnpj(cnpj: string, signal?: AbortSignal): Promise<CnpjCompany | null> {
  const data = await apiRequest<CnpjCompany>(`/cnpj/${cnpj.replace(/\D/g, '')}`, { signal })
  if (!data || typeof data !== 'object') {
    throw new Error('A consulta do CNPJ não retornou dados do estabelecimento.')
  }
  return data
}

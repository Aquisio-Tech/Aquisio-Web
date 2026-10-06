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

type CnpjWsResponse = {
  razao_social?: string
  estabelecimento?: {
    nome_fantasia?: string
    logradouro?: string
    numero?: string
    complemento?: string
    bairro?: string
    cep?: string
    cidade?: { nome?: string }
    estado?: { sigla?: string }
    ddd1?: string
    telefone1?: string
  }
}

export async function lookupCnpj(cnpj: string, signal?: AbortSignal): Promise<CnpjCompany | null> {
  const response = await fetch(`https://publica.cnpj.ws/cnpj/${cnpj.replace(/\D/g, '')}`, { signal })
  if (!response.ok) throw new Error('Não foi possível consultar o CNPJ.')
  let data: CnpjWsResponse
  try {
    data = await response.json() as CnpjWsResponse
  } catch {
    throw new Error('A consulta do CNPJ retornou uma resposta inválida.')
  }
  const estabelecimento = data?.estabelecimento
  if (!data || typeof data !== 'object' || !estabelecimento) {
    throw new Error('A consulta do CNPJ não retornou dados do estabelecimento.')
  }
  const telefone = estabelecimento?.ddd1 && estabelecimento.telefone1
    ? `${estabelecimento.ddd1}${estabelecimento.telefone1}`
    : estabelecimento?.telefone1
  return {
    razao_social: data.razao_social,
    nome_fantasia: estabelecimento?.nome_fantasia,
    logradouro: estabelecimento?.logradouro,
    numero: estabelecimento?.numero,
    complemento: estabelecimento?.complemento,
    bairro: estabelecimento?.bairro,
    municipio: estabelecimento?.cidade?.nome,
    uf: estabelecimento?.estado?.sigla,
    cep: estabelecimento?.cep,
    telefone,
  }
}

export interface ViaCepAddress {
  logradouro: string
  bairro: string
  localidade: string
  uf: string
  erro?: boolean
}

export async function lookupCep(cep: string, signal?: AbortSignal): Promise<ViaCepAddress | null> {
  const response = await fetch(`https://viacep.com.br/ws/${cep.replace(/\D/g, '')}/json/`, { signal })
  if (!response.ok) throw new Error('Não foi possível consultar o CEP.')
  const data = await response.json() as ViaCepAddress
  if (data.erro) return null
  return data
}

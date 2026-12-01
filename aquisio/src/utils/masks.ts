export function onlyDigits(value?: string | null): string {
  return String(value ?? '').replace(/\D/g, '')
}

export function maskCpfCnpj(value?: string | null, type?: 'CPF' | 'CNPJ'): string {
  const safe = String(value ?? '')
  const documentType = type ?? (onlyDigits(safe).length <= 11 ? 'CPF' : 'CNPJ')
  const digits = onlyDigits(safe).slice(0, documentType === 'CPF' ? 11 : 14)

  if (documentType === 'CPF') {
    return digits.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
  }

  return digits.replace(/(\d{2})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1/$2').replace(/(\d{4})(\d{1,2})$/, '$1-$2')
}

export function maskCnpj(value?: string | null): string {
  return maskCpfCnpj(value, 'CNPJ')
}

export function maskCpf(value?: string | null): string {
  return maskCpfCnpj(value, 'CPF')
}

export function maskCep(value?: string | null): string {
  return onlyDigits(value).slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2')
}

export function maskTelefone(value?: string | null): string {
  const digits = onlyDigits(value).slice(0, 11)
  if (digits.length <= 10) return digits.replace(/(\d{2})(\d{4})(\d{1,4})/, '($1) $2-$3')
  return digits.replace(/(\d{2})(\d{5})(\d{1,4})/, '($1) $2-$3')
}

export const maskPhone = maskTelefone

export function normalizeDocument(value: string): string {
  return onlyDigits(value).slice(0, 14)
}

export function normalizeAddressPayload<T extends Record<string, unknown>>(value: T): T {
  const result = { ...value }
  for (const key of ['cep', 'telefone', 'contato_telefone', 'cnpj', 'cpf', 'documento', 'faturamento_documento']) {
    if (key in result && typeof result[key] === 'string') {
      Object.assign(result, { [key]: onlyDigits(result[key] as string) })
    }
  }
  return result
}

export function maskBrl(value: string): string {
  const digits = onlyDigits(value)
  if (!digits) return ''
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(digits) / 100)
}

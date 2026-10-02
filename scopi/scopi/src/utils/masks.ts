export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '')
}

export function maskCpfCnpj(value: string, type?: 'CPF' | 'CNPJ'): string {
  const digits = onlyDigits(value).slice(0, type === 'CPF' ? 11 : 14)
  if (type === 'CPF' || digits.length <= 11) {
    return digits.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
  }
  return digits.replace(/(\d{2})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1/$2').replace(/(\d{4})(\d{1,2})$/, '$1-$2')
}

export function maskCnpj(value: string): string {
  return maskCpfCnpj(value, 'CNPJ')
}

export function maskCep(value: string): string {
  return onlyDigits(value).slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2')
}

export function maskBrl(value: string): string {
  const digits = onlyDigits(value)
  if (!digits) return ''
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(digits) / 100)
}

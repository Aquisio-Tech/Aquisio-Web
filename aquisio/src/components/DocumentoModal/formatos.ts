/* Formatação usada pelos painéis de documento. */

const moedaFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function moeda(valor: unknown): string {
  const n = Number(valor ?? 0)
  return moedaFmt.format(Number.isFinite(n) ? n : 0)
}

export function numero(valor: unknown, maxDecimais = 3): string {
  const n = Number(valor ?? 0)
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: maxDecimais }).format(Number.isFinite(n) ? n : 0)
}

export function percentual(valor: unknown): string {
  const n = Number(valor ?? 0)
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(Number.isFinite(n) ? n : 0)}%`
}

/** "2026-10-25" ou ISO completo → "25/10/2026". */
export function dataBR(valor: unknown): string {
  if (!valor) return ''
  const texto = String(valor)
  const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`
  return texto
}

/** Data/hora ISO → "25/10/2026 14:32". */
export function dataHoraBR(valor: unknown): string {
  if (!valor) return ''
  const d = new Date(String(valor))
  if (Number.isNaN(d.getTime())) return dataBR(valor)
  return `${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
}

/** "2026-10-25T00:00:00Z" → "2026-10-25" (valor de <input type="date">). */
export function dataISO(valor: unknown): string {
  if (!valor) return ''
  const iso = String(valor).match(/^(\d{4}-\d{2}-\d{2})/)
  return iso ? iso[1] : ''
}

export function hojeISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function somarDiasISO(iso: string, dias: number): string {
  const [a, m, d] = iso.split('-').map(Number)
  const data = new Date(a, m - 1, d + dias)
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
}

/**
 * Código de documento com o ANO DO PRÓPRIO DOCUMENTO.
 * (Os mappers antigos usavam o ano corrente: em 2027 a COT-2026-001 viraria COT-2027-001.)
 */
export function codigoDocumento(prefixo: string, numeroDoc: unknown, ...datas: unknown[]): string {
  const data = datas.find(Boolean)
  const ano = data ? String(data).slice(0, 4) : String(new Date().getFullYear())
  const num = String(Number(numeroDoc ?? 0) || 0).padStart(3, '0')
  return `${prefixo}-${/^\d{4}$/.test(ano) ? ano : new Date().getFullYear()}-${num}`
}

/** Converte texto digitado ("1.250,50", "12,5", "3") em número; NaN se vazio/inválido. */
export function lerNumero(texto: string): number {
  const limpo = String(texto ?? '').replace(/\s|R\$|%/g, '').trim()
  if (!limpo) return NaN
  const normal = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(limpo) ? limpo.replace(/\./g, '') : limpo
  const n = Number(normal)
  return Number.isFinite(n) ? n : NaN
}

/** Número para campo de edição: 1250.5 → "1250,5". */
export function paraCampo(valor: unknown, decimais?: number): string {
  if (valor === null || valor === undefined || valor === '') return ''
  const n = Number(valor)
  if (!Number.isFinite(n)) return ''
  return (decimais === undefined ? String(n) : n.toFixed(decimais)).replace('.', ',')
}

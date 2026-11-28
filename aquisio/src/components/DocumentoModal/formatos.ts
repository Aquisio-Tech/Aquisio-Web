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
 * Código padronizado de documento sem hífen (ex.: SOL20260001, COT20260001, OC20260001),
 * utilizando o exercício/ano do próprio documento.
 */
export function codigoDocumento(prefixo: string, numeroDoc: unknown, ...fontesExercicio: unknown[]): string {
  const pref = String(prefixo ?? '').replace(/-/g, '').trim().toUpperCase()
  if (typeof numeroDoc === 'string' && /^(?:SOL|COT|OC)-?\d{4}-?\d+$/i.test(numeroDoc.trim())) {
    const m = numeroDoc.trim().match(/^(SOL|COT|OC)-?(\d{4})-?(\d+)$/i)!
    return `${m[1].toUpperCase()}${m[2]}${m[3].padStart(4, '0')}`
  }

  const numBruto = Math.max(0, Math.trunc(Number(numeroDoc ?? 0) || 0))
  // Evita duplicar o ano caso receba número legado no formato AAAANNNN (ex.: 20260001)
  if (numBruto >= 19000000 && numBruto <= 21009999) {
    const anoEmbutido = Math.trunc(numBruto / 10000)
    const seq = numBruto % 10000
    return `${pref}${anoEmbutido}${String(seq).padStart(4, '0')}`
  }

  let ano = new Date().getFullYear()
  for (const fonte of fontesExercicio) {
    if (fonte === null || fonte === undefined || fonte === '') continue
    const m = String(fonte).trim().match(/^(\d{4})/)
    if (m) {
      const candidato = Number(m[1])
      if (candidato >= 1900 && candidato <= 2100) {
        ano = candidato
        break
      }
    }
  }

  return `${pref}${ano}${String(numBruto).padStart(4, '0')}`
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

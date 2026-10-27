import type { DataTableRow } from '../components/DataTable'

/** Texto de uma célula da DataTable (string, número, link ou status). */
function textoCelula(celula: unknown): string {
  if (celula === null || celula === undefined) return ''
  if (typeof celula === 'string' || typeof celula === 'number') return String(celula)
  if (typeof celula === 'object' && 'label' in celula) return String((celula as { label: unknown }).label ?? '')
  return ''
}

function campo(valor: string): string {
  // Evita injeção de fórmula ao abrir no Excel (=, +, -, @ no começo da célula).
  const seguro = /^[=+\-@]/.test(valor) ? `'${valor}` : valor
  return /[";\n\r]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro
}

/**
 * Baixa as linhas visíveis (já filtradas) como CSV separado por ponto e vírgula,
 * com BOM UTF-8 para o Excel em português abrir acentos e colunas certos.
 */
export function exportarCsv(nomeArquivo: string, cabecalho: string[], linhas: DataTableRow[]): void {
  const corpo = [cabecalho, ...linhas.map((l) => l.cells.map(textoCelula))].map((cols) => cols.map(campo).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['﻿', corpo], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = nomeArquivo
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

import type { DataTableRow } from '../components/DataTable'

export type ValorCelulaPlanilha =
  | string
  | number
  | boolean
  | null
  | undefined
  | { type?: string; label?: unknown }

export interface AbaPlanilha {
  nome?: string
  cabecalho: string[]
  linhas: ValorCelulaPlanilha[][]
}

const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const MAX_CARACTERES_CELULA = 32767
const CARACTERES_PROIBIDOS_ABA = /[\\/?*[\]:]/g
const CARACTERES_INVALIDOS_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g
const PADRAO_MOEDA_BRL = /^\s*(-)?\s*R\$[\s\u00A0]*(-)?\s*(\d{1,3}(?:\.\d{3})*|\d+)(?:,(\d{1,4}))?\s*$/

const encoder = new TextEncoder()

const TABELA_CRC32 = (() => {
  const tabela = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let j = 0; j < 8; j++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    tabela[i] = c >>> 0
  }
  return tabela
})()

function calcularCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (let i = 0; i < bytes.length; i++) {
    crc = TABELA_CRC32[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function limparXml(texto: string): string {
  return texto.replace(CARACTERES_INVALIDOS_XML, '').slice(0, MAX_CARACTERES_CELULA)
}

function escaparXml(texto: string): string {
  return limparXml(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function colunaParaLetra(indice: number): string {
  let n = indice + 1
  let letras = ''
  while (n > 0) {
    const resto = (n - 1) % 26
    letras = String.fromCharCode(65 + resto) + letras
    n = Math.floor((n - 1) / 26)
  }
  return letras
}

function sanitizarNomeAba(nome: string | undefined, usadas: Set<string>, indice: number): string {
  const base = (nome ?? '')
    .replace(CARACTERES_PROIBIDOS_ABA, ' ')
    .replace(/^'+|'+$/g, '')
    .trim()
  let candidato = (base || `Planilha ${indice + 1}`).slice(0, 31).trim() || `Planilha ${indice + 1}`

  if (!usadas.has(candidato.toLowerCase())) {
    usadas.add(candidato.toLowerCase())
    return candidato
  }

  let sufixo = 2
  while (sufixo < 1000) {
    const tag = ` (${sufixo})`
    const recortado = `${candidato.slice(0, 31 - tag.length)}${tag}`
    if (!usadas.has(recortado.toLowerCase())) {
      usadas.add(recortado.toLowerCase())
      return recortado
    }
    sufixo++
  }

  return `Planilha ${indice + 1}`
}

function normalizarNomeArquivo(nomeArquivo: string): string {
  const limpo = nomeArquivo.trim().replace(/[\\/:*?"<>|]+/g, '-')
  if (!limpo) return 'exportacao.xlsx'
  if (/\.xlsx$/i.test(limpo)) return limpo
  return `${limpo.replace(/\.csv$/i, '')}.xlsx`
}

type CelulaConvertida =
  | { tipo: 'n'; valor: number; estilo: 3 | 4; largura: number }
  | { tipo: 's'; valor: string; estilo: 1; largura: number }

function interpretarCelula(valor: ValorCelulaPlanilha): CelulaConvertida {
  if (valor === null || valor === undefined) {
    return { tipo: 's', valor: '', estilo: 1, largura: 0 }
  }
  if (typeof valor === 'boolean') {
    const texto = valor ? 'Sim' : 'Não'
    return { tipo: 's', valor: texto, estilo: 1, largura: texto.length }
  }
  if (typeof valor === 'number') {
    if (!Number.isFinite(valor)) {
      return { tipo: 's', valor: '', estilo: 1, largura: 0 }
    }
    const texto = String(valor)
    return { tipo: 'n', valor, estilo: 3, largura: texto.length }
  }
  if (typeof valor === 'object' && 'label' in valor) {
    return interpretarCelula((valor as { label?: unknown }).label as ValorCelulaPlanilha)
  }

  const texto = String(valor)
  const brl = texto.match(PADRAO_MOEDA_BRL)
  if (brl) {
    const negativo = Boolean(brl[1] || brl[2])
    const inteiro = brl[3].replace(/\./g, '')
    const decimal = brl[4] ?? '0'
    const num = (negativo ? -1 : 1) * Number(`${inteiro}.${decimal}`)
    if (Number.isFinite(num)) {
      return { tipo: 'n', valor: num, estilo: 4, largura: Math.max(texto.trim().length, 12) }
    }
  }

  const maxLinha = texto.split(/\r?\n/).reduce((max, linha) => Math.max(max, linha.length), 0)
  return { tipo: 's', valor: texto, estilo: 1, largura: maxLinha }
}

function gerarXmlStyles(): string {
  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    '<numFmts count="1">',
    '<numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00"/>',
    '</numFmts>',
    '<fonts count="2">',
    '<font><sz val="11"/><name val="Calibri"/><color rgb="FF0F172A"/></font>',
    '<font><b/><sz val="11"/><name val="Calibri"/><color rgb="FF1E293B"/></font>',
    '</fonts>',
    '<fills count="3">',
    '<fill><patternFill patternType="none"/></fill>',
    '<fill><patternFill patternType="gray125"/></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/><bgColor indexed="64"/></patternFill></fill>',
    '</fills>',
    '<borders count="3">',
    '<border><left/><right/><top/><bottom/><diagonal/></border>',
    '<border><left style="thin"><color rgb="FFE2E8F0"/></left><right style="thin"><color rgb="FFE2E8F0"/></right><top style="thin"><color rgb="FFE2E8F0"/></top><bottom style="thin"><color rgb="FFE2E8F0"/></bottom><diagonal/></border>',
    '<border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="medium"><color rgb="FF94A3B8"/></bottom><diagonal/></border>',
    '</borders>',
    '<cellStyleXfs count="1">',
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>',
    '</cellStyleXfs>',
    '<cellXfs count="5">',
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>',
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>',
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>',
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>',
    '</cellXfs>',
    '<cellStyles count="1">',
    '<cellStyle name="Normal" xfId="0" builtinId="0"/>',
    '</cellStyles>',
    '</styleSheet>',
  ].join('')
}

function gerarXmlWorksheet(aba: AbaPlanilha): string {
  const numCols = Math.max(
    aba.cabecalho.length,
    ...aba.linhas.map((linha) => linha.length),
    1,
  )
  const larguras = new Array<number>(numCols).fill(10)

  for (let c = 0; c < aba.cabecalho.length; c++) {
    larguras[c] = Math.max(larguras[c], aba.cabecalho[c].length + 4)
  }

  const linhasXml: string[] = []

  const celulasCabecalho: string[] = []
  for (let c = 0; c < aba.cabecalho.length; c++) {
    const ref = `${colunaParaLetra(c)}1`
    celulasCabecalho.push(
      `<c r="${ref}" t="inlineStr" s="2"><is><t xml:space="preserve">${escaparXml(aba.cabecalho[c])}</t></is></c>`,
    )
  }
  linhasXml.push(`<row r="1" ht="24" customHeight="1">${celulasCabecalho.join('')}</row>`)

  for (let r = 0; r < aba.linhas.length; r++) {
    const rowNumber = r + 2
    const row = aba.linhas[r]
    const celulas: string[] = []

    for (let c = 0; c < Math.max(aba.cabecalho.length, row.length); c++) {
      const ref = `${colunaParaLetra(c)}${rowNumber}`
      const info = interpretarCelula(row[c])
      larguras[c] = Math.max(larguras[c], info.largura + 3)

      if (info.tipo === 'n') {
        celulas.push(`<c r="${ref}" t="n" s="${info.estilo}"><v>${info.valor}</v></c>`)
      } else {
        celulas.push(
          `<c r="${ref}" t="inlineStr" s="1"><is><t xml:space="preserve">${escaparXml(info.valor)}</t></is></c>`,
        )
      }
    }

    linhasXml.push(`<row r="${rowNumber}" ht="20" customHeight="1">${celulas.join('')}</row>`)
  }

  const ultimaColuna = colunaParaLetra(numCols - 1)
  const totalLinhas = aba.linhas.length + 1
  const colsXml = larguras
    .map((largura, idx) => {
      const ajustada = Math.min(Math.max(largura, 10), 48)
      return `<col min="${idx + 1}" max="${idx + 1}" width="${ajustada}" customWidth="1"/>`
    })
    .join('')

  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    `<dimension ref="A1:${ultimaColuna}${totalLinhas}"/>`,
    '<sheetViews>',
    '<sheetView workbookViewId="0">',
    '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>',
    '</sheetView>',
    '</sheetViews>',
    '<sheetFormatPr defaultRowHeight="20"/>',
    `<cols>${colsXml}</cols>`,
    `<sheetData>${linhasXml.join('')}</sheetData>`,
    aba.cabecalho.length > 0 ? `<autoFilter ref="A1:${ultimaColuna}1"/>` : '',
    '</worksheet>',
  ].join('')
}

interface EntradaZip {
  nomeBytes: Uint8Array
  dados: Uint8Array
  crc: number
  offset: number
}

function empacotarZip(arquivos: Array<{ caminho: string; conteudo: string }>, data = new Date()): Uint8Array {
  const ano = Math.max(0, data.getFullYear() - 1980)
  const dosData = (ano << 9) | ((data.getMonth() + 1) << 5) | data.getDate()
  const dosHora = (data.getHours() << 11) | (data.getMinutes() << 5) | Math.floor(data.getSeconds() / 2)

  const entradas: EntradaZip[] = []
  let tamanhoLocal = 0
  let tamanhoCentral = 0

  for (const arquivo of arquivos) {
    const nomeBytes = encoder.encode(arquivo.caminho)
    const dados = encoder.encode(arquivo.conteudo)
    const crc = calcularCrc32(dados)
    entradas.push({ nomeBytes, dados, crc, offset: tamanhoLocal })
    tamanhoLocal += 30 + nomeBytes.length + dados.length
    tamanhoCentral += 46 + nomeBytes.length
  }

  const totalBytes = tamanhoLocal + tamanhoCentral + 22
  const saida = new Uint8Array(totalBytes)
  const view = new DataView(saida.buffer)
  let pos = 0

  for (const entrada of entradas) {
    view.setUint32(pos, 0x04034b50, true)
    view.setUint16(pos + 4, 20, true)
    view.setUint16(pos + 6, 0x0800, true)
    view.setUint16(pos + 8, 0, true)
    view.setUint16(pos + 10, dosHora, true)
    view.setUint16(pos + 12, dosData, true)
    view.setUint32(pos + 14, entrada.crc, true)
    view.setUint32(pos + 18, entrada.dados.length, true)
    view.setUint32(pos + 22, entrada.dados.length, true)
    view.setUint16(pos + 26, entrada.nomeBytes.length, true)
    view.setUint16(pos + 28, 0, true)
    saida.set(entrada.nomeBytes, pos + 30)
    pos += 30 + entrada.nomeBytes.length
    saida.set(entrada.dados, pos)
    pos += entrada.dados.length
  }

  const offsetCentral = pos

  for (const entrada of entradas) {
    view.setUint32(pos, 0x02014b50, true)
    view.setUint16(pos + 4, 20, true)
    view.setUint16(pos + 6, 20, true)
    view.setUint16(pos + 8, 0x0800, true)
    view.setUint16(pos + 10, 0, true)
    view.setUint16(pos + 12, dosHora, true)
    view.setUint16(pos + 14, dosData, true)
    view.setUint32(pos + 16, entrada.crc, true)
    view.setUint32(pos + 20, entrada.dados.length, true)
    view.setUint32(pos + 24, entrada.dados.length, true)
    view.setUint16(pos + 28, entrada.nomeBytes.length, true)
    view.setUint16(pos + 30, 0, true)
    view.setUint16(pos + 32, 0, true)
    view.setUint16(pos + 34, 0, true)
    view.setUint16(pos + 36, 0, true)
    view.setUint32(pos + 38, 0, true)
    view.setUint32(pos + 42, entrada.offset, true)
    saida.set(entrada.nomeBytes, pos + 46)
    pos += 46 + entrada.nomeBytes.length
  }

  view.setUint32(pos, 0x06054b50, true)
  view.setUint16(pos + 4, 0, true)
  view.setUint16(pos + 6, 0, true)
  view.setUint16(pos + 8, entradas.length, true)
  view.setUint16(pos + 10, entradas.length, true)
  view.setUint32(pos + 12, tamanhoCentral, true)
  view.setUint32(pos + 16, offsetCentral, true)
  view.setUint16(pos + 20, 0, true)

  return saida
}

/** Constrói os bytes de uma pasta de trabalho Excel (.xlsx / OOXML) válida sem dependências externas. */
export function construirXlsxBytes(abas: AbaPlanilha[]): Uint8Array {
  const listaAbas = abas.length > 0 ? abas : [{ nome: 'Dados', cabecalho: [], linhas: [] }]
  const nomesUsados = new Set<string>()
  const nomesAbas = listaAbas.map((aba, i) => sanitizarNomeAba(aba.nome, usadasParaNome(nomesUsados), i))

  const overridesPlanilhas = listaAbas
    .map(
      (_aba, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join('')

  const relsPlanilhas = listaAbas
    .map(
      (_aba, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
    )
    .join('')

  const sheetsXml = nomesAbas
    .map((nome, i) => `<sheet name="${escaparXml(nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
    .join('')

  const arquivos: Array<{ caminho: string; conteudo: string }> = [
    {
      caminho: '[Content_Types].xml',
      conteudo:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        overridesPlanilhas +
        '</Types>',
    },
    {
      caminho: '_rels/.rels',
      conteudo:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>',
    },
    {
      caminho: 'xl/workbook.xml',
      conteudo:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        `<sheets>${sheetsXml}</sheets>` +
        '</workbook>',
    },
    {
      caminho: 'xl/_rels/workbook.xml.rels',
      conteudo:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        relsPlanilhas +
        `<Relationship Id="rId${listaAbas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        '</Relationships>',
    },
    {
      caminho: 'xl/styles.xml',
      conteudo: gerarXmlStyles(),
    },
    ...listaAbas.map((aba, i) => ({
      caminho: `xl/worksheets/sheet${i + 1}.xml`,
      conteudo: gerarXmlWorksheet(aba),
    })),
  ]

  return empacotarZip(arquivos)
}

function usadasParaNome(set: Set<string>): Set<string> {
  return set
}

/** Baixa uma planilha .xlsx com uma ou mais abas para o usuário. */
export function baixarXlsx(nomeArquivo: string, abas: AbaPlanilha[]): void {
  const bytes = construirXlsxBytes(abas)
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  const url = URL.createObjectURL(new Blob([buffer], { type: MIME_XLSX }))
  const link = document.createElement('a')
  link.href = url
  link.download = normalizarNomeArquivo(nomeArquivo)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Baixa uma tabela arbitrária (listas de itens, Superadmin, comparativos) em .xlsx. */
export function exportarTabelaXlsx(
  nomeArquivo: string,
  cabecalho: string[],
  linhas: ValorCelulaPlanilha[][],
  nomeAba = 'Dados',
): void {
  baixarXlsx(nomeArquivo, [{ nome: nomeAba, cabecalho, linhas }])
}

/** Baixa as linhas visíveis (já filtradas) de uma DataTable como planilha .xlsx. */
export function exportarDataTableXlsx(
  nomeArquivo: string,
  cabecalho: string[],
  linhas: DataTableRow[],
  nomeAba = 'Dados',
): void {
  exportarTabelaXlsx(
    nomeArquivo,
    cabecalho,
    linhas.map((linha) => linha.cells as ValorCelulaPlanilha[]),
    nomeAba,
  )
}

import { apiRequest } from './api'

export type NFeItemExtraido = {
  numero: number
  descricao: string
  quantidade: number
  preco_unitario: number
  subtotal: number
  ncm?: string | null
  cfop?: string | null
}

export type NFeExtraida = {
  chave_acesso: string
  numero: string
  serie: string
  cnpj_emitente: string
  data_emissao: string
  valor_total: number
  itens: NFeItemExtraido[]
}

export type ImportarXmlResponse = {
  data: Record<string, unknown>
  xml_path: string
  divergencias: string[]
}

const MAX_BYTES = 2 * 1024 * 1024 // 2M — mesmo teto do backend/nginx/PHP

function textoDe(tag: Element | null | undefined, nome: string): string {
  const el = tag?.getElementsByTagName(nome)?.item(0)
  return el?.textContent?.trim() ?? ''
}

/**
 * Parse REAL do XML da NF-e no browser (sem mock): lê o arquivo com
 * FileReader, recusa DOCTYPE (anti-XXE) e extrai infNFe/ide/emit/det/total.
 */
export async function lerXmlNFe(file: File): Promise<{ xml: string; dados: NFeExtraida }> {
  if (file.size > MAX_BYTES) {
    throw new Error('Arquivo excede o limite de 2 MB.')
  }

  const xml = await file.text()

  if (xml.length === 0 || xml.length > MAX_BYTES) {
    throw new Error('Arquivo vazio ou acima de 2 MB.')
  }

  if (/<!DOCTYPE/i.test(xml) || /<!ENTITY/i.test(xml)) {
    throw new Error('DOCTYPE/ENTITY não permitido em XML de NF-e (risco XXE).')
  }

  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('XML malformado ou ilegível.')
  }

  const infNFe = doc.getElementsByTagName('infNFe').item(0)
  if (!infNFe) {
    throw new Error('Tag infNFe não encontrada — arquivo não é uma NF-e.')
  }

  const chave = (infNFe.getAttribute('Id') || '').replace(/\D/g, '').toUpperCase()
  if (!/^[0-9]{44}$/.test(chave)) {
    throw new Error('Chave de acesso inválida (exigidos 44 dígitos).')
  }

  const ide = infNFe.getElementsByTagName('ide').item(0)
  const emit = infNFe.getElementsByTagName('emit').item(0)
  const total = infNFe.getElementsByTagName('ICMSTot').item(0)

  const numero = textoDe(ide as unknown as Element, 'nNF')
  const serie = textoDe(ide as unknown as Element, 'serie')
  const dhEmi = textoDe(ide as unknown as Element, 'dhEmi') || textoDe(ide as unknown as Element, 'dEmi')
  const cnpj = textoDe(emit as unknown as Element, 'CNPJ').replace(/\D/g, '')
  const valorTotal = Number((textoDe(total as unknown as Element, 'vNF') || '0').replace(',', '.'))

  const faltando: string[] = []
  if (!numero || !/^\d+$/.test(numero) || Number(numero) <= 0) faltando.push('número da NF-e (nNF)')
  if (!serie) faltando.push('série (serie)')
  if (!/^\d{14}$/.test(cnpj)) faltando.push('CNPJ do emitente (14 dígitos)')
  if (!dhEmi || Number.isNaN(Date.parse(dhEmi))) faltando.push('data de emissão (dhEmi/dEmi)')
  if (!Number.isFinite(valorTotal) || valorTotal <= 0) faltando.push('valor total da nota (vNF)')
  if (faltando.length > 0) {
    throw new Error(`XML com campos obrigatórios ausentes ou inválidos: ${faltando.join(', ')}.`)
  }

  const itens: NFeItemExtraido[] = []
  const dets = infNFe.getElementsByTagName('det')
  for (let i = 0; i < dets.length; i++) {
    const det = dets.item(i)
    const prod = det?.getElementsByTagName('prod').item(0)
    if (!prod) continue
    const numItem = Number(det?.getAttribute('nItem') || textoDe(det as unknown as Element, 'nItem') || i + 1)
    const descricao = textoDe(prod, 'xProd').slice(0, 500)
    const qtd = Number((textoDe(prod, 'qCom') || '0').replace(',', '.'))
    const preco = Number((textoDe(prod, 'vUnCom') || '0').replace(',', '.'))
    if (!descricao) {
      throw new Error(`Item ${numItem} do XML está sem descrição (xProd).`)
    }
    if (!Number.isFinite(qtd) || qtd <= 0) {
      throw new Error(`Item ${numItem} (${descricao}): quantidade (qCom) deve ser maior que zero.`)
    }
    if (!Number.isFinite(preco) || preco < 0) {
      throw new Error(`Item ${numItem} (${descricao}): valor unitário (vUnCom) inválido.`)
    }
    itens.push({
      numero: numItem,
      descricao,
      quantidade: qtd,
      preco_unitario: preco,
      subtotal: Math.round(qtd * preco * 100) / 100,
      ncm: textoDe(prod, 'NCM') || null,
      cfop: textoDe(prod, 'CFOP') || null,
    })
  }

  if (itens.length === 0) {
    throw new Error('NF-e sem itens (det/prod).')
  }

  return {
    xml,
    dados: { chave_acesso: chave, numero, serie, cnpj_emitente: cnpj, data_emissao: dhEmi, valor_total: valorTotal, itens },
  }
}

/** Envia o XML real ao backend (parse + validação + conciliação com OC). */
export function importarXmlNFe(payload: {
  xml: string
  fornecedor_id: number
  usuario_responsavel_id: number
  ordem_compra_id?: number
}): Promise<ImportarXmlResponse> {
  return apiRequest<ImportarXmlResponse>('/notas-entrada/importar-xml', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

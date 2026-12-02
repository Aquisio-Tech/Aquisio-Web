import { apiRequest, apiRequestBlob } from '../../../../../services/api'
import {
  CotacoesService,
  FornecedoresService,
  OrdensCompraService,
  type CondicaoPagamento,
  type OrdemCompra,
} from '../../../../../services/apiServices'
import { codigoDocumento, dataISO } from '../../../../../components/DocumentoModal/formatos'
import { listarCondicoes, valorBuscaCondicao } from '../../../shared/condicoes'

/*
 * Tudo o que a tela de ordem de compra sabe sobre a API fica AQUI.
 *
 * Hoje os itens só são gravados pelo PUT da capa com a lista inteira, e a API
 * APAGA e RECRIA todos (ids novos). Por isso a tela trava a edição de itens
 * quando algum já foi atendido por nota fiscal: recriar quebraria o vínculo.
 * Quando existirem rotas de item, só `salvarItens` muda.
 */

type Raw = Record<string, unknown>

export type StatusOrdem = 'aberto' | 'autorizado' | 'enviado' | 'parcialmente_atendido' | 'concluido' | 'cancelado'
export type StatusItemOrdem = 'pendente' | 'parcial' | 'atendido' | 'cancelado'

/** Mesmos rótulos da coluna Status da listagem (viewMappers). */
export const ROTULO_STATUS_OC: Record<StatusOrdem, string> = {
  aberto: 'Aberto',
  autorizado: 'Autorizado',
  enviado: 'Enviado',
  parcialmente_atendido: 'Parcialmente atendido',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

export const TIPO_STATUS_OC: Record<StatusOrdem, 'warning' | 'info' | 'success' | 'error'> = {
  aberto: 'warning',
  autorizado: 'info',
  enviado: 'info',
  parcialmente_atendido: 'info',
  concluido: 'success',
  cancelado: 'error',
}

export const ROTULO_STATUS_ITEM: Record<StatusItemOrdem, string> = {
  pendente: 'Pendente',
  parcial: 'Parcial',
  atendido: 'Atendido',
  cancelado: 'Cancelado',
}

export interface ItemOrdem {
  /** Id na API; itens incluídos agora e ainda não gravados usam "novo-...". */
  id: string
  produtoId: number
  codigo: string
  nome: string
  quantidade: number
  precoUnitario: number
  aliquotaIcms: number
  aliquotaIpi: number
  cfop: string
  complemento: string
  condicaoId: string
  condicaoRotulo: string
  /** Valor inicial do campo de busca ("COD - Descrição"). */
  condicaoBusca: string
  prazo: number | null
  dataEntregaPrevista: string
  status: StatusItemOrdem
}

export interface OrdemDetalhe {
  id: string
  codigo: string
  status: StatusOrdem
  aceiteFornecedor: boolean | null
  cotacaoId: string
  cotacaoCodigo: string
  fornecedorId: string
  fornecedorNome: string
  compradorNome: string
  dataEmissao: string
  observacao: string
  valorFrete: number
  valorProdutos: number
  valorImpostos: number
  valorTotal: number
  itens: ItemOrdem[]
}

const texto = (v: unknown) => (v === null || v === undefined ? '' : String(v))
const num = (v: unknown) => {
  const n = Number(v ?? 0)
  return Number.isFinite(n) ? n : 0
}

/** IPI é somado ao preço; ICMS fica incluso (mesma regra do portal do fornecedor). */
export function calcularItem(item: Pick<ItemOrdem, 'quantidade' | 'precoUnitario' | 'aliquotaIpi'>) {
  const bruto = Math.round(item.quantidade * item.precoUnitario * 100) / 100
  const ipi = Math.round(bruto * (item.aliquotaIpi / 100) * 100) / 100
  return { bruto, ipi, subtotal: Math.round((bruto + ipi) * 100) / 100 }
}

export function mapearOrdem(raw: OrdemCompra, lista: CondicaoPagamento[], base?: OrdemCompra | null): OrdemDetalhe {
  const r = raw as unknown as Raw
  const b = (base ?? {}) as unknown as Raw
  const fornecedor = (r.fornecedor ?? b.fornecedor) as Raw | undefined
  const comprador = (r.comprador_responsavel ?? r.compradorResponsavel ?? b.comprador_responsavel ?? b.compradorResponsavel) as Raw | undefined
  const rotuloCondicao = (id: unknown) => {
    const c = lista.find((x) => String(x.id) === texto(id))
    return c ? c.descricao : ''
  }
  const itens: ItemOrdem[] = ((raw.itens ?? []) as Raw[]).map((i) => {
    const produto = (i.produto ?? {}) as Raw
    return {
      id: texto(i.id),
      produtoId: num(i.produto_id),
      codigo: texto(produto.codigo),
      nome: texto(produto.nome ?? i.produto_nome) || 'Produto',
      quantidade: num(i.quantidade),
      precoUnitario: num(i.preco_unitario),
      aliquotaIcms: num(i.aliquota_icms),
      aliquotaIpi: num(i.aliquota_ipi),
      cfop: texto(i.cfop),
      complemento: texto(i.complemento),
      condicaoId: texto(i.condicao_pagamento_confirmada_id),
      condicaoRotulo: rotuloCondicao(i.condicao_pagamento_confirmada_id),
      condicaoBusca: valorBuscaCondicao(lista, i.condicao_pagamento_confirmada_id),
      prazo: i.prazo_entrega === null || i.prazo_entrega === undefined ? null : num(i.prazo_entrega),
      dataEntregaPrevista: dataISO(i.data_entrega_prevista),
      status: (['pendente', 'parcial', 'atendido', 'cancelado'].includes(texto(i.status)) ? texto(i.status) : 'pendente') as StatusItemOrdem,
    }
  })
  const status = (texto(raw.status) in ROTULO_STATUS_OC ? texto(raw.status) : 'aberto') as StatusOrdem
  const rawAceite = r.aceite_fornecedor ?? b.aceite_fornecedor
  const aceiteFornecedor = rawAceite === null || rawAceite === undefined ? null : Boolean(rawAceite)
  const cotacoesRaw = Array.isArray(r.cotacoes) ? (r.cotacoes as Raw[]) : Array.isArray(b.cotacoes) ? (b.cotacoes as Raw[]) : []
  const cotacoesCodigos = cotacoesRaw
    .map((c) => (c.codigo ? String(c.codigo).replace(/-/g, '') : codigoDocumento('COT', c.numero, c.exercicio, c.data_abertura, c.criado_em)))
    .filter(Boolean)
  const cotacaoCodigoInicial = cotacoesCodigos.join(', ')

  return {
    id: String(raw.id),
    codigo: raw.codigo ? raw.codigo.replace(/-/g, '') : codigoDocumento('OC', raw.numero, raw.exercicio, r.data_emissao, raw.criado_em),
    status,
    aceiteFornecedor,
    cotacaoId: texto(raw.cotacao_id),
    // Preenchido a partir de r.cotacoes (suporta múltiplas cotações consolidadas) ou fallback em carregarOrdem.
    cotacaoCodigo: cotacaoCodigoInicial,
    fornecedorId: texto(raw.fornecedor_id),
    fornecedorNome: texto(fornecedor?.razao_social),
    compradorNome: texto(comprador?.nome),
    dataEmissao: dataISO(r.data_emissao ?? raw.criado_em),
    observacao: texto(raw.observacao),
    valorFrete: num(r.valor_frete),
    valorProdutos: num(r.valor_produtos),
    valorImpostos: num(r.valor_impostos),
    valorTotal: num(raw.valor_total),
    itens,
  }
}

export async function carregarOrdem(id: string, base?: OrdemCompra | null): Promise<OrdemDetalhe> {
  const [raw, lista] = await Promise.all([OrdensCompraService.getById(id), listarCondicoes()])
  const detalhe = mapearOrdem(raw, lista, base)
  // O GET da ordem não traz o fornecedor; buscamos o nome quando a listagem não o forneceu.
  if (!detalhe.fornecedorNome && detalhe.fornecedorId) {
    detalhe.fornecedorNome = await FornecedoresService.getById(detalhe.fornecedorId).then((f) => f.razao_social).catch(() => '')
  }
  // Mostra o número padronizado sem hífen da cotação de origem (COT20260040), quando ainda não veio em r.cotacoes.
  if (detalhe.cotacaoId && !detalhe.cotacaoCodigo) {
    detalhe.cotacaoCodigo = await CotacoesService.getById(detalhe.cotacaoId)
      .then((c) => (c.codigo ? c.codigo.replace(/-/g, '') : codigoDocumento('COT', c.numero, c.exercicio, c.data_abertura, c.criado_em)))
      .catch(() => detalhe.cotacaoCodigo)
  }
  return detalhe
}

/** Motivo para itens ficarem só de leitura (null = pode editar). */
export function travaItensOrdem(ordem: OrdemDetalhe): string | null {
  if (ordem.status !== 'aberto') return `Situação da ordem: ${ROTULO_STATUS_OC[ordem.status]}. Só ordens com situação Aberto podem ser alteradas.`
  if (ordem.itens.some((i) => i.status === 'atendido' || i.status === 'parcial'))
    return 'Há itens já atendidos por nota fiscal. Com a API atual, alterar itens recria todos e desfaria esses vínculos.'
  return null
}

export interface DadosCapaOrdem {
  fornecedorId: string
  valorFrete: number
  observacao: string
}

export async function criarOrdem(dados: DadosCapaOrdem): Promise<string> {
  const criada = await OrdensCompraService.create({
    fornecedor_id: Number(dados.fornecedorId),
    valor_frete: dados.valorFrete,
    observacao: dados.observacao.trim() || null,
  })
  return String(criada.id)
}

export async function salvarCapaOrdem(id: string, dados: DadosCapaOrdem, comCotacao: boolean): Promise<void> {
  await OrdensCompraService.update(id, {
    ...(comCotacao ? {} : { fornecedor_id: Number(dados.fornecedorId) }),
    valor_frete: dados.valorFrete,
    observacao: dados.observacao.trim() || null,
  })
}

/** Grava a lista COMPLETA de itens (a API substitui todos). */
export async function salvarItensOrdem(id: string, itens: ItemOrdem[]): Promise<void> {
  await OrdensCompraService.update(id, {
    itens: itens.map((i) => ({
      produto_id: i.produtoId,
      quantidade: i.quantidade,
      preco_unitario: i.precoUnitario,
      aliquota_icms: i.aliquotaIcms,
      aliquota_ipi: i.aliquotaIpi,
      valor_impostos: calcularItem(i).ipi,
      cfop: i.cfop || null,
      complemento: i.complemento || null,
      data_entrega_prevista: i.dataEntregaPrevista || null,
      condicao_pagamento_confirmada_id: i.condicaoId ? Number(i.condicaoId) : null,
      prazo_entrega: i.prazo,
      status: i.status,
    })),
  })
}

export async function enviarOrdemAoFornecedor(id: string): Promise<void> {
  await OrdensCompraService.update(id, {
    status: 'enviado',
    data_envio: new Date().toISOString(),
  })
}

export async function reenviarEmailOrdem(id: string): Promise<{ message: string; email: string }> {
  return apiRequest<{ message: string; email: string }>(`/ordens-compra/${encodeURIComponent(id)}/enviar-email`, {
    method: 'POST',
  })
}

export async function registrarAceiteFornecedor(id: string, aceito: boolean): Promise<void> {
  await OrdensCompraService.update(id, {
    aceite_fornecedor: aceito,
    data_aceite_fornecedor: new Date().toISOString(),
    ...(aceito ? {} : { status: 'cancelado' }),
  })
}

export async function baixarOrdemPdf(id: string, codigo?: string): Promise<void> {
  const blob = await apiRequestBlob(`/ordens-compra/${encodeURIComponent(id)}/pdf`, {
    headers: { Accept: 'application/pdf' },
  })
  if (blob.size === 0 || (blob.type && !blob.type.includes('pdf'))) {
    throw new Error('O servidor não retornou um documento PDF válido.')
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${(codigo || `oc${id}`).toLowerCase()}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export async function exportarOrdemPdf(ordem: Pick<OrdemDetalhe, 'id' | 'codigo'>): Promise<void> {
  await baixarOrdemPdf(ordem.id, ordem.codigo)
}

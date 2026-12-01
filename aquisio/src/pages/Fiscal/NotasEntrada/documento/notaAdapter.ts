import { FornecedoresService, NotasEntradaService, OrdensCompraService, type Fornecedor, type NotaFiscal, type OrdemCompra } from '../../../../services/apiServices'
import { apiRequest, apiRequestBlob } from '../../../../services/api'
import { codigoDocumento, dataISO } from '../../../../components/DocumentoModal/formatos'

/*
 * Tudo o que a tela de nota fiscal sabe sobre a API fica AQUI.
 *
 * - Itens só são gravados pelo PUT da capa com a lista inteira. A API sincroniza
 *   pelo número do item no XML (numero_item_xml), então os ids se mantêm.
 * - O PUT da nota, quando não recebe `fornecedor_id` e `serie`, troca a nota de
 *   fornecedor (pega o primeiro do banco) e muda a série para "1". Por isso
 *   `corpoBase` manda os dois SEMPRE. Correção definitiva é no backend.
 * - O vínculo é do item inteiro (não há coluna de quantidade lançada), então a
 *   quantidade lançada é a quantidade do item na nota.
 */

type Raw = Record<string, unknown>

export type StatusNota = 'nao_lancada' | 'lancada' | 'cancelada'
/** "conferencia": parte dos itens já lançada (derivado; não existe na API). */
export type SituacaoNota = StatusNota | 'conferencia'

export const ROTULO_SITUACAO: Record<SituacaoNota, string> = {
  nao_lancada: 'Não lançada',
  conferencia: 'Em conferência',
  lancada: 'Lançada',
  cancelada: 'Cancelada',
}

export const TIPO_SITUACAO: Record<SituacaoNota, 'warning' | 'info' | 'success' | 'error'> = {
  nao_lancada: 'warning',
  conferencia: 'info',
  lancada: 'success',
  cancelada: 'error',
}

export interface ItemNota {
  id: string
  numeroXml: number
  descricao: string
  produtoId: string
  produtoCodigo: string
  produtoNome: string
  unidade: string
  unidadeId: number | null
  quantidade: number
  precoUnitario: number
  aliquotaIcms: number
  aliquotaIpi: number
  valorImpostos: number
  subtotal: number
  ncm: string
  cfop: string
  cst: string
  /** Item da ordem de compra vinculado ('' = não lançado). */
  ocItemId: string
}

export interface NotaDetalhe {
  id: string
  numero: string
  serie: string
  modelo: string
  chave: string
  fornecedorId: string
  fornecedorNome: string
  fornecedorCnpj: string
  dataEmissao: string
  dataEntrada: string
  naturezaOperacao: string
  modalidadeFrete: string
  transportadora: string
  observacao: string
  status: StatusNota
  valorProdutos: number
  valorDesconto: number
  valorImpostos: number
  valorFrete: number
  taxas: number
  valorTotal: number
  ordens: { id: string; codigo: string }[]
  itens: ItemNota[]
}

const texto = (v: unknown) => (v === null || v === undefined ? '' : String(v))
const num = (v: unknown) => {
  const n = Number(v ?? 0)
  return Number.isFinite(n) ? n : 0
}

export function situacaoNota(nota: Pick<NotaDetalhe, 'status' | 'itens'>): SituacaoNota {
  if (nota.status === 'cancelada') return 'cancelada'
  const lancados = nota.itens.filter((i) => i.ocItemId).length
  if (nota.itens.length > 0 && lancados === nota.itens.length) return 'lancada'
  return lancados > 0 ? 'conferencia' : 'nao_lancada'
}

export function codigoOrdem(oc: Raw | OrdemCompra): string {
  const r = oc as Raw
  if (r.codigo) return String(r.codigo).replace(/-/g, '')
  return codigoDocumento('OC', r.numero, r.exercicio, r.data_emissao, r.criado_em)
}

/** Chave de 44 dígitos em grupos de 4, como no DANFE. */
export function chaveFormatada(chave: string): string {
  return chave.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function mapearNota(raw: NotaFiscal, base?: NotaFiscal | null): NotaDetalhe {
  const r = raw as unknown as Raw
  const b = (base ?? {}) as unknown as Raw
  const pegar = (chave: string) => (r[chave] !== undefined && r[chave] !== null ? r[chave] : b[chave])
  const fornecedor = (pegar('fornecedor') ?? {}) as Raw
  const ordensRaw = ((pegar('ordens_compra') ?? pegar('ordensCompra') ?? []) as Raw[]).filter(Boolean)
  const modalidade = (pegar('modalidade_frete') ?? pegar('modalidadeFrete')) as Raw | string | undefined
  const transportadora = pegar('transportadora') as Raw | string | undefined
  const itensRaw = ((r.itens ?? b.itens ?? []) as Raw[]).slice().sort((x, y) => num(x.numero_item_xml) - num(y.numero_item_xml))

  const itens: ItemNota[] = itensRaw.map((i, indice) => {
    const produto = (i.produto ?? {}) as Raw
    const unidade = (i.unidade ?? {}) as Raw
    const quantidade = num(i.quantidade)
    const preco = num(i.preco_unitario)
    return {
      id: texto(i.id),
      numeroXml: num(i.numero_item_xml) || indice + 1,
      descricao: texto(i.descricao) || 'Item sem descrição',
      produtoId: texto(i.produto_id),
      produtoCodigo: texto(produto.codigo),
      produtoNome: texto(produto.nome),
      unidade: texto(i.unidade_comercial ?? unidade.sigla) || 'UN',
      unidadeId: i.unidade_id ? num(i.unidade_id) : null,
      quantidade,
      precoUnitario: preco,
      aliquotaIcms: num(i.aliquota_icms),
      aliquotaIpi: num(i.aliquota_ipi),
      valorImpostos: num(i.valor_impostos),
      subtotal: i.subtotal !== undefined && i.subtotal !== null ? num(i.subtotal) : Math.round(quantidade * preco * 100) / 100,
      ncm: texto(i.ncm),
      cfop: texto(i.cfop),
      cst: texto(i.cst),
      ocItemId: texto(i.ordem_compra_item_id),
    }
  })

  const status = (['nao_lancada', 'lancada', 'cancelada'].includes(texto(pegar('status'))) ? texto(pegar('status')) : 'nao_lancada') as StatusNota
  const chave = texto(pegar('chave_acesso'))
  return {
    id: String(raw.id),
    numero: String(num(pegar('numero'))).padStart(6, '0'),
    serie: texto(pegar('serie')),
    // O modelo está nas posições 21-22 da chave de acesso (55 = NF-e).
    modelo: chave.length === 44 ? chave.slice(20, 22) : '55',
    chave,
    fornecedorId: texto(pegar('fornecedor_id')),
    fornecedorNome: texto(fornecedor.razao_social ?? fornecedor.nome_fantasia),
    fornecedorCnpj: texto(fornecedor.cnpj),
    dataEmissao: dataISO(pegar('data_emissao')),
    dataEntrada: dataISO(pegar('data_entrada')),
    naturezaOperacao: texto(pegar('natureza_operacao')),
    modalidadeFrete: typeof modalidade === 'object' && modalidade ? texto(modalidade.descricao) : texto(modalidade),
    transportadora: typeof transportadora === 'object' && transportadora ? texto(transportadora.razao_social) : texto(transportadora),
    observacao: texto(pegar('observacao')),
    status,
    valorProdutos: num(pegar('valor_produtos')),
    valorDesconto: num(pegar('valor_desconto')),
    valorImpostos: num(pegar('valor_impostos')),
    valorFrete: num(pegar('valor_frete')),
    taxas: num(pegar('taxas_adicionais')),
    valorTotal: num(pegar('valor_total')),
    ordens: ordensRaw.map((o) => ({ id: texto(o.id), codigo: codigoOrdem(o) })),
    itens,
  }
}

export async function carregarNota(id: string, base?: NotaFiscal | null): Promise<NotaDetalhe> {
  return mapearNota(await NotasEntradaService.getById(id), base)
}

/** Campos que o PUT precisa receber sempre (ver comentário no topo). */
function corpoBase(nota: NotaDetalhe) {
  return { fornecedor_id: Number(nota.fornecedorId), serie: nota.serie || '1' }
}

export async function salvarCapaNota(nota: NotaDetalhe, dados: { dataEntrada: string; observacao: string }): Promise<void> {
  await NotasEntradaService.update(nota.id, {
    ...corpoBase(nota),
    data_entrada: dados.dataEntrada || null,
    observacao: dados.observacao.trim() || null,
  })
}

/**
 * Grava a lista COMPLETA de itens e acerta a situação da nota:
 * todos os itens lançados → "lancada"; senão → "nao_lancada".
 */
export async function salvarItensNota(nota: NotaDetalhe, itens: ItemNota[], ordensDosItens: string[]): Promise<void> {
  const todosLancados = itens.length > 0 && itens.every((i) => i.ocItemId)
  const ordens = [...new Set(ordensDosItens.filter(Boolean))].map(Number)
  await NotasEntradaService.update(nota.id, {
    ...corpoBase(nota),
    status: todosLancados ? 'lancada' : 'nao_lancada',
    // Só substitui as ordens vinculadas quando há item lançado; sem nenhum, mantém
    // a ordem informada na importação (serve de sugestão para o lançamento).
    ...(ordens.length ? { ordens_compra: ordens } : {}),
    itens: itens.map((i) => ({
      numero_item_xml: i.numeroXml,
      descricao: i.descricao,
      produto_id: i.produtoId ? Number(i.produtoId) : null,
      unidade_id: i.unidadeId,
      unidade_comercial: i.unidade || null,
      quantidade: i.quantidade,
      preco_unitario: i.precoUnitario,
      aliquota_icms: i.aliquotaIcms,
      aliquota_ipi: i.aliquotaIpi,
      valor_impostos: i.valorImpostos,
      subtotal: i.subtotal,
      ncm: i.ncm || null,
      cfop: i.cfop || null,
      cst: i.cst || null,
      ordem_compra_item_id: i.ocItemId ? Number(i.ocItemId) : null,
    })),
  })
}

export async function excluirNota(id: string): Promise<void> {
  await NotasEntradaService.remove(id)
}

/** Baixa o XML guardado no servidor (o download passa pela sessão autenticada). */
export async function baixarXml(nota: Pick<NotaDetalhe, 'id' | 'chave' | 'numero'>): Promise<void> {
  const conteudo = await apiRequest<unknown>(`/notas-entrada/${nota.id}/download-xml`, { headers: { Accept: 'application/xml' } })
  if (typeof conteudo !== 'string' || !conteudo.trim().startsWith('<')) {
    throw new Error('O servidor não devolveu um XML para esta nota.')
  }
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'application/xml' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${nota.chave || `nfe-${nota.numero}`}.xml`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

/** Baixa o DANFE em PDF no padrão SEFAZ (NF-e Modelo 55). */
export async function baixarDanfe(nota: Pick<NotaDetalhe, 'id' | 'chave' | 'numero'>): Promise<void> {
  const blob = await apiRequestBlob(`/notas-entrada/${nota.id}/danfe`)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `DANFE_${nota.chave || nota.numero}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function raizCnpj(doc?: string | null): string | null {
  const digits = String(doc ?? '').replace(/\D/g, '')
  return digits.length === 14 ? digits.slice(0, 8) : null
}

function idsGrupoEmpresarial(fornecedorId: string, fornecedores: Fornecedor[]): Set<string> {
  const permitidos = new Set<string>([fornecedorId])
  const atual = fornecedores.find((f) => String(f.id) === fornecedorId)
  if (!atual) return permitidos

  const matrizId = atual.fornecedor_matriz_id ? String(atual.fornecedor_matriz_id) : String(atual.id)
  const raizAtual = raizCnpj(atual.cnpj)

  for (const f of fornecedores) {
    const fId = String(f.id)
    const fMatriz = f.fornecedor_matriz_id ? String(f.fornecedor_matriz_id) : fId
    const fRaiz = raizCnpj(f.cnpj)
    if (fId === matrizId || fMatriz === matrizId || (raizAtual && fRaiz && raizAtual === fRaiz)) {
      permitidos.add(fId)
    }
  }
  return permitidos
}

/* ─── Lançamento contra a ordem de compra ─── */

/** Situações de ordem que podem receber nota (já autorizada e enviada ao fornecedor). */
const ORDEM_RECEBE_NOTA = ['autorizado', 'enviado', 'parcialmente_atendido']

export interface ItemOrdemCandidato {
  id: string
  ordemId: string
  ordemCodigo: string
  ordemStatus: string
  numeroNaOrdem: number
  produtoId: string
  produtoCodigo: string
  produtoNome: string
  produtoNcm: string
  quantidade: number
  /** Quantidade ainda não atendida por outras notas. */
  saldo: number
  precoUnitario: number
  aliquotaIcms: number
  aliquotaIpi: number
  /** A nota já está vinculada a esta ordem (pela importação ou por outro item). */
  ordemDaNota: boolean
  /** True quando a ordem pertence a uma matriz/filial do fornecedor emitente da NF-e. */
  vinculoMatrizFilial?: boolean
  ordemFornecedorNome?: string
}

/** Como mostrar um item de ordem já vinculado (qualquer situação da ordem). */
export interface RefItemOrdem {
  ordemId: string
  ordemCodigo: string
  numeroNaOrdem: number
  produtoCodigo: string
  produtoNome: string
}

export interface ContextoLancamento {
  candidatos: ItemOrdemCandidato[]
  referencias: Record<string, RefItemOrdem>
  /** Ordens do fornecedor que existem mas não podem receber nota (ex.: ainda abertas). */
  ordensBloqueadas: { codigo: string; status: string }[]
}

/**
 * Itens de ordens do mesmo fornecedor OU com vínculo de matriz/filial (mesma raiz CNPJ
 * ou `fornecedor_matriz_id`), com saldo calculado a partir de TODAS as notas não canceladas.
 */
export async function carregarContextoLancamento(nota: NotaDetalhe): Promise<ContextoLancamento> {
  const [ordens, notas, fornecedores] = await Promise.all([
    OrdensCompraService.list(),
    NotasEntradaService.list(),
    FornecedoresService.list().catch(() => [] as Fornecedor[]),
  ])
  const lancadoPorItemOc = new Map<string, number>()
  const somar = (ocItemId: string, qtd: number) => lancadoPorItemOc.set(ocItemId, (lancadoPorItemOc.get(ocItemId) ?? 0) + qtd)

  for (const outra of notas) {
    const o = outra as unknown as Raw
    if (String(o.id) === nota.id || o.status === 'cancelada') continue
    for (const item of (o.itens ?? []) as Raw[]) {
      if (item.ordem_compra_item_id) somar(texto(item.ordem_compra_item_id), num(item.quantidade))
    }
  }
  // Os itens desta nota entram pelo estado da tela (pode estar mais novo que a listagem).
  for (const item of nota.itens) if (item.ocItemId) somar(item.ocItemId, item.quantidade)

  const referencias: Record<string, RefItemOrdem> = {}
  for (const ordem of ordens) {
    const raw = ordem as unknown as Raw
    ;((raw.itens ?? []) as Raw[]).forEach((i, indice) => {
      const produto = (i.produto ?? {}) as Raw
      referencias[texto(i.id)] = {
        ordemId: texto(raw.id),
        ordemCodigo: codigoOrdem(raw),
        numeroNaOrdem: indice + 1,
        produtoCodigo: texto(produto.codigo),
        produtoNome: texto(produto.nome),
      }
    })
  }

  const grupoFornecedorIds = idsGrupoEmpresarial(nota.fornecedorId, fornecedores)
  const doFornecedor = ordens.filter((o) => grupoFornecedorIds.has(String(o.fornecedor_id)))
  const ordensDaNota = new Set(nota.ordens.map((o) => o.id))
  const candidatos: ItemOrdemCandidato[] = []
  const ordensBloqueadas: ContextoLancamento['ordensBloqueadas'] = []

  for (const ordem of doFornecedor) {
    const raw = ordem as unknown as Raw
    const status = texto(raw.status)
    const codigo = codigoOrdem(raw)
    const ehMatrizFilial = String(ordem.fornecedor_id) !== nota.fornecedorId
    const fornOc = (raw.fornecedor ?? {}) as Raw
    if (!ORDEM_RECEBE_NOTA.includes(status)) {
      if (status === 'aberto') ordensBloqueadas.push({ codigo, status })
      continue
    }
    ;((raw.itens ?? []) as Raw[]).forEach((i, indice) => {
      if (i.status === 'cancelado') return
      const produto = (i.produto ?? {}) as Raw
      const id = texto(i.id)
      const quantidade = num(i.quantidade)
      candidatos.push({
        id,
        ordemId: texto(raw.id),
        ordemCodigo: codigo,
        ordemStatus: status,
        numeroNaOrdem: indice + 1,
        produtoId: texto(i.produto_id),
        produtoCodigo: texto(produto.codigo),
        produtoNome: texto(produto.nome) || 'Produto',
        produtoNcm: texto(produto.ncm),
        quantidade,
        saldo: Math.max(0, Math.round((quantidade - (lancadoPorItemOc.get(id) ?? 0)) * 1e6) / 1e6),
        precoUnitario: num(i.preco_unitario),
        aliquotaIcms: num(i.aliquota_icms),
        aliquotaIpi: num(i.aliquota_ipi),
        ordemDaNota: ordensDaNota.has(texto(raw.id)),
        vinculoMatrizFilial: ehMatrizFilial,
        ordemFornecedorNome: texto(fornOc.razao_social ?? fornOc.nome_fantasia),
      })
    })
  }

  // Ordens da própria nota primeiro; depois por código.
  candidatos.sort(
    (a, b) => Number(b.ordemDaNota) - Number(a.ordemDaNota) || a.ordemCodigo.localeCompare(b.ordemCodigo) || a.numeroNaOrdem - b.numeroNaOrdem,
  )
  return { candidatos, referencias, ordensBloqueadas }
}

export interface Divergencia {
  chave: 'produto' | 'ncm' | 'quantidade' | 'preco' | 'ipi' | 'icms'
  campo: string
  naNota: string
  naOrdem: string
}

const igual = (a: number, b: number, tolerancia = 0.005) => Math.abs(a - b) <= tolerancia

/** Diferenças entre o item da nota e o item da ordem (RF14: exibidas antes de confirmar). */
export function compararItens(
  item: ItemNota,
  alvo: ItemOrdemCandidato,
  fmt: { moeda: (n: number) => string; numero: (n: number) => string; percentual: (n: number) => string },
): Divergencia[] {
  const lista: Divergencia[] = []
  if (item.produtoId && item.produtoId !== alvo.produtoId) {
    lista.push({
      chave: 'produto',
      campo: 'Produto',
      naNota: `${item.produtoCodigo} ${item.produtoNome}`.trim(),
      naOrdem: `${alvo.produtoCodigo} ${alvo.produtoNome}`.trim(),
    })
  }
  if (item.ncm && alvo.produtoNcm && item.ncm !== alvo.produtoNcm) {
    lista.push({ chave: 'ncm', campo: 'NCM', naNota: item.ncm, naOrdem: `${alvo.produtoNcm} (cadastro do produto)` })
  }
  // Compara com o SALDO: a ordem pode já ter sido atendida em parte por outra nota.
  if (!igual(item.quantidade, alvo.saldo, 1e-6)) {
    const pedido = igual(alvo.saldo, alvo.quantidade, 1e-6) ? 'saldo' : `saldo (de ${fmt.numero(alvo.quantidade)} pedidos)`
    lista.push({ chave: 'quantidade', campo: 'Quantidade', naNota: fmt.numero(item.quantidade), naOrdem: `${fmt.numero(alvo.saldo)} de ${pedido}` })
  }
  if (!igual(item.precoUnitario, alvo.precoUnitario)) {
    lista.push({ chave: 'preco', campo: 'Preço unitário', naNota: fmt.moeda(item.precoUnitario), naOrdem: fmt.moeda(alvo.precoUnitario) })
  }
  if (!igual(item.aliquotaIpi, alvo.aliquotaIpi, 0.001)) {
    lista.push({ chave: 'ipi', campo: 'IPI', naNota: fmt.percentual(item.aliquotaIpi), naOrdem: fmt.percentual(alvo.aliquotaIpi) })
  }
  if (!igual(item.aliquotaIcms, alvo.aliquotaIcms, 0.001)) {
    lista.push({ chave: 'icms', campo: 'ICMS', naNota: fmt.percentual(item.aliquotaIcms), naOrdem: fmt.percentual(alvo.aliquotaIcms) })
  }
  return lista
}

/**
 * Sugestão de lançamento automático: para cada item ainda não lançado, o item de
 * ordem do MESMO produto com saldo suficiente e sem divergência de preço ou tributo.
 * Itens sem produto identificado ficam de fora (precisam de conferência manual).
 */
export function sugerirLancamentos(
  itens: ItemNota[],
  candidatos: ItemOrdemCandidato[],
  fmt: Parameters<typeof compararItens>[2],
): { item: ItemNota; alvo: ItemOrdemCandidato }[] {
  const saldo = new Map(candidatos.map((c) => [c.id, c.saldo]))
  const pares: { item: ItemNota; alvo: ItemOrdemCandidato }[] = []
  for (const item of itens) {
    if (item.ocItemId || !item.produtoId) continue
    // Entrega parcial (quantidade menor que o saldo) não impede a sugestão; as demais diferenças, sim.
    const alvo = candidatos.find(
      (c) =>
        c.produtoId === item.produtoId &&
        (saldo.get(c.id) ?? 0) + 1e-6 >= item.quantidade &&
        compararItens(item, c, fmt).every((d) => d.chave === 'quantidade'),
    )
    if (!alvo) continue
    saldo.set(alvo.id, (saldo.get(alvo.id) ?? 0) - item.quantidade)
    pares.push({ item, alvo })
  }
  return pares
}

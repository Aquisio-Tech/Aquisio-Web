import type {
  CondicaoPagamentoOption,
  CotacaoInfo,
  DadosGeraisPropostaForm,
  ErrosGerais,
  ErrosItem,
  FormaDestaqueTributos,
  PropostaItem,
  SituacaoItem,
  TotaisCalculados,
  TotaisItem,
  TransportadoraOption,
} from './types'

/* ───────────────────────── Números no formato brasileiro ───────────────────────── */

/**
 * Converte texto digitado no padrão brasileiro em número.
 *
 * "5.250,00" → 5250 · "1,65" → 1.65 · "1.250" → 1250 · "12.5" → 12.5 · "" → NaN
 *
 * Regra do ponto sem vírgula: com exatamente 3 dígitos depois de cada ponto ele é
 * separador de milhar; caso contrário é separador decimal. (A versão antiga fazia
 * `replace(',', '.')` e "1.250,00" virava 1,25.)
 */
export function parseDecimalBR(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return NaN
  if (typeof value === 'number') return value
  const cleaned = value.replace(/R\$|\s|%/g, '').trim()
  if (cleaned === '') return NaN

  let normalized: string
  if (cleaned.includes(',')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.')
  } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '')
  } else {
    normalized = cleaned
  }

  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : NaN
}

/** Igual a parseDecimalBR, mas devolve 0 para vazio/inválido (uso em somas). */
export function toNumber(value: string | number | null | undefined): number {
  const parsed = parseDecimalBR(value)
  return Number.isNaN(parsed) ? 0 : parsed
}

export function roundToTwo(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function formatBRL(value: number): string {
  return brl.format(value)
}

export function formatDecimalBR(value: number, minFraction = 0, maxFraction = 2): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: minFraction,
    maximumFractionDigits: maxFraction,
  }).format(value)
}

/** Formata um valor vindo da API ("5250.0000", 1.65, null) para o campo de edição. */
export function apiToField(value: unknown, kind: 'money' | 'percent' | 'quantity' | 'integer'): string {
  if (value === null || value === undefined || value === '') return ''
  const num = typeof value === 'number' ? value : Number(String(value))
  if (!Number.isFinite(num)) return ''
  if (kind === 'money') return formatDecimalBR(num, 2, 2)
  if (kind === 'integer') return String(Math.trunc(num))
  if (kind === 'quantity') return formatDecimalBR(num, 0, 6)
  return formatDecimalBR(num, 0, 2)
}

/* ───────────────────────────────────── Datas ───────────────────────────────────── */

/** Aceita "dd/mm/aaaa", "aaaa-mm-dd" ou ISO completo. */
export function parseDataFlex(value?: string | null): Date | null {
  if (!value) return null
  const br = value.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  if (br) return new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1]), 23, 59, 59)
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]), 23, 59, 59)
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function formatDataBR(value?: string | null): string {
  const date = parseDataFlex(value)
  if (!date) return value ?? ''
  return date.toLocaleDateString('pt-BR')
}

/** Dias corridos até a data (0 = hoje, negativo = já passou). */
export function diasAte(value?: string | null, hoje = new Date()): number | null {
  const date = parseDataFlex(value)
  if (!date) return null
  const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  const inicioAlvo = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.round((inicioAlvo.getTime() - inicioHoje.getTime()) / 86_400_000)
}

export function textoPrazo(dias: number | null): string {
  if (dias === null) return ''
  if (dias < 0) return 'encerrada'
  if (dias === 0) return 'encerra hoje'
  if (dias === 1) return 'encerra amanhã'
  return `encerra em ${dias} dias`
}

/** "aaaa-mm-dd" de amanhã, para o mínimo da validade da proposta. */
export function amanhaISO(hoje = new Date()): string {
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/* ───────────────────────────────────── Cálculo ───────────────────────────────────── */

/**
 * Subtotal do item (RF12): quantidade × preço − desconto + tributos somados + frete + outras despesas.
 *
 * Com `formaDestaque = 'inclusos'`, ICMS, PIS e COFINS já fazem parte do preço unitário e
 * aparecem só como informação; o IPI é sempre "por fora". Antes, os quatro tributos eram
 * somados ao preço e o total ficava ~20% acima do que o fornecedor de fato cobraria.
 */
export function calcularItem(item: PropostaItem, formaDestaque: FormaDestaqueTributos): TotaisItem {
  const quantidade = item.disponivel ? Math.max(0, toNumber(item.quantidadeDisponivel)) : 0
  const preco = item.disponivel ? Math.max(0, toNumber(item.precoUnitario)) : 0
  const bruto = roundToTwo(quantidade * preco)
  const desconto = item.disponivel ? Math.min(bruto, Math.max(0, toNumber(item.valorDesconto))) : 0
  const base = roundToTwo(bruto - desconto)

  const aliquota = (v: string) => (item.disponivel ? Math.max(0, toNumber(v)) : 0)
  const icms = roundToTwo(base * (aliquota(item.aliquotaIcms) / 100))
  const ipi = roundToTwo(base * (aliquota(item.aliquotaIpi) / 100))
  const pis = roundToTwo(base * (aliquota(item.aliquotaPis) / 100))
  const cofins = roundToTwo(base * (aliquota(item.aliquotaCofins) / 100))

  const tributosSomados = formaDestaque === 'inclusos' ? ipi : roundToTwo(icms + ipi + pis + cofins)
  const tributosInclusos = formaDestaque === 'inclusos' ? roundToTwo(icms + pis + cofins) : 0

  const frete = item.disponivel ? Math.max(0, toNumber(item.valorFrete)) : 0
  const taxas = item.disponivel ? Math.max(0, toNumber(item.taxasAdicionais)) : 0
  const subtotal = item.disponivel ? roundToTwo(base + tributosSomados + frete + taxas) : 0

  return { quantidade, preco, bruto, desconto, base, icms, ipi, pis, cofins, tributosSomados, tributosInclusos, frete, taxas, subtotal }
}

export function calcularTotais(itens: PropostaItem[], formaDestaque: FormaDestaqueTributos): TotaisCalculados {
  const t: TotaisCalculados = {
    subtotalBruto: 0,
    totalDescontos: 0,
    totalIcms: 0,
    totalIpi: 0,
    totalPis: 0,
    totalCofins: 0,
    totalTributosSomados: 0,
    totalTributosInclusos: 0,
    totalFrete: 0,
    totalOutrasTaxas: 0,
    totalGeral: 0,
  }

  for (const item of itens) {
    if (!item.disponivel) continue
    const c = calcularItem(item, formaDestaque)
    t.subtotalBruto += c.bruto
    t.totalDescontos += c.desconto
    t.totalIcms += c.icms
    t.totalIpi += c.ipi
    t.totalPis += c.pis
    t.totalCofins += c.cofins
    t.totalTributosSomados += c.tributosSomados
    t.totalTributosInclusos += c.tributosInclusos
    t.totalFrete += c.frete
    t.totalOutrasTaxas += c.taxas
    t.totalGeral += c.subtotal
  }

  for (const key of Object.keys(t) as (keyof TotaisCalculados)[]) {
    t[key] = roundToTwo(t[key])
  }
  return t
}

/* ─────────────────────────────── Estado inicial ─────────────────────────────── */

/** Condições gerais em branco; se o comprador indicou transportadora, ela já vem escolhida (RF12). */
export function formGeralInicial(info?: Pick<CotacaoInfo, 'transportadoraRecomendadaId' | 'transportadoraRecomendadaNome' | 'transportadoraRecomendadaCnpj'>): DadosGeraisPropostaForm {
  return {
    modalidadeFrete: 'cif',
    transportadoraId: info?.transportadoraRecomendadaId ?? '',
    transportadoraNome: info?.transportadoraRecomendadaNome ?? '',
    transportadoraCnpj: info?.transportadoraRecomendadaCnpj ?? '',
    validadeProposta: '',
    observacao: '',
    formaDestaque: 'inclusos',
  }
}

/* ──────────────────────────────────── Validação ──────────────────────────────────── */

/**
 * Verifica se o item foi completamente deixado em branco pelo fornecedor.
 * Quando nenhum dado comercial foi preenchido, o sistema interpreta que o fornecedor não tem ou não deseja vender a mercadoria.
 */
export function itemVazio(item: PropostaItem): boolean {
  const preco = parseDecimalBR(item.precoUnitario)
  const temPreco = !Number.isNaN(preco) && preco > 0
  const temCondicao = Boolean(item.condicaoPagamentoId)
  const temPrazo = Boolean(item.prazoEntrega && item.prazoEntrega.trim() !== '')
  const temModelo = Boolean(item.modeloOfertado && item.modeloOfertado.trim() !== '')
  const temGarantia = Boolean(item.garantia && item.garantia.trim() !== '')
  const temObservacao = Boolean(item.observacao && item.observacao.trim() !== '')

  return !temPreco && !temCondicao && !temPrazo && !temModelo && !temGarantia && !temObservacao
}

export function validarItem(item: PropostaItem): ErrosItem {
  if (!item.disponivel || itemVazio(item)) return {}
  const erros: ErrosItem = {}

  const preco = parseDecimalBR(item.precoUnitario)
  if (Number.isNaN(preco) || preco <= 0) erros.precoUnitario = 'Informe o preço unitário.'

  const quantidade = parseDecimalBR(item.quantidadeDisponivel)
  if (Number.isNaN(quantidade) || quantidade <= 0) erros.quantidadeDisponivel = 'Informe a quantidade que você pode entregar.'

  if (!item.condicaoPagamentoId) erros.condicaoPagamentoId = 'Escolha a condição de pagamento.'

  const prazo = parseDecimalBR(item.prazoEntrega)
  if (Number.isNaN(prazo) || prazo < 0) erros.prazoEntrega = 'Informe o prazo em dias.'

  const aliquotas = [item.aliquotaIcms, item.aliquotaIpi, item.aliquotaPis, item.aliquotaCofins]
  if (aliquotas.some((a) => a.trim() !== '' && (Number.isNaN(parseDecimalBR(a)) || parseDecimalBR(a) > 100))) {
    erros.aliquotas = 'As alíquotas devem ficar entre 0 e 100%.'
  }

  return erros
}

export function situacaoItem(item: PropostaItem): SituacaoItem {
  if (!item.disponivel) return 'nao_fornece'
  if (itemVazio(item)) return 'nao_cotado'
  return Object.keys(validarItem(item)).length === 0 ? 'pronto' : 'pendente'
}

export function validarGerais(form: DadosGeraisPropostaForm, hoje = new Date()): ErrosGerais {
  const erros: ErrosGerais = {}
  if (!form.modalidadeFrete) erros.modalidadeFrete = 'Escolha quem paga o frete.'
  if (!form.validadeProposta) {
    erros.validadeProposta = 'Informe até quando a proposta vale.'
  } else if (form.validadeProposta < amanhaISO(hoje)) {
    erros.validadeProposta = 'A validade precisa ser uma data futura.'
  }
  const cnpjDigits = form.transportadoraCnpj.replace(/\D/g, '')
  if (cnpjDigits.length > 0 && cnpjDigits.length !== 14) erros.transportadoraCnpj = 'CNPJ incompleto.'
  return erros
}

/* ───────────────────────────────────── Envio ───────────────────────────────────── */

/**
 * Monta o corpo do POST /api/portal/cotacao/{token}/proposta.
 *
 * - Itens deixados em branco pelo fornecedor são interpretados como não fornecidos (disponivel: false).
 * - `valor_impostos` leva só os tributos SOMADOS ao preço, porque é esse valor que o
 *   mapa de comparação (ComparacaoModal) soma ao total.
 * - A condição de pagamento vai por item (RF12). Enquanto o backend aceitar apenas o
 *   campo da resposta, ela também vai no nível da resposta quando for igual em todos os itens.
 */
export function montarPayload(itens: PropostaItem[], form: DadosGeraisPropostaForm) {
  const disponiveis = itens.filter((i) => i.disponivel && !itemVazio(i))
  const condicoes = new Set(disponiveis.map((i) => i.condicaoPagamentoId).filter(Boolean))
  const condicaoUnica = condicoes.size === 1 ? Number([...condicoes][0]) : null

  return {
    modalidade_frete: form.modalidadeFrete,
    transportadora_id: form.transportadoraId ? Number(form.transportadoraId) : null,
    transportadora_cnpj: form.transportadoraCnpj || null,
    transportadora_nome: form.transportadoraNome || null,
    validade_proposta: form.validadeProposta || null,
    observacao: form.observacao || null,
    forma_destaque_tributos: form.formaDestaque,
    condicao_pagamento_ofertada_id: condicaoUnica,
    itens: itens.map((item) => {
      const fornecendo = item.disponivel && !itemVazio(item)
      const c = calcularItem(item, form.formaDestaque)
      const aliquota = (v: string) => (fornecendo ? toNumber(v) : 0)
      return {
        cotacao_item_id: item.id,
        disponivel: fornecendo,
        modelo_ofertado: fornecendo ? item.modeloOfertado || null : null,
        quantidade_disponivel: fornecendo ? c.quantidade : 0,
        preco_unitario: fornecendo ? c.preco : null,
        condicao_pagamento_ofertada_id: fornecendo && item.condicaoPagamentoId ? Number(item.condicaoPagamentoId) : null,
        aliquota_icms: aliquota(item.aliquotaIcms),
        aliquota_ipi: aliquota(item.aliquotaIpi),
        aliquota_pis: aliquota(item.aliquotaPis),
        aliquota_cofins: aliquota(item.aliquotaCofins),
        valor_desconto: fornecendo ? c.desconto : 0,
        valor_impostos: fornecendo ? c.tributosSomados : 0,
        valor_frete: fornecendo ? c.frete : 0,
        taxas_adicionais: fornecendo ? c.taxas : 0,
        prazo_entrega: fornecendo && item.prazoEntrega ? parseInt(item.prazoEntrega, 10) : null,
        garantia: fornecendo ? item.garantia || null : null,
        observacao: item.observacao || null,
      }
    }),
  }
}

/* ─────────────────────────────── Mapeamento da API ─────────────────────────────── */

type ApiRecord = Record<string, unknown>

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v))

export function mapearCotacaoApi(data: ApiRecord): {
  info: CotacaoInfo
  itens: PropostaItem[]
  condicoes: CondicaoPagamentoOption[]
  transportadoras: TransportadoraOption[]
} {
  const condicoes = Array.isArray(data.condicoes_pagamento) ? (data.condicoes_pagamento as CondicaoPagamentoOption[]) : []
  const transportadoras = Array.isArray(data.transportadoras)
    ? (data.transportadoras as ApiRecord[]).map((t) => ({ id: str(t.id), nome: str(t.razao_social ?? t.nome), cnpj: str(t.cnpj) }))
    : []
  const propostas = (data.propostas ?? {}) as Record<string, ApiRecord>

  const historicoEnvios = Array.isArray(data.historico_envios)
    ? (data.historico_envios as ApiRecord[]).map((h) => ({
        numeroEnvio: Number(h.numero_envio ?? 1),
        dataArquivamento: formatDataBR(str(h.data_arquivamento)),
        itensCotados: Number(h.itens_cotados ?? 0),
        valorTotal: Number(h.valor_total ?? 0),
      }))
    : []

  const info: CotacaoInfo = {
    cotacaoNumero: str(data.cotacao_numero),
    fornecedorNome: str(data.fornecedor),
    fornecedorDocumento: str(data.fornecedor_documento),
    fornecedorTipoDocumento: data.fornecedor_tipo_documento === 'cpf' ? 'cpf' : 'cnpj',
    empresaNome: str(data.empresa ?? data.empresa_nome ?? data.cotacao_empresa),
    statusConvite: str(data.status_convite),
    dataAbertura: formatDataBR(str(data.data_abertura)),
    dataEncerramento: formatDataBR(str(data.data_encerramento)),
    tokenExpiraEm: formatDataBR(str(data.token_expira_em)),
    dataEnvioConvite: formatDataBR(str(data.data_envio)),
    dataResposta: formatDataBR(str(data.data_resposta)),
    observacao: str(data.observacao),
    transportadoraRecomendadaId: str(data.transportadora_recomendada_id),
    transportadoraRecomendadaNome: str(data.transportadora_recomendada_nome),
    transportadoraRecomendadaCnpj: str(data.transportadora_recomendada_cnpj),
    numeroEnvios: Number(data.numero_envios ?? 0) || undefined,
    historicoEnvios,
  }

  const itens: PropostaItem[] = (Array.isArray(data.itens) ? (data.itens as ApiRecord[]) : []).map((i) => {
    const p = propostas[str(i.id)] ?? {}
    const qtdSolicitada = Number(i.quantidade_solicitada) || 1
    return {
      id: Number(i.id),
      codigo: str(i.produto_codigo),
      produtoNome: str(i.produto_nome) || 'Produto sem nome',
      unidade: str(i.unidade_sigla ?? i.unidade) || 'UN',
      origem: str(i.origem ?? i.solicitacao_numero),
      status: str(i.status),
      quantidadeSolicitada: qtdSolicitada,
      prazoSugerido: str(i.prazo_entrega_sugerido),
      condicaoSugeridaId: str(i.condicao_pagamento_sugerida_id),
      disponivel: p.disponivel !== undefined ? Boolean(p.disponivel) : true,
      modeloOfertado: str(p.modelo_ofertado),
      quantidadeDisponivel: apiToField(p.quantidade_disponivel ?? qtdSolicitada, 'quantity'),
      precoUnitario: apiToField(p.preco_unitario, 'money'),
      condicaoPagamentoId: str(p.condicao_pagamento_ofertada_id),
      prazoEntrega: apiToField(p.prazo_entrega, 'integer'),
      garantia: str(p.garantia),
      observacao: str(p.observacao),
      aliquotaIcms: apiToField(p.aliquota_icms, 'percent'),
      aliquotaIpi: apiToField(p.aliquota_ipi, 'percent'),
      aliquotaPis: apiToField(p.aliquota_pis, 'percent'),
      aliquotaCofins: apiToField(p.aliquota_cofins, 'percent'),
      valorDesconto: apiToField(p.valor_desconto, 'money'),
      taxasAdicionais: apiToField(p.taxas_adicionais, 'money'),
      valorFrete: apiToField(p.valor_frete, 'money'),
    }
  })

  return { info, itens, condicoes, transportadoras }
}

/* ─────────────────────────────── Rascunho local ─────────────────────────────── */

export interface RascunhoProposta {
  salvoEm: string
  itens: PropostaItem[]
  form: DadosGeraisPropostaForm
}

/** Rascunho mais velho que isso é descartado ao abrir (LGPD: guardar só pelo tempo necessário). */
const RETENCAO_RASCUNHO_DIAS = 30
const PREFIXO_RASCUNHO = 'aquisio:proposta-rascunho:'

/*
 * O token do convite é a credencial do fornecedor. Ele não vai em texto puro para
 * a chave do localStorage: a chave usa o SHA-256 do token. Sem Web Crypto
 * (página fora de HTTPS), o rascunho local fica desligado.
 */
async function chaveRascunho(token: string): Promise<string | null> {
  if (!token || typeof crypto === 'undefined' || !crypto.subtle) return null
  try {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`aquisio-rascunho:${token}`))
    const hex = Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
    return `${PREFIXO_RASCUNHO}${hex.slice(0, 40)}`
  } catch {
    return null
  }
}

/** Versões antigas gravavam o token puro na chave: apaga esse resto se existir. */
function apagarChaveLegada(token: string) {
  try {
    window.localStorage.removeItem(`${PREFIXO_RASCUNHO}${token}`)
  } catch {
    /* armazenamento indisponível */
  }
}

function vencido(rascunho: RascunhoProposta): boolean {
  const salvo = Date.parse(rascunho.salvoEm)
  return !Number.isFinite(salvo) || Date.now() - salvo > RETENCAO_RASCUNHO_DIAS * 24 * 60 * 60 * 1000
}

export async function lerRascunho(token: string): Promise<RascunhoProposta | null> {
  apagarChaveLegada(token)
  const chave = await chaveRascunho(token)
  if (!chave) return null
  try {
    const raw = window.localStorage.getItem(chave)
    if (!raw) return null
    const rascunho = JSON.parse(raw) as RascunhoProposta
    if (!rascunho || !Array.isArray(rascunho.itens) || vencido(rascunho)) {
      window.localStorage.removeItem(chave)
      return null
    }
    return rascunho
  } catch {
    return null
  }
}

export async function salvarRascunho(token: string, rascunho: RascunhoProposta): Promise<boolean> {
  const chave = await chaveRascunho(token)
  if (!chave) return false
  try {
    window.localStorage.setItem(chave, JSON.stringify(rascunho))
    return true
  } catch {
    return false
  }
}

export async function apagarRascunho(token: string): Promise<void> {
  apagarChaveLegada(token)
  const chave = await chaveRascunho(token)
  if (!chave) return
  try {
    window.localStorage.removeItem(chave)
  } catch {
    /* armazenamento indisponível: nada a apagar */
  }
}

/** Aplica o rascunho sobre os itens vindos da API, casando por id (itens novos ficam como vieram). */
export function aplicarRascunho(itensApi: PropostaItem[], rascunho: RascunhoProposta): PropostaItem[] {
  const porId = new Map(rascunho.itens.map((i) => [i.id, i]))
  return itensApi.map((item) => {
    const salvo = porId.get(item.id)
    if (!salvo) return item
    return {
      ...salvo,
      // Dados do pedido sempre vêm da API (o comprador pode ter mudado).
      codigo: item.codigo,
      produtoNome: item.produtoNome,
      unidade: item.unidade,
      origem: item.origem,
      quantidadeSolicitada: item.quantidadeSolicitada,
      prazoSugerido: item.prazoSugerido,
      condicaoSugeridaId: item.condicaoSugeridaId,
    }
  })
}

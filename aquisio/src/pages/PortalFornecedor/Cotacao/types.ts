/**
 * Estado de um item da proposta no portal do fornecedor.
 *
 * Todos os campos numéricos digitáveis ficam como string no formato brasileiro
 * ("5.250,00", "1,65") enquanto o fornecedor edita; a conversão para número
 * acontece só no cálculo e no envio (ver proposta.ts).
 */
export interface PropostaItem {
  id: number
  codigo: string
  produtoNome: string
  unidade: string
  origem: string
  status?: string
  quantidadeSolicitada: number
  /** Prazo sugerido pelo comprador, em dias (referência, não obriga). */
  prazoSugerido?: string
  /** Condição sugerida pelo comprador (referência, não obriga). */
  condicaoSugeridaId?: string
  disponivel: boolean
  modeloOfertado: string
  quantidadeDisponivel: string
  precoUnitario: string
  condicaoPagamentoId: string
  prazoEntrega: string
  garantia: string
  observacao: string
  aliquotaIcms: string
  aliquotaIpi: string
  aliquotaPis: string
  aliquotaCofins: string
  valorDesconto: string
  taxasAdicionais: string
  valorFrete: string
}

export interface CondicaoPagamentoOption {
  id: number | string
  codigo: string
  descricao: string
}

export interface TransportadoraOption {
  id: number | string
  nome: string
  cnpj?: string
}

/**
 * Forma de destaque dos tributos na resposta (RF12):
 * - `inclusos`: ICMS, PIS e COFINS já estão no preço unitário (padrão da NF-e); só o IPI é somado.
 * - `somados`: todos os tributos são somados ao preço unitário.
 */
export type FormaDestaqueTributos = 'inclusos' | 'somados'

export interface DadosGeraisPropostaForm {
  modalidadeFrete: string
  transportadoraId: string
  transportadoraCnpj: string
  transportadoraNome: string
  validadeProposta: string
  observacao: string
  formaDestaque: FormaDestaqueTributos
}

export interface HistoricoEnvioProposta {
  numeroEnvio: number
  dataArquivamento: string
  itensCotados: number
  valorTotal: number
}

export interface CotacaoInfo {
  cotacaoNumero: string | number
  fornecedorNome: string
  fornecedorDocumento?: string
  fornecedorTipoDocumento?: 'cpf' | 'cnpj'
  empresaNome?: string
  statusConvite: string
  dataAbertura?: string
  /** Data de encerramento já formatada em dd/mm/aaaa. */
  dataEncerramento?: string
  /** Validade do link de acesso (token_expira_em) formatada em dd/mm/aaaa. */
  tokenExpiraEm?: string
  dataEnvioConvite?: string
  dataResposta?: string
  observacao?: string
  transportadoraRecomendadaId?: string
  transportadoraRecomendadaNome?: string
  transportadoraRecomendadaCnpj?: string
  numeroEnvios?: number
  historicoEnvios?: HistoricoEnvioProposta[]
}

export interface TotaisItem {
  quantidade: number
  preco: number
  bruto: number
  desconto: number
  base: number
  icms: number
  ipi: number
  pis: number
  cofins: number
  /** Tributos somados ao preço conforme a forma de destaque. */
  tributosSomados: number
  /** Tributos já contidos no preço (apenas informativo). */
  tributosInclusos: number
  frete: number
  taxas: number
  subtotal: number
}

export interface TotaisCalculados {
  subtotalBruto: number
  totalDescontos: number
  totalIcms: number
  totalIpi: number
  totalPis: number
  totalCofins: number
  totalTributosSomados: number
  totalTributosInclusos: number
  totalFrete: number
  totalOutrasTaxas: number
  totalGeral: number
}

export type SituacaoItem = 'pendente' | 'pronto' | 'nao_fornece' | 'nao_cotado'

export type ErrosItem = Partial<Record<'precoUnitario' | 'quantidadeDisponivel' | 'condicaoPagamentoId' | 'prazoEntrega' | 'aliquotas', string>>

export type ErrosGerais = Partial<Record<'validadeProposta' | 'modalidadeFrete' | 'transportadoraCnpj', string>>

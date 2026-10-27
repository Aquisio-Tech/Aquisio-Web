import type { CondicaoPagamentoOption, CotacaoInfo, DadosGeraisPropostaForm, PropostaItem, TransportadoraOption } from './types'

/**
 * Dados de demonstração do portal (tokens "demo", "teste" e "respondido").
 * Só existem para apresentação/desenvolvimento: um token real NUNCA cai aqui por erro de rede.
 */
export const TOKENS_DEMO = new Set(['demo', 'teste', 'respondido'])
export const TOKENS_DEMO_ERRO = new Set(['expirado', 'invalido'])

export function isTokenDemo(token?: string): boolean {
  return !!token && (TOKENS_DEMO.has(token) || TOKENS_DEMO_ERRO.has(token))
}

export const DEMO_COTACAO: CotacaoInfo = {
  cotacaoNumero: 'COT-2026-0042',
  fornecedorNome: 'Dell Computadores do Brasil Ltda',
  fornecedorDocumento: '72.381.189/0001-10',
  fornecedorTipoDocumento: 'cnpj',
  empresaNome: 'AQUISIO Gestão de Suprimentos S/A',
  statusConvite: 'enviado',
  dataAbertura: '15/10/2026',
  dataEncerramento: '30/11/2026',
  observacao:
    'Cotação prioritária para renovação do parque de TI da matriz. Entregas parciais autorizadas. Frete CIF preferencial.',
  transportadoraRecomendadaId: '7',
  transportadoraRecomendadaNome: 'TransLog Cargas Rápidas Ltda',
  transportadoraRecomendadaCnpj: '33.221.144/0001-77',
}

export const DEMO_CONDICOES: CondicaoPagamentoOption[] = [
  { id: 1, codigo: 'AV', descricao: 'À vista (5% de desconto financeiro)' },
  { id: 2, codigo: '14D', descricao: '14 dias, boleto' },
  { id: 3, codigo: '28D', descricao: '28 dias, boleto' },
  { id: 4, codigo: '30/60/90', descricao: '30, 60 e 90 dias, boleto' },
]

export const DEMO_TRANSPORTADORAS: TransportadoraOption[] = [
  { id: '7', nome: 'TransLog Cargas Rápidas Ltda', cnpj: '33.221.144/0001-77' },
  { id: '9', nome: 'Rodovia Sul Transportes Ltda', cnpj: '11.444.777/0001-61' },
]

const vazio = {
  modeloOfertado: '',
  precoUnitario: '',
  condicaoPagamentoId: '',
  prazoEntrega: '',
  garantia: '',
  observacao: '',
  aliquotaIcms: '',
  aliquotaIpi: '',
  aliquotaPis: '',
  aliquotaCofins: '',
  valorDesconto: '',
  taxasAdicionais: '',
  valorFrete: '',
}

/** Itens como o fornecedor os recebe: só o pedido, nada preenchido. */
export const DEMO_ITENS_EM_BRANCO: PropostaItem[] = [
  {
    ...vazio,
    id: 1,
    codigo: 'PROD-00104',
    produtoNome: 'Notebook Dell Latitude 5440 i7 16GB 512GB SSD',
    unidade: 'UN',
    origem: 'SOL-2026-0089',
    quantidadeSolicitada: 5,
    prazoSugerido: '15',
    condicaoSugeridaId: '3',
    disponivel: true,
    quantidadeDisponivel: '5',
  },
  {
    ...vazio,
    id: 2,
    codigo: 'PROD-00215',
    produtoNome: 'Monitor Dell 27 4K P2723DE USB-C Hub',
    unidade: 'UN',
    origem: 'SOL-2026-0089',
    quantidadeSolicitada: 10,
    prazoSugerido: '10',
    condicaoSugeridaId: '3',
    disponivel: true,
    quantidadeDisponivel: '10',
  },
  {
    ...vazio,
    id: 3,
    codigo: 'PROD-00330',
    produtoNome: 'Kit Teclado e Mouse Sem Fio Dell Pro KM5221W',
    unidade: 'CJ',
    origem: 'SOL-2026-0092',
    quantidadeSolicitada: 15,
    prazoSugerido: '5',
    disponivel: true,
    quantidadeDisponivel: '15',
  },
  {
    ...vazio,
    id: 4,
    codigo: 'PROD-00412',
    produtoNome: 'Cabo Patch Cord Cat6 Furukawa Gigalan 2,5 m Azul',
    unidade: 'UN',
    origem: 'SOL-2026-0095',
    quantidadeSolicitada: 30,
    prazoSugerido: '3',
    disponivel: true,
    quantidadeDisponivel: '30',
  },
]

/** Mesmos itens já preenchidos (botão "Preencher Mock" da barra de testes e token "respondido"). */
export const DEMO_ITENS_PREENCHIDOS: PropostaItem[] = [
  {
    ...DEMO_ITENS_EM_BRANCO[0],
    modeloOfertado: 'Latitude 5440 Core i7-1355U',
    precoUnitario: '5.250,00',
    condicaoPagamentoId: '3',
    prazoEntrega: '10',
    garantia: '36 meses ProSupport',
    observacao: 'Embalagem original lacrada com fonte 65W USB-C.',
    aliquotaIcms: '12',
    aliquotaIpi: '0',
    aliquotaPis: '1,65',
    aliquotaCofins: '7,6',
    valorDesconto: '250,00',
    valorFrete: '120,00',
  },
  {
    ...DEMO_ITENS_EM_BRANCO[1],
    modeloOfertado: 'Dell P2723DE QHD Hub',
    precoUnitario: '1.890,00',
    condicaoPagamentoId: '3',
    prazoEntrega: '7',
    garantia: '36 meses Advanced Exchange',
    aliquotaIcms: '12',
    aliquotaIpi: '5',
    aliquotaPis: '1,65',
    aliquotaCofins: '7,6',
    valorFrete: '80,00',
  },
  {
    ...DEMO_ITENS_EM_BRANCO[2],
    modeloOfertado: 'KM5221W ABNT2',
    precoUnitario: '165,00',
    condicaoPagamentoId: '3',
    prazoEntrega: '3',
    garantia: '12 meses',
    observacao: 'Pilhas inclusas.',
    aliquotaIcms: '18',
    valorFrete: '40,00',
  },
  {
    ...DEMO_ITENS_EM_BRANCO[3],
    disponivel: false,
    quantidadeDisponivel: '0',
    observacao: 'Sem estoque na distribuidora até dezembro.',
  },
]

export function demoFormGeralPreenchido(): DadosGeraisPropostaForm {
  return {
    modalidadeFrete: 'cif',
    transportadoraId: '7',
    transportadoraCnpj: '33.221.144/0001-77',
    transportadoraNome: 'TransLog Cargas Rápidas Ltda',
    validadeProposta: '2026-12-15',
    observacao: 'Faturamento mínimo de R$ 1.000,00 por entrega.',
    formaDestaque: 'inclusos',
  }
}

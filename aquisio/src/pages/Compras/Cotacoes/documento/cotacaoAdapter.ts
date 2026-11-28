import { CotacoesService, type Cotacao } from '../../../../services/apiServices'
import { codigoDocumento, dataISO } from '../../../../components/DocumentoModal/formatos'
import type { CondicaoPagamento } from '../../../../services/apiServices'
import { listarCondicoes, valorBuscaCondicao } from '../../shared/condicoes'

/*
 * Tudo o que a tela de cotação sabe sobre a API fica AQUI.
 *
 * Hoje a API só aceita itens e convites pelo PUT da capa, com a lista inteira:
 *   PUT /cotacoes/{id} { itens: [...] }        → apaga e recria TODOS os itens (ids novos)
 *   PUT /cotacoes/{id} { fornecedores: [...] } → substitui os convites
 * Quando o backend ganhar rotas próprias (POST/PATCH /cotacoes/{id}/itens...),
 * só as funções `salvarItens` e `salvarConvites` mudam; as telas continuam iguais.
 */

type Raw = Record<string, unknown>

export type StatusCotacao = 'aberto' | 'fechado' | 'concluido' | 'cancelado'

export const ROTULO_STATUS: Record<StatusCotacao, string> = {
  aberto: 'Aberta',
  fechado: 'Fechada',
  concluido: 'Concluída',
  cancelado: 'Cancelada',
}

export const TIPO_STATUS: Record<StatusCotacao, 'warning' | 'info' | 'success' | 'error'> = {
  aberto: 'warning',
  fechado: 'info',
  concluido: 'success',
  cancelado: 'error',
}

export interface OrigemItem {
  solicitacaoItemId: number
  quantidade: number
}

export interface ItemCotacao {
  id: string
  produtoId: number
  codigo: string
  nome: string
  categoria: string
  unidade: string
  quantidade: number
  condicaoId: string
  condicaoRotulo: string
  /** Valor inicial do campo de busca ("COD - Descrição"). */
  condicaoBusca: string
  prazo: number | null
  solicitacaoNumero: string
  origens: OrigemItem[]
}

export interface ConviteCotacao {
  id: string
  fornecedorId: number
  nome: string
  email: string
  status: string
  dataEnvio: string
  dataVisualizacao: string
  dataResposta: string
  envios: number
  validade: string
}

export interface CotacaoDetalhe {
  id: string
  codigo: string
  status: StatusCotacao
  compradorId: string
  compradorMatricula?: string
  compradorNome: string
  empresa: string
  dataAbertura: string
  dataEncerramento: string
  observacao: string
  itens: ItemCotacao[]
  convites: ConviteCotacao[]
  totalRespostas: number
  temPropostas: boolean
  vencedorNome: string
}

const texto = (v: unknown) => (v === null || v === undefined ? '' : String(v))

export function mapearCotacao(raw: Cotacao, condicoes: CondicaoPagamento[] = []): CotacaoDetalhe {
  const r = raw as unknown as Raw
  const origensPorItem = (r.origens ?? {}) as Record<string, Raw[]>
  const itensRaw = (raw.itens ?? []) as Raw[]
  const convitesRaw = ((raw.fornecedores ?? []) as unknown[]).filter((f): f is Raw => typeof f === 'object' && f !== null)
  const propostas = (r.propostas ?? []) as Raw[]

  const itens: ItemCotacao[] = itensRaw.map((i) => {
    const id = texto(i.id)
    const origens = (origensPorItem[id] ?? []).map((o) => ({
      solicitacaoItemId: Number(o.solicitacao_produto_item_id),
      quantidade: Number(o.quantidade_aplicada ?? 0),
    }))
    return {
      id,
      produtoId: Number(i.produto_id),
      codigo: texto(i.produto_codigo),
      nome: texto(i.produto_nome) || 'Produto',
      categoria: texto(i.categoria_nome ?? i.categoria ?? (i.produto as Raw)?.categoria_nome ?? (i.produto as Raw)?.categoria ?? ''),
      unidade: texto(i.unidade_sigla) || 'UN',
      quantidade: Number(i.quantidade_solicitada ?? 0),
      condicaoId: texto(i.condicao_pagamento_sugerida_id),
      condicaoRotulo: texto(i.condicao_pagamento_sugerida_label),
      condicaoBusca: valorBuscaCondicao(condicoes, i.condicao_pagamento_sugerida_id, texto(i.condicao_pagamento_sugerida_label)),
      prazo: i.prazo_entrega_sugerido === null || i.prazo_entrega_sugerido === undefined ? null : Number(i.prazo_entrega_sugerido),
      solicitacaoNumero: i.solicitacao_numero ? codigoDocumento('SOL', i.solicitacao_numero, i.solicitacao_exercicio, raw.criado_em) : '',
      // Sem o detalhe de origens, o item tem uma origem só: a do próprio registro.
      origens: origens.length
        ? origens
        : [{ solicitacaoItemId: Number(i.solicitacao_produto_item_id), quantidade: Number(i.quantidade_solicitada ?? 0) }],
    }
  })

  const convites: ConviteCotacao[] = convitesRaw.map((c) => ({
    id: texto(c.id),
    fornecedorId: Number(c.fornecedor_id ?? c.id),
    nome: texto(c.razao_social ?? c.nome_fantasia) || 'Fornecedor',
    email: texto(c.email),
    status: texto(c.status_convite) || 'pendente',
    dataEnvio: texto(c.data_envio),
    dataVisualizacao: texto(c.data_visualizacao),
    dataResposta: texto(c.data_resposta),
    envios: Number(c.numero_envios ?? 0),
    validade: texto(c.validade_proposta),
  }))

  const status = (['aberto', 'fechado', 'concluido', 'cancelado'].includes(raw.status) ? raw.status : 'aberto') as StatusCotacao
  const comprador = (r.comprador_responsavel ?? r.compradorResponsavel) as Raw | undefined

  return {
    id: String(raw.id),
    codigo: raw.codigo ? raw.codigo.replace(/-/g, '') : codigoDocumento('COT', raw.numero, raw.exercicio, raw.data_abertura, raw.criado_em),
    status,
    compradorId: texto(raw.comprador_responsavel_id),
    compradorMatricula: texto(r.comprador_matricula ?? comprador?.matricula),
    compradorNome: texto(raw.comprador_nome ?? comprador?.nome),
    empresa: texto(raw.empresa?.nome_fantasia ?? raw.empresa?.razao_social ?? raw.empresa_nome),
    dataAbertura: dataISO(raw.data_abertura),
    dataEncerramento: dataISO(raw.data_encerramento),
    observacao: texto(raw.observacao),
    itens,
    convites,
    totalRespostas: convites.filter((c) => c.status === 'respondido').length || Number(raw.total_respostas ?? 0),
    temPropostas: propostas.length > 0 || convites.some((c) => c.status === 'respondido'),
    vencedorNome: texto(r.vencedor_nome),
  }
}

export async function carregarCotacao(id: string): Promise<CotacaoDetalhe> {
  const [raw, condicoes] = await Promise.all([CotacoesService.getById(id), listarCondicoes()])
  return mapearCotacao(raw, condicoes)
}

export interface DadosCapa {
  dataAbertura: string
  dataEncerramento: string
  observacao: string
  compradorId?: string
}

function corpoCapa(dados: DadosCapa) {
  return {
    data_abertura: dados.dataAbertura,
    data_encerramento: dados.dataEncerramento,
    observacao: dados.observacao.trim() || null,
    ...(dados.compradorId ? { comprador_responsavel_id: Number(dados.compradorId) } : {}),
  }
}

export async function criarCotacao(dados: DadosCapa): Promise<string> {
  const criada = await CotacoesService.create(corpoCapa(dados))
  return String(criada.id)
}

export async function salvarCapa(id: string, dados: DadosCapa, abertura: string): Promise<void> {
  const corpo = corpoCapa(dados)
  // A API recusa abertura no passado; se a data não mudou, não reenviamos.
  if (corpo.data_abertura === abertura) {
    delete (corpo as Partial<typeof corpo>).data_abertura
  }
  await CotacoesService.update(id, corpo)
}

export async function alterarStatus(id: string, status: Exclude<StatusCotacao, 'aberto'>): Promise<void> {
  await CotacoesService.update(id, { status })
}

/** Grava a lista COMPLETA de itens (cada origem vira uma linha; a API soma as do mesmo produto). */
export async function salvarItens(id: string, itens: ItemCotacao[]): Promise<void> {
  const linhas = itens.flatMap((item) =>
    item.origens.map((origem) => ({
      solicitacao_produto_item_id: origem.solicitacaoItemId,
      produto_id: item.produtoId,
      quantidade_solicitada: origem.quantidade,
      condicao_pagamento_sugerida_id: item.condicaoId ? Number(item.condicaoId) : null,
      prazo_entrega_sugerido: item.prazo,
    })),
  )
  await CotacoesService.update(id, { itens: linhas })
}

export async function salvarConvites(id: string, fornecedorIds: number[]): Promise<void> {
  await CotacoesService.update(id, { fornecedores: [...new Set(fornecedorIds)] })
}

export async function reenviarConvite(id: string, fornecedorId: number): Promise<string> {
  // O serviço já desembrulha `data`; aceitamos os dois formatos por segurança.
  const resposta = (await CotacoesService.reenviarConvite(id, fornecedorId)) as unknown as Raw
  const dados = (resposta.data ?? resposta) as Raw
  return texto(dados.full_url ?? dados.link)
}

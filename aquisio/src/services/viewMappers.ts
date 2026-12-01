import type {
  Categoria,
  CondicaoPagamento,
  Cotacao,
  Departamento,
  Fornecedor,
  NotaFiscal,
  OrdemCompra,
  Produto,
  SolicitacaoProduto,
  UnidadeMedida,
  Usuario,
} from './apiServices'
import { maskCep, maskTelefone } from '../utils/masks'
import { formatSystemCode } from '../components/LookupModal/entityRegistry'
import { codigoDocumento } from '../components/DocumentoModal/formatos'

// ---------------------------------------------------------------------------
// Mapeamento API (snake_case) -> View (camelCase usado pelas telas/modais).
// As telas consomem estes tipos; os payloads de escrita convertem de volta
// para snake_case via *FormToPayload. Erros de API propagam (throw) — nunca
// há fallback silencioso para mock.
// ---------------------------------------------------------------------------

export type UsuarioView = {
  id: string
  matricula: string
  nome: string
  email: string
  departamentoId: string
  departamentoNome?: string
  perfil: string
  rawPerfil?: string
  telefone?: string
  cep?: string
  status: 'Ativo' | 'Inativo'
  dataCadastro: string
}

export type DepartamentoView = {
  id: string
  codigo: string
  nome: string
  gerenteResponsavelId?: string
  gerenteResponsavel: string
  status: 'Ativo' | 'Inativo'
}

export type FornecedorView = {
  id: string
  codigo: string
  razaoSocial: string
  nomeFantasia?: string
  documentoTipo?: 'CNPJ' | 'CPF'
  documento: string
  cnpj: string
  inscricaoEstadual?: string
  tipoEmpresa: 'Matriz' | 'Filial'
  matrizVinculadaId?: string
  matrizVinculadaNome?: string
  email?: string
  telefone?: string
  cidadeUF: string
  cep?: string
  logradouro?: string
  numero?: string
  complemento?: string
  bairro?: string
  pais?: string
  cidade?: string
  estado?: string
  categorias: { id: string; nome: string }[]
  categoria?: string
  responsavel: string
  responsavelNome?: string
  status: 'Ativo' | 'Inativo'
  dataCadastro?: string
}

export type ProdutoView = {
  id: string
  codigo: string
  descricao: string
  unidade: string
  unidadeId?: string
  categoria: string
  categoriaId?: string
  categoriaCodigo?: string
  ncm?: string
  precoEstimado?: string
  status: 'Ativo' | 'Inativo'
}

export type CategoriaView = {
  id: string
  codigo: string
  nome: string
  reservada?: boolean
  produtosVinculados?: number
  status: 'Ativo' | 'Inativo'
}

export type CondicaoPagamentoView = {
  id: string
  codigo: string
  descricao: string
  prazoMedio?: number
  qtdParcelas?: number
  diasParcelas?: string
  status: 'Ativo' | 'Inativo'
}

export type UnidadeMedidaView = {
  id: string
  codigo: string
  nome: string
  descricao: string
  simbolo: string
  sigla?: string
  tipo?: string
  status: 'Ativo' | 'Inativo'
}

function statusLabel(status: boolean): 'Ativo' | 'Inativo' {
  return status ? 'Ativo' : 'Inativo'
}

function dataBR(iso?: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR')
}

export function perfilLabel(perfil?: string | null): string {
  if (!perfil) return 'Usuário'
  return perfil.charAt(0).toUpperCase() + perfil.slice(1)
}

function soDigitos(v?: string | null): string {
  return (v ?? '').replace(/\D/g, '')
}

export function formatarCnpj(cnpj: string): string {
  const d = soDigitos(cnpj)
  if (d.length !== 14) return cnpj || ''
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12, 14)}`
}

export function formatarCpf(cpf: string): string {
  const d = soDigitos(cpf).slice(0, 11)
  if (d.length !== 11) return cpf || ''
  return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
}

// --- Usuários --------------------------------------------------------

export function mapUsuarioToView(u: Usuario): UsuarioView {
  return {
    id: String(u.id),
    matricula: formatSystemCode('usuarios', u),
    nome: u.nome,
    email: u.email,
    departamentoId: String(u.departamento_id),
    departamentoNome: u.departamento?.nome,
    perfil: perfilLabel(u.perfil),
    rawPerfil: u.perfil ? String(u.perfil).toLowerCase() : undefined,
    telefone: u.contato ?? undefined,
    status: statusLabel(u.status),
    dataCadastro: dataBR(u.criado_em),
  }
}

export function mapUsuarioFormToPayload(data: Record<string, unknown>): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  const departamentoId = [data.departamentoId, data.departamento_id]
    .map((value) => Number(value))
    .find((value) => Number.isInteger(value) && value > 0)
  if (data.matricula) payload.matricula = data.matricula
  if (data.nome) payload.nome = data.nome
  if (data.email) payload.email = data.email
  if (data.senha) payload.senha = data.senha
  if (departamentoId === undefined) {
    throw new Error('Selecione um departamento válido antes de salvar.')
  }
  payload.departamento_id = departamentoId
  if (data.telefone) payload.contato = data.telefone
  if (typeof data.perfil === 'string') payload.perfil = data.perfil.toLowerCase()
  if (data.status === 'Ativo' || data.status === 'Inativo') payload.status = data.status === 'Ativo'
  else if (typeof data.status === 'boolean') payload.status = data.status
  return payload
}

// --- Departamentos ----------------------------------------------------

export function mapDepartamentoToView(d: Departamento): DepartamentoView {
  return {
    id: String(d.id),
    codigo: formatSystemCode('departamentos', d),
    nome: d.nome,
    gerenteResponsavelId: d.gerente_id ? String(d.gerente_id) : undefined,
    gerenteResponsavel: d.gerente_nome || '—',
    status: statusLabel(d.status),
  }
}

export function mapDepartamentoFormToPayload(data: Record<string, unknown>): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  if (data.codigo) payload.codigo = String(data.codigo).replace(/-/g, '').trim().toUpperCase()
  if (data.nome) payload.nome = data.nome
  const gerenteId = Number(data.gerenteResponsavelId ?? data.gerente_responsavel_id ?? data.gerenteResponsavel)
  if (Number.isInteger(gerenteId) && gerenteId > 0) {
    payload.gerente_responsavel_id = gerenteId
  }
  if (data.status === 'Ativo' || data.status === 'Inativo') payload.status = data.status === 'Ativo'
  else if (typeof data.status === 'boolean') payload.status = data.status
  return payload
}

// --- Fornecedores ------------------------------------------------------

export function mapFornecedorToView(f: Fornecedor): FornecedorView {
  const typed = f as Fornecedor & Record<string, any>
  const isCpf = typed.tipo_documento === 'cpf'
  const matrizId = typed.fornecedor_matriz_id ? String(typed.fornecedor_matriz_id) : ''
  const matrizObj = typed.matriz as Record<string, any> | null | undefined
  const matrizLabel = matrizObj
    ? `${formatSystemCode('fornecedores', matrizObj)} - ${matrizObj.razao_social || matrizObj.nome_fantasia || ''}`
    : ''

  return {
    id: String(f.id),
    codigo: formatSystemCode('fornecedores', f),
    razaoSocial: f.razao_social,
    nomeFantasia: f.nome_fantasia ?? undefined,
    documentoTipo: isCpf ? 'CPF' : 'CNPJ',
    documento: isCpf ? formatarCpf(String(typed.cpf ?? '')) : formatarCnpj(f.cnpj ?? ''),
    cnpj: f.cnpj ? formatarCnpj(f.cnpj) : '',
    inscricaoEstadual: typed.inscricao_estadual ?? undefined,
    tipoEmpresa: matrizId ? 'Filial' : 'Matriz',
    matrizVinculadaId: matrizId || undefined,
    matrizVinculadaNome: matrizLabel || undefined,
    email: f.email ?? undefined,
    telefone: f.telefone ? maskTelefone(f.telefone) : undefined,
    cep: typed.endereco?.cep ? maskCep(String(typed.endereco.cep)) : undefined,
    logradouro: typed.endereco?.logradouro ?? undefined,
    numero: typed.endereco?.numero ?? undefined,
    complemento: typed.endereco?.complemento ?? undefined,
    bairro: typed.endereco?.bairro ?? undefined,
    pais: typed.endereco?.pais ?? 'Brasil',
    cidadeUF: typed.endereco ? `${typed.endereco.cidade ?? ''}/${typed.endereco.estado ?? ''}` : '—',
    cidade: typed.endereco?.cidade ?? undefined,
    estado: typed.endereco?.estado ?? undefined,
    categorias: (typed.categorias ?? []).map((item: any) => ({ id: String(item.id), nome: item.nome })),
    categoria: '',
    responsavel: typed.nome_responsavel ?? '—',
    responsavelNome: typed.nome_responsavel ?? undefined,
    status: statusLabel(f.status),
  }
}

export function mapFornecedorFormToPayload(data: Record<string, unknown>): Record<string, unknown> {
  const doc = String(data.documento ?? data.cnpj ?? '')
  const tipo = String(data.documentoTipo ?? 'CNPJ').toLowerCase()
  const addressKeys = ['pais', 'estado', 'cidade', 'cep', 'logradouro', 'numero', 'complemento', 'bairro']
  const endereco = Object.fromEntries(addressKeys.map((key) => [key, key === 'cep' ? soDigitos(String(data[key] ?? '')) || null : data[key] ?? null]))
  return {
    tipo_documento: tipo,
    razao_social: data.razaoSocial ?? data.razao_social,
    nome_fantasia: (data.nomeFantasia as string) || null,
    ...(tipo === 'cpf' ? { cpf: soDigitos(doc), cnpj: null } : { cnpj: soDigitos(doc), cpf: null }),
    inscricao_estadual: data.inscricaoEstadual || null,
    nome_responsavel: data.responsavelNome || null,
    fornecedor_matriz_id: data.matrizVinculadaId ? Number(data.matrizVinculadaId) : null,
    categorias: Array.isArray(data.categorias) ? data.categorias.map((item: any) => Number(item.id)) : [],
    endereco,
    email: (data.email as string) || null,
    telefone: soDigitos(String(data.telefone ?? '')) || null,
    status: data.status === 'Inativo' ? false : true,
  }
}

// --- Produtos ----------------------------------------------------------

export function mapProdutoToView(p: Produto): ProdutoView {
  const principal = p.unidades?.find((u) => u.principal) ?? p.unidades?.[0]
  const unidadeObj = principal?.unidade_medida ?? principal?.unidadeMedida
  return {
    id: String(p.id),
    codigo: formatSystemCode('produtos', p),
    descricao: p.nome,
    unidade: unidadeObj?.sigla ?? 'UN',
    unidadeId: unidadeObj?.id ? String(unidadeObj.id) : undefined,
    categoria: p.categoria?.nome ?? '',
    categoriaId: p.categoria_id ? String(p.categoria_id) : undefined,
    categoriaCodigo: p.categoria ? formatSystemCode('categorias', p.categoria) : undefined,
    ncm: p.ncm ?? undefined,
    status: statusLabel(p.status),
  }
}

export function mapProdutoFormToPayload(data: Record<string, unknown>): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  if (data.codigo) payload.codigo = data.codigo
  if (data.descricao) {
    payload.nome = data.descricao
    payload.descricao = data.descricao
  }
  if (data.categoriaId) payload.categoria_id = Number(data.categoriaId)
  else if (data.categoria_id) payload.categoria_id = Number(data.categoria_id)
  const unidadeId = Number(data.unidadeId ?? data.unidade_medida_id)
  if (Number.isInteger(unidadeId) && unidadeId > 0) {
    payload.unidade_medida_id = unidadeId
  }
  if (data.unidade) {
    payload.unidade_sigla = String(data.unidade).trim()
  }
  if (data.ncm) payload.ncm = soDigitos(String(data.ncm))
  if (data.status === 'Ativo' || data.status === 'Inativo') payload.status = data.status === 'Ativo'
  else if (typeof data.status === 'boolean') payload.status = data.status
  return payload
}

// --- Categorias --------------------------------------------------------

export function mapCategoriaToView(c: Categoria, _index = 0): CategoriaView {
  return {
    id: String(c.id),
    codigo: formatSystemCode('categorias', c),
    nome: c.nome,
    reservada: Boolean(c.reservada),
    produtosVinculados: c.produtos_vinculados ?? 0,
    status: statusLabel(c.status),
  }
}

export function mapCategoriaFormToPayload(data: Record<string, unknown>): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  if (data.nome) payload.nome = data.nome
  if (data.status === 'Ativo' || data.status === 'Inativo') payload.status = data.status === 'Ativo'
  else if (typeof data.status === 'boolean') payload.status = data.status
  return payload
}

// --- Condições de pagamento --------------------------------------------

export function mapCondicaoToView(c: CondicaoPagamento): CondicaoPagamentoView {
  const diasMedio = c.dias_medio !== null && c.dias_medio !== undefined ? Number(c.dias_medio) : 0
  const desc = String(c.descricao ?? '')
  const matchParcelado = desc.match(/(\d+(?:\s*\/\s*\d+)+)/)
  let qtdParcelas = 1
  let diasParcelas = String(Math.round(diasMedio))
  if (matchParcelado) {
    const partes = matchParcelado[1].split('/').map((s) => s.trim()).filter(Boolean)
    qtdParcelas = partes.length
    diasParcelas = partes.join('/')
  } else if (diasMedio <= 0) {
    qtdParcelas = 1
    diasParcelas = '0'
  }

  return {
    id: String(c.id),
    codigo: formatSystemCode('condicoesPagamento', c),
    descricao: c.descricao,
    prazoMedio: diasMedio,
    qtdParcelas,
    diasParcelas,
    status: statusLabel(c.status),
  }
}

export function mapCondicaoFormToPayload(data: Record<string, unknown>): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  if (data.codigo) payload.codigo = String(data.codigo).replace(/-/g, '').trim().toUpperCase()
  if (data.descricao) payload.descricao = data.descricao
  if (data.dias_medio !== undefined) {
    payload.dias_medio = Number(data.dias_medio)
  } else if (data.diasParcelas !== undefined && String(data.diasParcelas).trim() !== '') {
    const nums = String(data.diasParcelas)
      .split(/[\/,;]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n) && n >= 0)
    if (nums.length > 0) {
      payload.dias_medio = Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2))
    }
  } else if (data.qtdParcelas !== undefined) {
    payload.dias_medio = Number(data.qtdParcelas ?? 0)
  }
  if (data.status === 'Ativo' || data.status === 'Inativo') payload.status = data.status === 'Ativo'
  else if (typeof data.status === 'boolean') payload.status = data.status
  return payload
}

// --- Unidades de medida -------------------------------------------------

export function mapUnidadeToView(u: UnidadeMedida, _index = 0): UnidadeMedidaView {
  return {
    id: String(u.id),
    codigo: formatSystemCode('unidadesMedida', u),
    nome: u.descricao ?? u.sigla,
    descricao: u.descricao ?? u.sigla,
    simbolo: u.sigla,
    sigla: u.sigla,
    tipo: u.tipo ?? undefined,
    status: statusLabel(u.status),
  }
}

export function mapUnidadeFormToPayload(data: Record<string, unknown>): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  const sigla = String(data.sigla ?? data.simbolo ?? '')
  if (sigla) payload.sigla = sigla
  if (data.descricao ?? data.nome) payload.descricao = String(data.descricao ?? data.nome)
  payload.tipo = String(data.tipo ?? 'unidade')
  if (data.status === 'Ativo' || data.status === 'Inativo') payload.status = data.status === 'Ativo'
  return payload
}

// --- Documentos (solicitações / cotações / OC / NF-e) -------------------
// Views compatíveis com o formato legado das telas (mockServices).

export type SolicitacaoItemView = {
  id: string
  produtoId: string
  produtoNome: string
  quantidade: string
  observacao: string
  status?: string
}

export type SolicitacaoView = {
  id: string
  codigo: string
  departamento: string
  departamentoId: string
  solicitante: string
  solicitanteId: string
  justificativa: string
  data: string
  status: 'Aberto' | 'Autorizado' | 'Em Cotação' | 'Concluído' | 'Cancelado'
  itens?: SolicitacaoItemView[]
}

export type CotacaoView = {
  id: string
  codigo: string
  comprador?: string
  empresa?: string
  periodo: string
  convidados: string
  respostas: string
  vencedor: string
  vencedorId?: number | null
  ordemCompraId?: number | null
  status: 'Aberta' | 'Fechada' | 'Concluída' | 'Cancelada'
  totalItens?: number
  itens?: Array<Record<string, unknown>>
  fornecedores?: Array<Record<string, unknown>>
  propostas?: Array<Record<string, unknown>>
  rawCotacao?: any
}

export type OrdemCompraView = {
  id: string
  codigo: string
  comprador?: string
  fornecedor: string
  fornecedorCodigo: string
  data: string
  valor: string
  status: 'Aberto' | 'Autorizado' | 'Enviado' | 'Parcialmente Atendido' | 'Concluído' | 'Cancelado'
  aceiteFornecedor?: 'Pendente' | 'Aceita' | 'Recusada'
  motivoRecusa?: string
  condicaoPagamento?: string
  observacao?: string | null
  itens?: Array<Record<string, unknown>>
  rawOrdem?: OrdemCompra
}

export type NotaEntradaView = {
  id: string
  nfe: string
  numero?: string
  serie: string
  ordemCompra: string
  fornecedor: string
  cnpjFornecedor?: string
  chaveAcesso?: string
  dataEntrada?: string
  naturezaOperacao?: string
  modalidadeFrete?: string
  transportadora?: string
  totais?: { produtos: string; frete: string; impostos: string; total: string }
  dataEmissao: string
  valor: string
  status: 'Não Lançada' | 'Lançada' | 'Registrada' | 'Conferida' | 'Aguardando Pagamento' | 'Paga' | 'Cancelada'
  itens?: Array<Record<string, unknown>>
}

function moedaBR(valor: number | string | null | undefined): string {
  const n = typeof valor === 'string' ? Number(valor) : Number(valor ?? 0)
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number.isNaN(n) ? 0 : n)
}

function numeroBR(valor: number | string | null | undefined, digitos = 6): string {
  const n = typeof valor === 'string' ? Number(valor) : Number(valor ?? 0)
  return String(Number.isNaN(n) ? 0 : n).padStart(digitos, '0')
}

const STATUS_SOL: Record<string, SolicitacaoView['status']> = {
  aberto: 'Aberto',
  autorizado: 'Autorizado',
  em_cotacao: 'Em Cotação',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

const STATUS_COT: Record<string, CotacaoView['status']> = {
  aberto: 'Aberta',
  fechado: 'Fechada',
  concluido: 'Concluída',
  cancelado: 'Cancelada',
}

const STATUS_OC: Record<string, OrdemCompraView['status']> = {
  aberto: 'Aberto',
  autorizado: 'Autorizado',
  enviado: 'Enviado',
  parcialmente_atendido: 'Parcialmente Atendido',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

const STATUS_NFE: Record<string, NotaEntradaView['status']> = {
  nao_lancada: 'Não Lançada',
  lancada: 'Lançada',
  cancelada: 'Cancelada',
}

export function mapSolicitacaoItemToView(i: Record<string, unknown>): SolicitacaoItemView {
  const codigo = i.produto_codigo ? `${i.produto_codigo} - ` : ''
  return {
    id: String(i.id ?? ''),
    produtoId: String(i.produto_id ?? ''),
    produtoNome: `${codigo}${i.produto_nome ?? ''}`,
    quantidade: String(Number(i.quantidade ?? 0)),
    observacao: String(i.observacao ?? ''),
    status: 'Aberto',
  }
}

export function mapSolicitacaoToView(s: SolicitacaoProduto): SolicitacaoView {
  return {
    id: String(s.id),
    codigo: s.codigo ? s.codigo.replace(/-/g, '') : codigoDocumento('SOL', s.numero, s.exercicio, s.criado_em),
    departamento: s.departamento_nome ?? '',
    departamentoId: String(s.departamento_solicitante_id ?? ''),
    solicitante: s.solicitante_nome ?? '',
    solicitanteId: String(s.usuario_solicitante_id ?? ''),
    justificativa: s.justificativa ?? '',
    data: dataBR(s.criado_em),
    status: STATUS_SOL[s.status] ?? 'Aberto',
    itens: s.itens?.map(mapSolicitacaoItemToView),
  }
}

const STATUS_SOL_API: Record<string, string> = {
  'Aberto': 'aberto',
  'Autorizado': 'autorizado',
  'Em Cotação': 'em_cotacao',
  'Concluído': 'concluido',
  'Cancelado': 'cancelado',
}

export function mapSolicitacaoFormToPayload(data: Record<string, unknown>): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  if (data.departamentoId) payload.departamento_solicitante_id = Number(data.departamentoId)
  if (data.solicitanteId) payload.usuario_solicitante_id = Number(data.solicitanteId)
  if (typeof data.justificativa === 'string') payload.justificativa = data.justificativa
  if (typeof data.status === 'string' && STATUS_SOL_API[data.status]) payload.status = STATUS_SOL_API[data.status]
  if (Array.isArray(data.itens)) {
    payload.itens = (data.itens as Array<Record<string, unknown>>)
      .filter((i) => i.produtoId)
      .map((i) => ({
        produto_id: Number(i.produtoId),
        quantidade: Number(String(i.quantidade).replace(',', '.')),
        observacao: i.observacao ? String(i.observacao) : null,
      }))
  }
  return payload
}

export function mapCotacaoToView(c: Cotacao): CotacaoView {
  const propostas = ((c as any).propostas ?? []) as Array<Record<string, any>>
  const fornecedores = ((c as any).fornecedores ?? []) as Array<Record<string, any>>

  let vencedorNome = (c as any).vencedor_nome || ''
  let vencedorId: number | null = (c as any).vencedor_id ? Number((c as any).vencedor_id) : null

  if (!vencedorNome && propostas.length > 0) {
    const propWin = propostas.find((p) => p.vencedora === 1 || p.vencedora === true)
    if (propWin) {
      vencedorId = Number(propWin.fornecedor_id)
      const forn = fornecedores.find((f) => String(f.fornecedor_id ?? f.id) === String(propWin.fornecedor_id))
      vencedorNome = forn ? String(forn.razao_social ?? forn.nome_fantasia ?? '') : ''
    }
  }

  return {
    id: String(c.id),
    codigo: c.codigo ? c.codigo.replace(/-/g, '') : codigoDocumento('COT', c.numero, c.exercicio, c.data_abertura, c.criado_em),
    comprador: c.comprador_nome,
    empresa: c.empresa?.nome_fantasia || c.empresa?.razao_social || c.empresa_nome,
    periodo: [c.data_abertura ? dataBR(c.data_abertura) : '', c.data_encerramento ? dataBR(c.data_encerramento) : '']
      .filter(Boolean)
      .join(' – '),
    convidados: String(c.total_convidados ?? 0),
    respostas: String(c.total_respostas ?? 0),
    vencedor: vencedorNome || '—',
    vencedorId,
    ordemCompraId: (c as any).ordem_compra_id ? Number((c as any).ordem_compra_id) : null,
    status: STATUS_COT[c.status] ?? 'Aberta',
    totalItens: Number((c as any).total_itens ?? (c.itens ?? []).length),
    itens: (c.itens ?? []).map((item) => ({
      ...item,
      codigo: item.produto_codigo ?? item.codigo,
      unidade: item.unidade_sigla ?? item.unidade,
      origem: item.origem ?? (item.solicitacao_numero ? codigoDocumento('SOL', item.solicitacao_numero, item.solicitacao_exercicio, c.criado_em) : undefined),
    })),
    fornecedores: (c.fornecedores ?? []).filter((fornecedor): fornecedor is Record<string, unknown> => typeof fornecedor === 'object' && fornecedor !== null),
    propostas,
    rawCotacao: c,
  }
}

export function mapOrdemCompraToView(o: OrdemCompra): OrdemCompraView {
  return {
    id: String(o.id),
    codigo: o.codigo ? o.codigo.replace(/-/g, '') : codigoDocumento('OC', o.numero, o.exercicio, o.data_emissao, o.criado_em),
    comprador: (o as { comprador_responsavel?: { nome?: string }; compradorResponsavel?: { nome?: string } }).comprador_responsavel?.nome
      ?? (o as { compradorResponsavel?: { nome?: string } }).compradorResponsavel?.nome,
    fornecedor: o.fornecedor?.razao_social ?? '',
    fornecedorCodigo: o.fornecedor
      ? formatSystemCode('fornecedores', o.fornecedor)
      : (o.fornecedor_id ? formatSystemCode('fornecedores', { id: o.fornecedor_id }) : '—'),
    data: dataBR(o.criado_em),
    valor: moedaBR(o.valor_total),
    status: STATUS_OC[o.status] ?? 'Aberto',
    observacao: o.observacao,
    rawOrdem: o,
    itens: o.itens,
  }
}

export function mapNotaToView(n: NotaFiscal): NotaEntradaView {
  const ocs = (n.ordens_compra || (n as any).ordensCompra || []) as any[]
  const rawItens = (n.itens ?? []) as any[]
  const formatarOc = (oc: any): string => {
    if (!oc) return '—'
    if (oc.codigo) return String(oc.codigo).replace(/-/g, '')
    if (oc.numero) return codigoDocumento('OC', oc.numero, oc.exercicio, oc.data_emissao, oc.criado_em)
    return `OC${oc.id}`
  }

  const mappedItens = rawItens.map((item, index) => {
    const q = parseFloat(String(item.quantidade ?? item.quantidadeXml ?? 0)) || 0
    const p = parseFloat(String(item.preco_unitario ?? item.precoUnitario ?? item.valorUnitarioXml ?? item.valor_unitario ?? 0)) || 0
    const sub = item.subtotal ? parseFloat(String(item.subtotal)) : (q * p)
    const imp = parseFloat(String(item.valor_impostos ?? item.valorImpostos ?? 0)) || 0
    const desc = item.descricao || item.produto?.nome || item.produto_nome || item.produtoXml || '—'
    const ocItem = item.ordem_compra_item || item.ordemCompraItem
    const ocItemNome = ocItem ? `Item ${ocItem.id}` : (item.ordem_compra_item_id ? `OC Item ${item.ordem_compra_item_id}` : (item.itemOcVinculado || '—'))
    const ocNome = ocs.length > 0 ? formatarOc(ocs[0]) : (item.ocVinculada || '—')
    const isLancado = Boolean(item.ordem_compra_item_id || item.itemOcVinculadoId || item.status === 'Lançado' || item.status === 'Conciliado')

    return {
      id: String(item.id ?? index),
      notaFiscalId: String(item.nota_fiscal_id ?? n.id),
      numeroItemXml: item.numero_item_xml ?? item.numeroItemXml ?? (index + 1),
      produtoId: item.produto_id ? String(item.produto_id) : (item.produtoId ? String(item.produtoId) : ''),
      produtoXml: desc,
      descricao: desc,
      quantidade: q,
      quantidadeXml: q,
      precoUnitario: p,
      valorUnitarioXml: p,
      subtotal: sub,
      valorImpostos: imp,
      aliquotaIcms: parseFloat(String(item.aliquota_icms ?? item.icms ?? 0)) || 0,
      aliquotaIpi: parseFloat(String(item.aliquota_ipi ?? item.ipi ?? 0)) || 0,
      cfop: item.cfop || '',
      ncm: item.ncm || '',
      cst: item.cst || '',
      ordemCompraItemId: item.ordem_compra_item_id ? String(item.ordem_compra_item_id) : '',
      itemOcVinculado: ocItemNome,
      itemOcVinculadoId: item.ordem_compra_item_id ? String(item.ordem_compra_item_id) : '',
      ocVinculada: ocNome,
      status: isLancado ? 'Lançado' : 'Não Lançado',
      ...item,
    }
  })

  const totalProdutos = n.valor_produtos != null
    ? Number(n.valor_produtos)
    : mappedItens.reduce((acc, i) => acc + (i.quantidade * i.precoUnitario), 0)
  const totalImpostos = n.valor_impostos != null
    ? Number(n.valor_impostos)
    : mappedItens.reduce((acc, i) => acc + i.valorImpostos, 0)
  const totalFrete = Number(n.valor_frete ?? 0)
  const totalGeral = n.valor_total != null ? Number(n.valor_total) : (totalProdutos + totalImpostos + totalFrete)

  return {
    id: String(n.id),
    nfe: numeroBR(n.numero),
    numero: numeroBR(n.numero),
    serie: n.serie,
    ordemCompra: (() => {
      if (ocs.length === 0) return '—'
      // Mesmo formato padronizado sem hífen da listagem de ordens (OC20260001).
      return ocs.map(formatarOc).join(', ')
    })(),
    fornecedor: n.fornecedor?.razao_social ?? '',
    cnpjFornecedor: n.fornecedor?.cnpj ?? undefined,
    chaveAcesso: n.chave_acesso,
    dataEmissao: dataBR(n.data_emissao),
    dataEntrada: dataBR(n.data_entrada ?? n.criado_em),
    naturezaOperacao: n.natureza_operacao || (n as any).naturezaOperacao || '—',
    modalidadeFrete: (n as any).modalidade_frete?.descricao || (n as any).modalidadeFrete || '—',
    transportadora: (n as any).transportadora?.razao_social || (n as any).transportadora || '—',
    totais: {
      produtos: totalProdutos.toFixed(2).replace('.', ','),
      frete: totalFrete.toFixed(2).replace('.', ','),
      impostos: totalImpostos.toFixed(2).replace('.', ','),
      total: totalGeral.toFixed(2).replace('.', ','),
    },
    valor: moedaBR(totalGeral),
    status: STATUS_NFE[n.status] ?? 'Não Lançada',
    itens: mappedItens,
  }
}

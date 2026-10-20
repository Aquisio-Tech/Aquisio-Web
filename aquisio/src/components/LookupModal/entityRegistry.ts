import { LookupEntityConfig, LookupRow } from './types'
import {
  CategoriasService,
  CondicoesPagamentoService,
  CotacoesService,
  DepartamentosService,
  FornecedoresService,
  OrdensCompraService,
  ProdutosService,
  SolicitacoesService,
  UnidadesMedidaService,
  UsuariosService,
} from '../../services/apiServices'

const statusOptions = [
  { value: '', label: 'Todos' },
  { value: 'ativo', label: 'Ativo' },
  { value: 'inativo', label: 'Inativo' },
]

const activeStatusOptions = [
  { value: '', label: 'Todos' },
  { value: 'aberto', label: 'Aberto' },
  { value: 'autorizado', label: 'Autorizado' },
  { value: 'aprovada', label: 'Aprovada' },
  { value: 'pendente', label: 'Pendente' },
  { value: 'concluida', label: 'Concluída' },
  { value: 'cancelada', label: 'Cancelada' },
]

const statusLabel = (status: boolean | string): string => typeof status === 'boolean' ? (status ? 'Ativo' : 'Inativo') : status

function lookupId(item: { id?: unknown; value?: unknown }): string {
  const id = item.id ?? item.value
  return id === undefined || id === null ? '' : String(id)
}

function configWithRows(base: Omit<LookupEntityConfig, 'rows'>, loadRows: () => Promise<LookupRow[]>): LookupEntityConfig {
  const config: LookupEntityConfig = { ...base, rows: [] }
  config.loadRows = async () => {
    const rows = await loadRows()
    config.rows = rows
    return rows
  }
  return config
}

export const ENTITY_REGISTRY: Record<string, LookupEntityConfig> = {
  unidadesMedida: configWithRows({
    entityKey: 'unidadesMedida', title: 'Buscar Unidade de Medida',
    headers: ['Sigla', 'Descrição', 'Tipo', 'Status'],
    searchPlaceholder: 'Buscar unidade por sigla, descrição ou tipo...',
    filters: [
      { key: 'sigla', label: 'Sigla', type: 'text', placeholder: 'Ex: UN' },
      { key: 'descricao', label: 'Descrição', type: 'text', placeholder: 'Descrição da unidade...' },
      { key: 'tipo', label: 'Tipo', type: 'text', placeholder: 'Ex: unidade' },
      { key: 'status', label: 'Status', type: 'select', options: statusOptions },
    ],
  }, async () => (await UnidadesMedidaService.list()).map((item): LookupRow => ({
    id: String(item.id), display: `${item.sigla} - ${item.descricao ?? ''}`,
    cells: [item.sigla, item.descricao ?? '', item.tipo ?? '', statusLabel(item.status)],
    data: { sigla: item.sigla, descricao: item.descricao ?? '', tipo: item.tipo ?? '', status: statusLabel(item.status) },
  }))),

  produtos: configWithRows({
    entityKey: 'produtos', title: 'Buscar Produto', headers: ['Código', 'Descrição', 'Unidade', 'Categoria', 'Status'],
    searchPlaceholder: 'Buscar produto por código, descrição ou categoria...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: P-001' },
      { key: 'descricao', label: 'Descrição', type: 'text', placeholder: 'Nome ou descrição...' },
      { key: 'categoria', label: 'Categoria', type: 'lookup', placeholder: 'Selecione a categoria...', nestedEntity: 'categorias', nestedTitle: 'Buscar Categoria' },
      { key: 'status', label: 'Status', type: 'select', options: statusOptions },
    ],
  }, async () => (await ProdutosService.list()).map((item): LookupRow => ({
    id: String(item.id), display: `${item.codigo} - ${item.nome}`,
    cells: [item.codigo, item.nome, '—', item.categoria?.nome ?? '—', statusLabel(item.status)],
    data: { codigo: item.codigo, descricao: item.nome, categoria: item.categoria?.nome ?? '', status: statusLabel(item.status) },
  }))),

  categorias: configWithRows({
    entityKey: 'categorias', title: 'Buscar Categoria', headers: ['Código', 'Descrição', 'Status'],
    searchPlaceholder: 'Buscar categoria por código ou nome...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: CAT-001' },
      { key: 'nome', label: 'Nome / Descrição', type: 'text', placeholder: 'Nome da categoria...' },
      { key: 'status', label: 'Status', type: 'select', options: statusOptions },
    ],
  }, async () => (await CategoriasService.list()).map((item): LookupRow => {
    const codigo = `CAT-${String(item.id).padStart(3, '0')}`
    return { id: String(item.id), display: `${codigo} - ${item.nome}`, cells: [codigo, item.nome, statusLabel(item.status)], data: { codigo, nome: item.nome, status: statusLabel(item.status) } }
  })),

  departamentos: configWithRows({
    entityKey: 'departamentos', title: 'Buscar Departamento', headers: ['Código', 'Nome', 'Status'],
    searchPlaceholder: 'Buscar departamento por código, nome ou gerente...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: DEP-01' },
      { key: 'nome', label: 'Nome do Departamento', type: 'text', placeholder: 'Nome...' },
      { key: 'gerente', label: 'Gerente Responsável', type: 'lookup', placeholder: 'Selecione o gerente...', nestedEntity: 'usuarios', nestedTitle: 'Buscar Gerente' },
      { key: 'status', label: 'Status', type: 'select', options: statusOptions },
    ],
  }, async () => (await DepartamentosService.list()).map((item): LookupRow => ({
    id: lookupId(item), display: `${item.codigo} - ${item.nome}`, cells: [item.codigo, item.nome, statusLabel(item.status)], data: { id: lookupId(item), codigo: item.codigo, nome: item.nome, status: statusLabel(item.status) },
  }))),

  usuarios: configWithRows({
    entityKey: 'usuarios', title: 'Buscar Usuário', headers: ['Matrícula', 'Nome', 'Departamento', 'Perfil', 'Status'],
    searchPlaceholder: 'Buscar usuário por matrícula, nome ou depto...',
    filters: [
      { key: 'matricula', label: 'Matrícula', type: 'text', placeholder: 'Ex: US-001' },
      { key: 'nome', label: 'Nome Completo', type: 'text', placeholder: 'Nome...' },
      { key: 'departamento', label: 'Departamento', type: 'lookup', placeholder: 'Selecione o depto...', nestedEntity: 'departamentos', nestedTitle: 'Buscar Departamento' },
      { key: 'perfil', label: 'Perfil', type: 'select', options: [{ value: '', label: 'Todos os Perfis' }, { value: 'administrador', label: 'Administrador' }, { value: 'comprador', label: 'Comprador' }, { value: 'gerente', label: 'Gerente' }, { value: 'contabilidade', label: 'Contabilidade' }, { value: 'usuario', label: 'Usuário' }] },
    ],
  }, async () => (await UsuariosService.list()).map((item): LookupRow => {
    const matricula = item.matricula || `100${String(item.id).padStart(2, '0')}`
    return { id: String(item.id), display: `${matricula} - ${item.nome}`, cells: [matricula, item.nome, item.departamento?.nome ?? '—', item.perfil ?? 'usuario', statusLabel(item.status)], data: { matricula, nome: item.nome, departamento: item.departamento?.nome ?? '', perfil: item.perfil ?? 'usuario', status: statusLabel(item.status) } }
  })),

  compradores: configWithRows({
    entityKey: 'compradores', title: 'Buscar Comprador', headers: ['Matrícula', 'Nome', 'Departamento', 'Status'],
    searchPlaceholder: 'Buscar comprador por matrícula ou nome...',
    filters: [
      { key: 'matricula', label: 'Matrícula', type: 'text', placeholder: 'Ex: US-001' },
      { key: 'nome', label: 'Nome Completo', type: 'text', placeholder: 'Nome...' },
      { key: 'departamento', label: 'Departamento', type: 'lookup', placeholder: 'Selecione o depto...', nestedEntity: 'departamentos', nestedTitle: 'Buscar Departamento' },
    ],
  }, async () => {
    const list = await UsuariosService.list()
    return list
      .filter((u) => u.status && (u.perfil === 'comprador' || u.perfil === 'administrador'))
      .map((item): LookupRow => {
        const matricula = item.matricula || `100${String(item.id).padStart(2, '0')}`
        return {
          id: String(item.id),
          display: `${matricula} - ${item.nome}`,
          cells: [matricula, item.nome, item.departamento?.nome ?? '—', statusLabel(item.status)],
          data: { matricula, nome: item.nome, departamento: item.departamento?.nome ?? '', status: statusLabel(item.status) },
        }
      })
  }),

  fornecedores: supplierConfig('fornecedores'),
  fornecedores_convite: supplierConfig('fornecedores_convite'),

  condicoes: paymentConfig('condicoes'),
  condicoes_pagamento: paymentConfig('condicoes_pagamento'),
  condicoesPagamento: paymentConfig('condicoesPagamento'),

  ordens: configWithRows({
    entityKey: 'ordens', title: 'Buscar Ordem de Compra', headers: ['Número OC', 'Fornecedor', 'Data Emissão', 'Valor Total', 'Status'],
    searchPlaceholder: 'Buscar ordem por número ou fornecedor...',
    filters: [{ key: 'numero', label: 'Número da OC', type: 'text', placeholder: 'Ex: OC-2024-001' }, { key: 'fornecedor', label: 'Fornecedor', type: 'lookup', placeholder: 'Selecione o fornecedor...', nestedEntity: 'fornecedores', nestedTitle: 'Buscar Fornecedor' }, { key: 'status', label: 'Status', type: 'select', options: activeStatusOptions }],
  }, async () => (await OrdensCompraService.list()).map((item): LookupRow => ({
    id: String(item.id), display: `OC-${item.numero} - ${item.fornecedor?.razao_social ?? '—'}`,
    cells: [`OC-${item.numero}`, item.fornecedor?.razao_social ?? '—', item.criado_em ?? '—', item.valor_total == null ? '—' : `R$ ${item.valor_total}`, item.status],
    data: { numero: `OC-${item.numero}`, fornecedor: item.fornecedor?.razao_social ?? '', status: item.status },
  }))),

  cotacoes: configWithRows({
    entityKey: 'cotacoes', title: 'Buscar Cotação', headers: ['Número Cotação', 'Solicitante', 'Data Abertura', 'Status'], searchPlaceholder: 'Buscar cotação por número ou solicitante...',
    filters: [{ key: 'numero', label: 'Número Cotação', type: 'text', placeholder: 'Ex: COT-2024-089' }, { key: 'usuario', label: 'Usuário Solicitante', type: 'lookup', placeholder: 'Selecione o solicitante...', nestedEntity: 'usuarios', nestedTitle: 'Buscar Usuário' }, { key: 'status', label: 'Status', type: 'select', options: activeStatusOptions }],
  }, async () => (await CotacoesService.list()).map((item): LookupRow => ({ id: String(item.id), display: `COT-${item.numero} - ${item.comprador_nome ?? '—'}`, cells: [`COT-${item.numero}`, item.comprador_nome ?? '—', item.data_abertura ?? '—', item.status], data: { numero: `COT-${item.numero}`, usuario: item.comprador_nome ?? '', status: item.status } }))),

  solicitacoes: configWithRows({
    entityKey: 'solicitacoes', title: 'Buscar Solicitação', headers: ['Número', 'Departamento', 'Solicitante', 'Data', 'Status'], searchPlaceholder: 'Buscar solicitação por número, departamento...',
    filters: [{ key: 'numero', label: 'Número da Solicitação', type: 'text', placeholder: 'Ex: SOL-2024-0101' }, { key: 'departamento', label: 'Departamento', type: 'lookup', placeholder: 'Selecione o depto...', nestedEntity: 'departamentos', nestedTitle: 'Buscar Departamento' }, { key: 'solicitante', label: 'Solicitante', type: 'lookup', placeholder: 'Selecione o solicitante...', nestedEntity: 'usuarios', nestedTitle: 'Buscar Solicitante' }, { key: 'status', label: 'Status', type: 'select', options: activeStatusOptions }],
  }, async () => (await SolicitacoesService.list()).map((item): LookupRow => ({ id: String(item.id), display: `SOL-${item.numero} - ${item.departamento_nome ?? '—'}`, cells: [`SOL-${item.numero}`, item.departamento_nome ?? '—', item.solicitante_nome ?? '—', item.criado_em ?? '—', item.status], data: { numero: `SOL-${item.numero}`, departamento: item.departamento_nome ?? '', solicitante: item.solicitante_nome ?? '', status: item.status } }))),

  solicitacoes_aprovadas: configWithRows({
    entityKey: 'solicitacoes_aprovadas', title: 'Buscar Solicitações Aprovadas', headers: ['Número', 'Departamento', 'Solicitante', 'Data', 'Status'], searchPlaceholder: 'Buscar solicitação aprovada...',
    filters: [{ key: 'numero', label: 'Número da Solicitação', type: 'text', placeholder: 'Ex: SOL-2026-0101' }, { key: 'departamento', label: 'Departamento', type: 'lookup', placeholder: 'Selecione o depto...', nestedEntity: 'departamentos', nestedTitle: 'Buscar Departamento' }],
  }, async () => (await SolicitacoesService.list()).filter((item) => ['autorizado', 'aprovada'].includes(item.status.toLowerCase())).map((item): LookupRow => ({ id: String(item.id), display: `SOL-${item.numero} - ${item.departamento_nome ?? '—'}`, cells: [`SOL-${item.numero}`, item.departamento_nome ?? '—', item.solicitante_nome ?? '—', item.criado_em ?? '—', item.status], data: { numero: `SOL-${item.numero}`, departamento: item.departamento_nome ?? '', solicitante: item.solicitante_nome ?? '', status: item.status } }))),

  // Não há endpoint de transportadoras nem de itens de OC separado na API atual.
  transportadoras: emptyConfig('transportadoras', 'Buscar Transportadora'),
  ordensItens: emptyConfig('ordensItens', 'Buscar Item na OC'),
}

function supplierConfig(entityKey: string): LookupEntityConfig {
  return configWithRows({ entityKey, title: 'Buscar Fornecedor', headers: ['Código', 'Razão Social', 'CNPJ', 'Status'], searchPlaceholder: 'Buscar fornecedor por razão social ou CNPJ...', filters: [{ key: 'razao_social', label: 'Razão Social / Nome', type: 'text', placeholder: 'Nome ou razão...' }, { key: 'cnpj', label: 'CNPJ', type: 'text', placeholder: '00.000.000/0000-00' }, { key: 'status', label: 'Status', type: 'select', options: statusOptions }] }, async () => (await FornecedoresService.list()).map((item): LookupRow => { const codigo = `F-${String(item.id).padStart(3, '0')}`; return { id: String(item.id), display: `${codigo} - ${item.razao_social}`, cells: [codigo, item.razao_social, item.cnpj, statusLabel(item.status)], data: { codigo, razao_social: item.razao_social, cnpj: item.cnpj, status: statusLabel(item.status) } } }))
}

function paymentConfig(entityKey: string): LookupEntityConfig {
  return configWithRows({ entityKey, title: 'Buscar Condição de Pagamento', headers: ['Código', 'Descrição', 'Dias', 'Status'], searchPlaceholder: 'Buscar condição por código ou descrição...', filters: [{ key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: CP-01' }, { key: 'descricao', label: 'Descrição', type: 'text', placeholder: 'Descrição...' }, { key: 'status', label: 'Status', type: 'select', options: statusOptions }] }, async () => (await CondicoesPagamentoService.list()).map((item): LookupRow => ({ id: String(item.id), display: `${item.codigo} - ${item.descricao}`, cells: [item.codigo, item.descricao, String(item.dias_medio ?? 0), statusLabel(item.status)], data: { codigo: item.codigo, descricao: item.descricao, status: statusLabel(item.status) } })))
}

function emptyConfig(entityKey: string, title: string): LookupEntityConfig {
  return { entityKey, title, headers: ['Código', 'Descrição'], searchPlaceholder: 'Pesquisar...', filters: [], rows: [] }
}

export function inferEntityKey(title?: string): string | undefined {
  if (!title) return undefined
  const text = title.toLowerCase()
  if (text.includes('categoria')) return 'categorias'
  if (text.includes('departamento')) return 'departamentos'
  if (text.includes('produto')) return 'produtos'
  if (text.includes('fornecedor')) return 'fornecedores'
  if (text.includes('transportadora')) return 'transportadoras'
  if (text.includes('usuário') || text.includes('usuario') || text.includes('gerente') || text.includes('solicitante')) return 'usuarios'
  if (text.includes('comprador')) return 'usuarios'
  if (text.includes('ordem') || text.includes('oc')) return 'ordens'
  if (text.includes('cotação') || text.includes('cotacao')) return 'cotacoes'
  if (text.includes('solicitação') || text.includes('solicitacao')) return 'solicitacoes'
  if (text.includes('condição') || text.includes('condicao')) return 'condicoes_pagamento'
  return undefined
}

export function resolveLookupDisplays(entity: string, value: string): string[] {
  if (!value) return []
  const config = ENTITY_REGISTRY[entity]
  if (!config) return [value.toLowerCase()]
  if (config.rows.length === 0 && config.loadRows) {
    config.loadRows().catch(() => {})
  }
  const normalized = value.toLowerCase()
  const matches = config.rows.filter((row) => 
    row.id.toLowerCase().includes(normalized) || 
    row.display.toLowerCase().includes(normalized) || 
    String(row.data?.codigo ?? '').toLowerCase().includes(normalized) ||
    String(row.data?.nome ?? '').toLowerCase().includes(normalized) ||
    String(row.data?.descricao ?? '').toLowerCase().includes(normalized) ||
    String(row.data?.razao_social ?? '').toLowerCase().includes(normalized) ||
    String(row.data?.sigla ?? '').toLowerCase().includes(normalized)
  )
  if (matches.length > 0) {
    const results = new Set<string>()
    results.add(normalized)
    matches.forEach((row) => {
      results.add(row.id.toLowerCase())
      if (row.display.includes(' - ')) {
        const parts = row.display.split(' - ')
        results.add(parts[0].trim().toLowerCase())
        results.add(parts.slice(1).join(' - ').trim().toLowerCase())
      } else {
        results.add(row.display.toLowerCase())
      }
      if (row.data?.nome) results.add(String(row.data.nome).toLowerCase())
      if (row.data?.descricao) results.add(String(row.data.descricao).toLowerCase())
      if (row.data?.razao_social) results.add(String(row.data.razao_social).toLowerCase())
      if (row.data?.sigla) results.add(String(row.data.sigla).toLowerCase())
      if (row.data?.codigo) results.add(String(row.data.codigo).toLowerCase())
    })
    return Array.from(results)
  }
  return [normalized]
}

import { LookupEntityConfig, LookupRow } from './types'
import { codigoDocumento } from '../DocumentoModal/formatos'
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
import { authService } from '../../services/authService'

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

const statusLabel = (status: boolean | string): string =>
  typeof status === 'boolean' ? (status ? 'Ativo' : 'Inativo') : status

async function fetchUsuariosSafe(): Promise<Awaited<ReturnType<typeof UsuariosService.list>>> {
  const atual = authService.getUsuario()
  const perms = atual?.permissions ?? []
  const canView = perms.includes('*') || perms.includes('usuarios.view') || perms.includes('usuarios.manage')
  if (!canView) {
    return atual ? [atual as any] : []
  }
  try {
    return await UsuariosService.list()
  } catch {
    return atual ? [atual as any] : []
  }
}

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

/**
 * Padroniza o código de negócio de qualquer entidade do sistema (sem hífen).
 * Ex: Usuários -> US001, Fornecedores/Transportadoras -> FOR001, Categorias -> CAT001,
 *     Produtos -> PRD001, Unidades -> UM001, Departamentos -> TI ou DEP001, Condições -> CP001.
 */
export function formatSystemCode(
  entityKey: string,
  item: { id?: unknown; codigo?: unknown; matricula?: unknown; numero?: unknown; exercicio?: unknown; sigla?: unknown; [key: string]: unknown }
): string {
  const rawId = item.id !== undefined && item.id !== null ? String(item.id).replace(/\D/g, '') : ''
  const numId = rawId ? parseInt(rawId, 10) : 1
  const padded3 = String(numId).padStart(3, '0')

  switch (entityKey) {
    case 'usuarios':
    case 'compradores': {
      const mat = String(item.matricula || item.codigo || '').trim()
      if (/^(?:us|usr)-?(\d+)$/i.test(mat)) {
        return `US${mat.replace(/\D/g, '').padStart(3, '0')}`
      }
      if (/^root-?(\d+)$/i.test(mat)) {
        return `ROOT${mat.replace(/\D/g, '').padStart(3, '0')}`
      }
      if (mat) {
        return mat.replace(/-/g, '').toUpperCase()
      }
      return `US${padded3}`
    }

    case 'fornecedores':
    case 'fornecedores_convite':
    case 'transportadoras': {
      const cod = String(item.codigo || '').trim()
      if (/^(?:for|f|trp|transp)-?(\d+)$/i.test(cod)) {
        const digits = cod.replace(/\D/g, '')
        return `FOR${digits.padStart(3, '0')}`
      }
      if (!cod || /^\d+$/.test(cod)) {
        return `FOR${padded3}`
      }
      return cod.replace(/-/g, '').toUpperCase()
    }

    case 'categorias': {
      const cod = String(item.codigo || '').trim()
      if (/^cat-?(\d+)$/i.test(cod)) {
        const digits = cod.replace(/\D/g, '')
        return `CAT${digits.padStart(3, '0')}`
      }
      if (!cod || /^\d+$/.test(cod)) {
        return `CAT${padded3}`
      }
      return cod.replace(/-/g, '').toUpperCase()
    }

    case 'produtos': {
      const cod = String(item.codigo || '').trim()
      if (/^(?:prd|prod|p)-?(\d+)$/i.test(cod)) {
        const digits = cod.replace(/\D/g, '')
        return `PRD${digits.padStart(3, '0')}`
      }
      if (!cod || /^\d+$/.test(cod)) {
        return `PRD${padded3}`
      }
      return cod.replace(/-/g, '').toUpperCase()
    }

    case 'departamentos': {
      const cod = String(item.codigo || '').trim()
      if (/^dep-?(\d+)$/i.test(cod)) {
        return `DEP${cod.replace(/\D/g, '').padStart(3, '0')}`
      }
      if (cod && !/^\d+$/.test(cod)) {
        return cod.replace(/-/g, '').toUpperCase()
      }
      return `DEP${padded3}`
    }

    case 'unidadesMedida': {
      const cod = String(item.codigo || '').trim()
      if (/^um-?(\d+)$/i.test(cod)) {
        return `UM${cod.replace(/\D/g, '').padStart(3, '0')}`
      }
      if (cod && !/^\d+$/.test(cod)) {
        return cod.replace(/-/g, '').toUpperCase()
      }
      return `UM${padded3}`
    }

    case 'condicoes':
    case 'condicoes_pagamento':
    case 'condicoesPagamento': {
      const cod = String(item.codigo || '').trim()
      if (/^cp-?(\d+)$/i.test(cod)) {
        const digits = cod.replace(/\D/g, '')
        return `CP${digits.padStart(3, '0')}`
      }
      if (!cod || /^\d+$/.test(cod)) {
        return `CP${padded3}`
      }
      return cod.replace(/-/g, '').toUpperCase()
    }

    case 'ordens': {
      const cod = String(item.codigo || '').trim()
      if (cod && !/^\d+$/.test(cod)) return cod.replace(/-/g, '').toUpperCase()
      return codigoDocumento('OC', item.numero ?? cod ?? numId, item.exercicio, item.data_emissao, item.criado_em)
    }

    case 'cotacoes': {
      const cod = String(item.codigo || '').trim()
      if (cod && !/^\d+$/.test(cod)) return cod.replace(/-/g, '').toUpperCase()
      return codigoDocumento('COT', item.numero ?? cod ?? numId, item.exercicio, item.data_abertura, item.criado_em)
    }

    case 'solicitacoes':
    case 'solicitacoes_aprovadas': {
      const cod = String(item.codigo || '').trim()
      if (cod && !/^\d+$/.test(cod)) return cod.replace(/-/g, '').toUpperCase()
      return codigoDocumento('SOL', item.numero ?? cod ?? numId, item.exercicio, item.criado_em)
    }

    default:
      return String(item.codigo || (rawId ? `REG${padded3}` : '')).replace(/-/g, '')
  }
}

function normalizarCodigoDigitado(inputLower: string, inputDigits: string): string | null {
  if (/^(?:us|usr)-?\d+$/i.test(inputLower)) return `us${inputDigits.padStart(3, '0')}`
  if (/^f(?:or)?-?\d+$/i.test(inputLower)) return `for${inputDigits.padStart(3, '0')}`
  if (/^cat-?\d+$/i.test(inputLower)) return `cat${inputDigits.padStart(3, '0')}`
  if (/^(?:prd|prod|p)-?\d+$/i.test(inputLower)) return `prd${inputDigits.padStart(3, '0')}`
  if (/^um-?\d+$/i.test(inputLower)) return `um${inputDigits.padStart(3, '0')}`
  if (/^dep-?\d+$/i.test(inputLower)) return `dep${inputDigits.padStart(3, '0')}`
  if (/^cp-?\d+$/i.test(inputLower)) return `cp${inputDigits.padStart(3, '0')}`
  return null
}

/**
 * Normaliza e verifica se uma linha do registro corresponde ao texto digitado ou selecionado.
 * Suporta busca por código padronizado sem hífen (US001, PRD001, FOR001, SOL20260001),
 * código abreviado ou legado com hífen (us1, us-1, p-1), sigla (UN) ou partes do nome.
 */
export function isLookupMatch(row: LookupRow, input: string): boolean {
  if (!input || !input.trim()) return false
  const inputTrim = input.trim()
  const inputLower = inputTrim.toLowerCase()
  const inputClean = inputLower.replace(/-/g, '')
  const inputDigits = inputTrim.replace(/\D/g, '')

  const codLower = String(row.data?.codigo ?? '').toLowerCase()
  const codClean = codLower.replace(/-/g, '')
  const siglaLower = String(row.data?.sigla ?? '').toLowerCase()
  const displayLower = String(row.display ?? '').toLowerCase()
  const nomeLower = String(row.data?.nome ?? row.data?.descricao ?? row.data?.razao_social ?? '').toLowerCase()

  // 1. Match direto exato (por código, sigla, display ou nome)
  if (
    (codLower && (codLower === inputLower || codClean === inputClean)) ||
    (siglaLower && siglaLower === inputLower) ||
    displayLower === inputLower ||
    nomeLower === inputLower
  ) {
    return true
  }

  // 2. Prefixo de código ou sigla (ex: "US001 - Carlos", "TI - Tecnologia", "UN - Unidade")
  if (
    (codLower && (inputLower.startsWith(codLower + ' - ') || codLower.startsWith(inputLower + ' - '))) ||
    (siglaLower && inputLower.startsWith(siglaLower + ' - '))
  ) {
    return true
  }

  // 3. Normalização de variações abreviadas (us1, f1, cat1, p1, prd1, um1, dep1, cp1)
  const padded = normalizarCodigoDigitado(inputLower, inputDigits)
  if (padded && codClean === padded) {
    return true
  }

  // 4. Contém no display ou no nome (mínimo de 3 caracteres para evitar falsos positivos)
  if (inputTrim.length >= 3) {
    if (
      displayLower.includes(inputLower) ||
      displayLower.replace(/-/g, '').includes(inputClean) ||
      (nomeLower && nomeLower.includes(inputLower))
    ) {
      return true
    }
  }

  return false
}

/**
 * Busca uma linha correspondente no array de linhas usando matching inteligente.
 */
export function findLookupMatch(rows: LookupRow[], inputValue: string): LookupRow | undefined {
  if (!inputValue || !inputValue.trim()) return undefined
  const inputTrim = inputValue.trim()
  const inputLower = inputTrim.toLowerCase()
  const inputClean = inputLower.replace(/-/g, '')
  const inputDigits = inputTrim.replace(/\D/g, '')

  // 1. Direct exact matches por código, sigla, display ou nome
  let match = rows.find((r) => {
    const codLower = String(r.data?.codigo ?? '').toLowerCase()
    const siglaLower = String(r.data?.sigla ?? '').toLowerCase()
    const displayLower = String(r.display ?? '').toLowerCase()
    const nomeLower = String(r.data?.nome ?? r.data?.descricao ?? r.data?.razao_social ?? '').toLowerCase()

    return (
      (codLower && (codLower === inputLower || codLower.replace(/-/g, '') === inputClean)) ||
      (siglaLower && siglaLower === inputLower) ||
      (displayLower && displayLower === inputLower) ||
      (nomeLower && nomeLower === inputLower)
    )
  })
  if (match) return match

  // 2. Starts with code or sigla prefix (ex: "US001 - Carlos", "TI - Tecnologia", "UN - Unidade")
  match = rows.find((r) => {
    const codLower = String(r.data?.codigo ?? '').toLowerCase()
    const siglaLower = String(r.data?.sigla ?? '').toLowerCase()
    return (
      (codLower && (inputLower.startsWith(codLower + ' - ') || inputLower === codLower)) ||
      (siglaLower && inputLower.startsWith(siglaLower + ' - '))
    )
  })
  if (match) return match

  // 3. Normalização de códigos curtos (us1, f1, cat1, p1, prd1, um1, dep1, cp1)
  const padded = normalizarCodigoDigitado(inputLower, inputDigits)
  if (padded) {
    match = rows.find((r) => String(r.data?.codigo ?? '').toLowerCase().replace(/-/g, '') === padded)
    if (match) return match
  }

  return undefined
}

export const ENTITY_REGISTRY: Record<string, LookupEntityConfig> = {
  unidadesMedida: configWithRows({
    entityKey: 'unidadesMedida',
    title: 'Buscar Unidade de Medida',
    headers: ['Código', 'Sigla', 'Descrição', 'Tipo', 'Status'],
    searchPlaceholder: 'Buscar unidade por código, sigla, descrição ou tipo...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: UM001' },
      { key: 'sigla', label: 'Sigla', type: 'text', placeholder: 'Ex: UN' },
      { key: 'descricao', label: 'Descrição', type: 'text', placeholder: 'Descrição da unidade...' },
      { key: 'tipo', label: 'Tipo', type: 'text', placeholder: 'Ex: unidade' },
      { key: 'status', label: 'Status', type: 'select', options: statusOptions },
    ],
  }, async () => (await UnidadesMedidaService.list()).map((item): LookupRow => {
    const codigo = formatSystemCode('unidadesMedida', item)
    const sigla = (item.sigla || 'UN').toUpperCase()
    return {
      id: String(item.id),
      display: `${sigla} - ${item.descricao ?? ''}`,
      cells: [codigo, sigla, item.descricao ?? '', item.tipo ?? '', statusLabel(item.status)],
      data: { id: String(item.id), codigo, sigla, descricao: item.descricao ?? '', tipo: item.tipo ?? '', status: statusLabel(item.status) },
    }
  })),

  produtos: configWithRows({
    entityKey: 'produtos',
    title: 'Buscar Produto',
    headers: ['Código', 'Descrição', 'Unidade', 'Categoria', 'Status'],
    searchPlaceholder: 'Buscar produto por código, descrição ou categoria...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: PRD001' },
      { key: 'descricao', label: 'Descrição', type: 'text', placeholder: 'Nome ou descrição...' },
      { key: 'categoria', label: 'Categoria', type: 'lookup', placeholder: 'Selecione a categoria...', nestedEntity: 'categorias', nestedTitle: 'Buscar Categoria' },
      { key: 'status', label: 'Status', type: 'select', options: statusOptions },
    ],
  }, async () => (await ProdutosService.list()).map((item): LookupRow => {
    const codigo = formatSystemCode('produtos', item)
    return {
      id: String(item.id),
      display: `${codigo} - ${item.nome}`,
      cells: [codigo, item.nome, '—', item.categoria?.nome ?? '—', statusLabel(item.status)],
      data: { id: String(item.id), codigo, descricao: item.nome, categoria: item.categoria?.nome ?? '', status: statusLabel(item.status) },
    }
  })),

  categorias: configWithRows({
    entityKey: 'categorias',
    title: 'Buscar Categoria',
    headers: ['Código', 'Descrição', 'Status'],
    searchPlaceholder: 'Buscar categoria por código ou nome...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: CAT001' },
      { key: 'nome', label: 'Nome / Descrição', type: 'text', placeholder: 'Nome da categoria...' },
      { key: 'status', label: 'Status', type: 'select', options: statusOptions },
    ],
  }, async () => (await CategoriasService.list()).map((item): LookupRow => {
    const codigo = formatSystemCode('categorias', item)
    return {
      id: String(item.id),
      display: `${codigo} - ${item.nome}`,
      cells: [codigo, item.nome, statusLabel(item.status)],
      data: { id: String(item.id), codigo, nome: item.nome, status: statusLabel(item.status) },
    }
  })),

  departamentos: configWithRows({
    entityKey: 'departamentos',
    title: 'Buscar Departamento',
    headers: ['Código', 'Nome', 'Status'],
    searchPlaceholder: 'Buscar departamento por código, nome ou gerente...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: TI ou DEP001' },
      { key: 'nome', label: 'Nome do Departamento', type: 'text', placeholder: 'Nome...' },
      { key: 'gerente', label: 'Gerente Responsável', type: 'lookup', placeholder: 'Selecione o gerente...', nestedEntity: 'usuarios', nestedTitle: 'Buscar Gerente' },
      { key: 'status', label: 'Status', type: 'select', options: statusOptions },
    ],
  }, async () => (await DepartamentosService.list()).map((item): LookupRow => {
    const codigo = formatSystemCode('departamentos', item)
    return {
      id: lookupId(item),
      display: `${codigo} - ${item.nome}`,
      cells: [codigo, item.nome, statusLabel(item.status)],
      data: { id: lookupId(item), codigo, nome: item.nome, status: statusLabel(item.status) },
    }
  })),

  usuarios: configWithRows({
    entityKey: 'usuarios',
    title: 'Buscar Usuário',
    headers: ['Código', 'Nome', 'Departamento', 'Perfil', 'Status'],
    searchPlaceholder: 'Buscar usuário por código, nome ou departamento...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: US001' },
      { key: 'nome', label: 'Nome Completo', type: 'text', placeholder: 'Nome...' },
      { key: 'departamento', label: 'Departamento', type: 'lookup', placeholder: 'Selecione o depto...', nestedEntity: 'departamentos', nestedTitle: 'Buscar Departamento' },
      { key: 'perfil', label: 'Perfil', type: 'select', options: [{ value: '', label: 'Todos os Perfis' }, { value: 'administrador', label: 'Administrador' }, { value: 'comprador', label: 'Comprador' }, { value: 'gerente', label: 'Gerente' }, { value: 'contabilidade', label: 'Contabilidade' }, { value: 'usuario', label: 'Usuário' }] },
    ],
  }, async () => (await fetchUsuariosSafe()).map((item): LookupRow => {
    const codigo = formatSystemCode('usuarios', item)
    return {
      id: String(item.id),
      display: `${codigo} - ${item.nome}`,
      cells: [codigo, item.nome, item.departamento?.nome ?? '—', item.perfil ?? 'usuario', statusLabel(item.status)],
      data: {
        id: String(item.id),
        codigo,
        matricula: codigo,
        nome: item.nome,
        departamento: item.departamento?.nome ?? '',
        departamento_id: item.departamento_id ? String(item.departamento_id) : '',
        departamento_display: item.departamento ? `${formatSystemCode('departamentos', item.departamento)} - ${item.departamento.nome}` : '',
        perfil: item.perfil ?? 'usuario',
        status: statusLabel(item.status),
      },
    }
  })),

  compradores: configWithRows({
    entityKey: 'compradores',
    title: 'Buscar Comprador',
    headers: ['Código', 'Nome', 'Departamento', 'Status'],
    searchPlaceholder: 'Buscar comprador por código ou nome...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: US001' },
      { key: 'nome', label: 'Nome Completo', type: 'text', placeholder: 'Nome...' },
      { key: 'departamento', label: 'Departamento', type: 'lookup', placeholder: 'Selecione o depto...', nestedEntity: 'departamentos', nestedTitle: 'Buscar Departamento' },
    ],
  }, async () => {
    const list = await fetchUsuariosSafe()
    return list
      .filter((u) => u.status && (u.perfil === 'comprador' || u.perfil === 'administrador'))
      .map((item): LookupRow => {
        const codigo = formatSystemCode('compradores', item)
        return {
          id: String(item.id),
          display: `${codigo} - ${item.nome}`,
          cells: [codigo, item.nome, item.departamento?.nome ?? '—', statusLabel(item.status)],
          data: {
            id: String(item.id),
            codigo,
            matricula: codigo,
            nome: item.nome,
            departamento: item.departamento?.nome ?? '',
            status: statusLabel(item.status),
          },
        }
      })
  }),

  fornecedores: supplierConfig('fornecedores'),
  fornecedores_convite: supplierConfig('fornecedores_convite'),

  condicoes: paymentConfig('condicoes'),
  condicoes_pagamento: paymentConfig('condicoes_pagamento'),
  condicoesPagamento: paymentConfig('condicoesPagamento'),

  ordens: configWithRows({
    entityKey: 'ordens',
    title: 'Buscar Ordem de Compra',
    headers: ['Número OC', 'Fornecedor', 'Data Emissão', 'Valor Total', 'Status'],
    searchPlaceholder: 'Buscar ordem por número ou fornecedor...',
    filters: [
      { key: 'numero', label: 'Número da OC', type: 'text', placeholder: 'Ex: OC20260001' },
      { key: 'fornecedor', label: 'Fornecedor', type: 'lookup', placeholder: 'Selecione o fornecedor...', nestedEntity: 'fornecedores', nestedTitle: 'Buscar Fornecedor' },
      { key: 'status', label: 'Status', type: 'select', options: activeStatusOptions },
    ],
  }, async () => (await OrdensCompraService.list()).map((item): LookupRow => {
    const codigo = formatSystemCode('ordens', item)
    return {
      id: String(item.id),
      display: `${codigo} - ${item.fornecedor?.razao_social ?? '—'}`,
      cells: [codigo, item.fornecedor?.razao_social ?? '—', item.criado_em ?? '—', item.valor_total == null ? '—' : `R$ ${item.valor_total}`, item.status],
      data: { id: String(item.id), codigo, numero: codigo, fornecedor: item.fornecedor?.razao_social ?? '', status: item.status },
    }
  })),

  cotacoes: configWithRows({
    entityKey: 'cotacoes',
    title: 'Buscar Cotação',
    headers: ['Número Cotação', 'Solicitante', 'Data Abertura', 'Status'],
    searchPlaceholder: 'Buscar cotação por número ou solicitante...',
    filters: [
      { key: 'numero', label: 'Número Cotação', type: 'text', placeholder: 'Ex: COT20260001' },
      { key: 'usuario', label: 'Usuário Solicitante', type: 'lookup', placeholder: 'Selecione o solicitante...', nestedEntity: 'usuarios', nestedTitle: 'Buscar Usuário' },
      { key: 'status', label: 'Status', type: 'select', options: activeStatusOptions },
    ],
  }, async () => (await CotacoesService.list()).map((item): LookupRow => {
    const codigo = formatSystemCode('cotacoes', item)
    return {
      id: String(item.id),
      display: `${codigo} - ${item.comprador_nome ?? '—'}`,
      cells: [codigo, item.comprador_nome ?? '—', item.data_abertura ?? '—', item.status],
      data: { id: String(item.id), codigo, numero: codigo, usuario: item.comprador_nome ?? '', status: item.status },
    }
  })),

  solicitacoes: configWithRows({
    entityKey: 'solicitacoes',
    title: 'Buscar Solicitação',
    headers: ['Número', 'Departamento', 'Solicitante', 'Data', 'Status'],
    searchPlaceholder: 'Buscar solicitação por número ou departamento...',
    filters: [
      { key: 'numero', label: 'Número da Solicitação', type: 'text', placeholder: 'Ex: SOL20260001' },
      { key: 'departamento', label: 'Departamento', type: 'lookup', placeholder: 'Selecione o depto...', nestedEntity: 'departamentos', nestedTitle: 'Buscar Departamento' },
      { key: 'solicitante', label: 'Solicitante', type: 'lookup', placeholder: 'Selecione o solicitante...', nestedEntity: 'usuarios', nestedTitle: 'Buscar Solicitante' },
      { key: 'status', label: 'Status', type: 'select', options: activeStatusOptions },
    ],
  }, async () => (await SolicitacoesService.list()).map((item): LookupRow => {
    const codigo = formatSystemCode('solicitacoes', item)
    return {
      id: String(item.id),
      display: `${codigo} - ${item.departamento_nome ?? '—'}`,
      cells: [codigo, item.departamento_nome ?? '—', item.solicitante_nome ?? '—', item.criado_em ?? '—', item.status],
      data: { id: String(item.id), codigo, numero: codigo, departamento: item.departamento_nome ?? '', solicitante: item.solicitante_nome ?? '', status: item.status },
    }
  })),

  solicitacoes_aprovadas: configWithRows({
    entityKey: 'solicitacoes_aprovadas',
    title: 'Buscar Solicitações Aprovadas',
    headers: ['Número', 'Departamento', 'Solicitante', 'Data', 'Status'],
    searchPlaceholder: 'Buscar solicitação aprovada...',
    filters: [
      { key: 'numero', label: 'Número da Solicitação', type: 'text', placeholder: 'Ex: SOL20260001' },
      { key: 'departamento', label: 'Departamento', type: 'lookup', placeholder: 'Selecione o depto...', nestedEntity: 'departamentos', nestedTitle: 'Buscar Departamento' },
    ],
  }, async () => (await SolicitacoesService.list())
    .filter((item) => ['autorizado', 'aprovada'].includes(String(item.status).toLowerCase()))
    .map((item): LookupRow => {
      const codigo = formatSystemCode('solicitacoes', item)
      return {
        id: String(item.id),
        display: `${codigo} - ${item.departamento_nome ?? '—'}`,
        cells: [codigo, item.departamento_nome ?? '—', item.solicitante_nome ?? '—', item.criado_em ?? '—', item.status],
        data: { id: String(item.id), codigo, numero: codigo, departamento: item.departamento_nome ?? '', solicitante: item.solicitante_nome ?? '', status: item.status },
      }
    })),

  transportadoras: configWithRows({
    entityKey: 'transportadoras',
    title: 'Buscar Transportadora',
    headers: ['Código', 'Razão Social', 'Documento', 'Status'],
    searchPlaceholder: 'Buscar transportadora por código (FOR00X), razão social ou CNPJ...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: FOR001' },
      { key: 'razao_social', label: 'Razão Social', type: 'text', placeholder: 'Razão social...' },
      { key: 'cnpj', label: 'CNPJ', type: 'text', placeholder: 'CNPJ' },
      { key: 'status', label: 'Status', type: 'select', options: statusOptions },
    ],
  }, async () => (await FornecedoresService.list())
    .filter((item) => (item.categorias ?? []).some((c) => Boolean(c.reservada) || String(c.nome ?? '').trim().toLowerCase() === 'transportadora'))
    .map((item): LookupRow => {
      const codigo = formatSystemCode('fornecedores', item)
      const documento = item.cnpj || item.cpf || '—'
      return {
        id: String(item.id),
        display: `${codigo} - ${item.razao_social}`,
        cells: [codigo, item.razao_social, documento, statusLabel(item.status)],
        data: {
          id: String(item.id),
          codigo,
          razao_social: item.razao_social,
          cnpj: item.cnpj,
          status: statusLabel(item.status),
        },
      }
    })),
  ordensItens: configWithRows({
    entityKey: 'ordensItens',
    title: 'Buscar Item na Ordem de Compra',
    headers: ['Item Nº', 'Produto', 'Qtd', 'Preço Unit.', 'Ordem de Compra'],
    searchPlaceholder: 'Buscar item por produto ou OC...',
    filters: [
      { key: 'produto', label: 'Produto', type: 'lookup', placeholder: 'Buscar Produto...', nestedEntity: 'produtos', nestedTitle: 'Buscar Produto' },
      { key: 'oc', label: 'Ordem de Compra', type: 'lookup', placeholder: 'Buscar Ordem de Compra...', nestedEntity: 'ordens', nestedTitle: 'Buscar Ordem de Compra' },
    ],
  }, async () => {
    try {
      const ordens = await OrdensCompraService.list()
      const rows: LookupRow[] = []
      for (const oc of ordens) {
        const ocCodigo = formatSystemCode('ordens', oc)
        let itens = oc.itens
        if (!itens || itens.length === 0) {
          try {
            const full = await OrdensCompraService.getById(oc.id)
            itens = full.itens
          } catch {
            itens = []
          }
        }
        if (Array.isArray(itens)) {
          itens.forEach((it: any, idx: number) => {
            const itemNum = String(it.id || idx + 1)
            const prodNome = it.produto?.nome || it.produto_nome || it.descricao || `Item ${itemNum}`
            const display = `${ocCodigo} - Item ${itemNum}: ${prodNome}`
            rows.push({
              id: String(it.id),
              display,
              cells: [
                itemNum,
                prodNome,
                String(it.quantidade ?? 0),
                it.preco_unitario != null ? `R$ ${Number(it.preco_unitario).toFixed(2)}` : '—',
                ocCodigo,
              ],
              data: {
                id: String(it.id),
                ordem_compra_id: String(oc.id),
                ordem_compra_numero: ocCodigo,
                produto_nome: prodNome,
                quantidade: it.quantidade,
                preco_unitario: it.preco_unitario,
              },
            })
          })
        }
      }
      return rows
    } catch {
      return []
    }
  }),
}

function supplierConfig(entityKey: string): LookupEntityConfig {
  return configWithRows({
    entityKey,
    title: 'Buscar Fornecedor',
    headers: ['Código', 'Razão Social', 'Categorias', 'Documento', 'Status'],
    searchPlaceholder: 'Buscar fornecedor por código, razão social, categoria ou documento...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: FOR001' },
      { key: 'razao_social', label: 'Razão Social / Nome', type: 'text', placeholder: 'Nome ou razão...' },
      { key: 'categoria', label: 'Categoria', type: 'lookup', placeholder: 'Selecione a categoria...', nestedEntity: 'categorias', nestedTitle: 'Buscar Categoria' },
      { key: 'cnpj', label: 'CPF / CNPJ', type: 'text', placeholder: 'CPF ou CNPJ' },
      { key: 'status', label: 'Status', type: 'select', options: statusOptions },
    ],
  }, async () => (await FornecedoresService.list()).map((item): LookupRow => {
    const codigo = formatSystemCode('fornecedores', item)
    const documento = item.cnpj || item.cpf || '—'
    const categorias = (item.categorias ?? []).map((c: any) => c.nome ?? c.descricao ?? '').filter(Boolean)
    const catStr = categorias.length > 0 ? categorias.join(', ') : '—'
    return {
      id: String(item.id),
      display: `${codigo} - ${item.razao_social}`,
      cells: [codigo, item.razao_social, catStr, documento, statusLabel(item.status)],
      data: {
        id: String(item.id),
        codigo,
        razao_social: item.razao_social,
        categoria: catStr,
        categorias,
        cnpj: item.cnpj,
        cpf: item.cpf,
        status: statusLabel(item.status),
      },
    }
  }))
}

function paymentConfig(entityKey: string): LookupEntityConfig {
  return configWithRows({
    entityKey,
    title: 'Buscar Condição de Pagamento',
    headers: ['Código', 'Descrição', 'Dias', 'Status'],
    searchPlaceholder: 'Buscar condição por código ou descrição...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: CP001' },
      { key: 'descricao', label: 'Descrição', type: 'text', placeholder: 'Descrição...' },
      { key: 'status', label: 'Status', type: 'select', options: statusOptions },
    ],
  }, async () => (await CondicoesPagamentoService.list()).map((item): LookupRow => {
    const codigo = formatSystemCode('condicoesPagamento', item)
    return {
      id: String(item.id),
      display: `${codigo} - ${item.descricao}`,
      cells: [codigo, item.descricao, String(item.dias_medio ?? 0), statusLabel(item.status)],
      data: { id: String(item.id), codigo, descricao: item.descricao, status: statusLabel(item.status) },
    }
  }))
}

export function inferEntityKey(title?: string): string | undefined {
  if (!title) return undefined
  const text = title.toLowerCase()
  if (text.includes('categoria')) return 'categorias'
  if (text.includes('departamento') || text.includes('depto') || text.includes('centro de custo')) return 'departamentos'
  if (text.includes('produto')) return 'produtos'
  if (text.includes('fornecedor') || text.includes('matriz')) return 'fornecedores'
  if (text.includes('transportadora')) return 'transportadoras'
  if (text.includes('usuário') || text.includes('usuario') || text.includes('gerente') || text.includes('solicitante')) return 'usuarios'
  if (text.includes('comprador')) return 'compradores'
  if (text.includes('ordem') || text.includes('oc')) return 'ordens'
  if (text.includes('cotação') || text.includes('cotacao')) return 'cotacoes'
  if (text.includes('solicitação') || text.includes('solicitacao')) return 'solicitacoes'
  if (text.includes('condição') || text.includes('condicao') || text.includes('pagamento')) return 'condicoesPagamento'
  if (text.includes('unidade') || text.includes('medida')) return 'unidadesMedida'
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
  const matches = config.rows.filter((row) => isLookupMatch(row, value))
  if (matches.length > 0) {
    const results = new Set<string>()
    results.add(normalized)
    matches.forEach((row) => {
      results.add(row.id.toLowerCase())
      if (row.data?.codigo) results.add(String(row.data.codigo).toLowerCase())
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
    })
    return Array.from(results)
  }
  return [normalized]
}

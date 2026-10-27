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

const statusLabel = (status: boolean | string): string =>
  typeof status === 'boolean' ? (status ? 'Ativo' : 'Inativo') : status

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
 * Padroniza o código de negócio de qualquer entidade do sistema.
 * Ex: Usuários -> US-001, Fornecedores -> FOR-001, Categorias -> CAT-001,
 *     Produtos -> P-001, Departamentos -> TI ou DEP-001, Condições -> CP-01.
 */
export function formatSystemCode(
  entityKey: string,
  item: { id?: unknown; codigo?: unknown; matricula?: unknown; numero?: unknown; sigla?: unknown; [key: string]: unknown }
): string {
  const rawId = item.id !== undefined && item.id !== null ? String(item.id).replace(/\D/g, '') : ''
  const numId = rawId ? parseInt(rawId, 10) : 1
  const padded3 = String(numId).padStart(3, '0')
  const padded2 = String(numId).padStart(2, '0')

  switch (entityKey) {
    case 'usuarios':
    case 'compradores': {
      const mat = String(item.matricula || item.codigo || '').trim()
      // Normaliza variações legadas ou de teste: us1, us-1, us-01, us001 -> US-001
      if (/^us-?\d+$/i.test(mat)) {
        const digits = mat.replace(/\D/g, '')
        return `US-${digits.padStart(3, '0')}`
      }
      if (!mat || /^\d+$/.test(mat)) {
        return `US-${padded3}`
      }
      if (/^us-/i.test(mat)) {
        return mat.toUpperCase()
      }
      return mat
    }

    case 'fornecedores':
    case 'fornecedores_convite': {
      const cod = String(item.codigo || '').trim()
      if (/^for-?\d+$/i.test(cod) || /^f-?\d+$/i.test(cod)) {
        const digits = cod.replace(/\D/g, '')
        return `FOR-${digits.padStart(3, '0')}`
      }
      if (!cod || /^\d+$/.test(cod)) {
        return `FOR-${padded3}`
      }
      return cod.toUpperCase()
    }

    case 'categorias': {
      const cod = String(item.codigo || '').trim()
      if (/^cat-?\d+$/i.test(cod)) {
        const digits = cod.replace(/\D/g, '')
        return `CAT-${digits.padStart(3, '0')}`
      }
      if (!cod || /^\d+$/.test(cod)) {
        return `CAT-${padded3}`
      }
      return cod.toUpperCase()
    }

    case 'produtos': {
      const cod = String(item.codigo || '').trim()
      if (/^p-?\d+$/i.test(cod)) {
        const digits = cod.replace(/\D/g, '')
        return `P-${digits.padStart(3, '0')}`
      }
      if (!cod || /^\d+$/.test(cod)) {
        return `P-${padded3}`
      }
      return cod
    }

    case 'departamentos': {
      const cod = String(item.codigo || '').trim()
      if (cod && !/^\d+$/.test(cod)) {
        return cod.toUpperCase()
      }
      return `DEP-${padded3}`
    }

    case 'unidadesMedida': {
      const sigla = String(item.sigla || item.codigo || '').trim()
      return sigla ? sigla.toUpperCase() : 'UN'
    }

    case 'condicoes':
    case 'condicoes_pagamento':
    case 'condicoesPagamento': {
      const cod = String(item.codigo || '').trim()
      if (/^cp-?\d+$/i.test(cod)) {
        const digits = cod.replace(/\D/g, '')
        return `CP-${digits.padStart(2, '0')}`
      }
      if (!cod || /^\d+$/.test(cod)) {
        return `CP-${padded2}`
      }
      return cod.toUpperCase()
    }

    case 'ordens': {
      const num = String(item.numero || item.codigo || '').trim()
      if (num) return num.startsWith('OC-') ? num : `OC-${num}`
      return `OC-${padded3}`
    }

    case 'cotacoes': {
      const num = String(item.numero || item.codigo || '').trim()
      if (num) return num.startsWith('COT-') ? num : `COT-${num}`
      return `COT-${padded3}`
    }

    case 'solicitacoes': {
      const num = String(item.numero || item.codigo || '').trim()
      if (num) return num.startsWith('SOL-') ? num : `SOL-${num}`
      return `SOL-${padded3}`
    }

    default:
      return String(item.codigo || (rawId ? `REG-${padded3}` : ''))
  }
}

/**
 * Normaliza e verifica se uma linha do registro corresponde ao texto digitado ou selecionado.
 * Suporta busca por código padronizado (US-001), código solto (us1, us-1), ID numérico (1),
 * display ("US-001 - Nome") ou partes do nome.
 */
export function isLookupMatch(row: LookupRow, input: string): boolean {
  if (!input || !input.trim()) return false
  const inputTrim = input.trim()
  const inputLower = inputTrim.toLowerCase()
  const inputDigits = inputTrim.replace(/\D/g, '')

  const idLower = String(row.id ?? '').toLowerCase()
  const codLower = String(row.data?.codigo ?? '').toLowerCase()
  const displayLower = String(row.display ?? '').toLowerCase()
  const nomeLower = String(row.data?.nome ?? row.data?.descricao ?? row.data?.razao_social ?? '').toLowerCase()

  // 1. Match direto exato (por código, display ou nome)
  if (
    codLower === inputLower ||
    displayLower === inputLower ||
    nomeLower === inputLower
  ) {
    return true
  }

  // 2. Prefixo de código (ex: "US-001 - Carlos", "TI - Tecnologia")
  if (
    (codLower && inputLower.startsWith(codLower + ' - ')) ||
    (codLower && codLower.startsWith(inputLower + ' - '))
  ) {
    return true
  }

  // 3. Normalização de variações de usuário: "us1", "us-1", "us01" -> "us-001"
  if (/^us-?\d+$/i.test(inputLower)) {
    const padded = `us-${inputDigits.padStart(3, '0')}`
    if (codLower === padded) {
      return true
    }
  }

  // 4. Normalização de fornecedor: "f1", "f-1", "for-1" -> "for-001"
  if (/^f(?:or)?-?\d+$/i.test(inputLower)) {
    const padded = `for-${inputDigits.padStart(3, '0')}`
    if (codLower === padded) {
      return true
    }
  }

  // 5. Normalização de categoria: "cat1", "cat-1" -> "cat-001"
  if (/^cat-?\d+$/i.test(inputLower)) {
    const padded = `cat-${inputDigits.padStart(3, '0')}`
    if (codLower === padded) {
      return true
    }
  }

  // 6. Normalização de produto: "p1", "p-1" -> "p-001"
  if (/^p-?\d+$/i.test(inputLower)) {
    const padded = `p-${inputDigits.padStart(3, '0')}`
    if (codLower === padded) {
      return true
    }
  }

  // 7. Contém no display ou no nome (mínimo de 3 caracteres para evitar falsos positivos)
  if (inputTrim.length >= 3) {
    if (displayLower.includes(inputLower) || (nomeLower && nomeLower.includes(inputLower))) {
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
  const inputDigits = inputTrim.replace(/\D/g, '')

  // 1. Direct exact matches por código, display ou nome
  let match = rows.find((r) => {
    const codLower = String(r.data?.codigo ?? '').toLowerCase()
    const displayLower = String(r.display ?? '').toLowerCase()
    const nomeLower = String(r.data?.nome ?? r.data?.descricao ?? r.data?.razao_social ?? '').toLowerCase()

    return (
      (codLower && codLower === inputLower) ||
      (displayLower && displayLower === inputLower) ||
      (nomeLower && nomeLower === inputLower)
    )
  })
  if (match) return match

  // 2. Starts with code prefix (ex: "US-001 - Carlos", "TI - Tecnologia")
  match = rows.find((r) => {
    const codLower = String(r.data?.codigo ?? '').toLowerCase()
    return codLower && (inputLower.startsWith(codLower + ' - ') || inputLower === codLower)
  })
  if (match) return match

  // 3. Normalização de "us1", "us-1", "us01" -> "US-001"
  if (/^us-?\d+$/i.test(inputLower)) {
    const padded = `us-${inputDigits.padStart(3, '0')}`
    match = rows.find((r) => String(r.data?.codigo ?? '').toLowerCase() === padded)
    if (match) return match
  }

  // 4. Normalização de "f1", "f-1", "for-1" -> "FOR-001"
  if (/^f(?:or)?-?\d+$/i.test(inputLower)) {
    const padded = `for-${inputDigits.padStart(3, '0')}`
    match = rows.find((r) => String(r.data?.codigo ?? '').toLowerCase() === padded)
    if (match) return match
  }

  // 5. Normalização de "cat1", "cat-1" -> "CAT-001"
  if (/^cat-?\d+$/i.test(inputLower)) {
    const padded = `cat-${inputDigits.padStart(3, '0')}`
    match = rows.find((r) => String(r.data?.codigo ?? '').toLowerCase() === padded)
    if (match) return match
  }

  // 6. Normalização de "p1", "p-1" -> "P-001"
  if (/^p-?\d+$/i.test(inputLower)) {
    const padded = `p-${inputDigits.padStart(3, '0')}`
    match = rows.find((r) => String(r.data?.codigo ?? '').toLowerCase() === padded)
    if (match) return match
  }

  return undefined
}

export const ENTITY_REGISTRY: Record<string, LookupEntityConfig> = {
  unidadesMedida: configWithRows({
    entityKey: 'unidadesMedida',
    title: 'Buscar Unidade de Medida',
    headers: ['Sigla', 'Descrição', 'Tipo', 'Status'],
    searchPlaceholder: 'Buscar unidade por sigla, descrição ou tipo...',
    filters: [
      { key: 'sigla', label: 'Sigla', type: 'text', placeholder: 'Ex: UN' },
      { key: 'descricao', label: 'Descrição', type: 'text', placeholder: 'Descrição da unidade...' },
      { key: 'tipo', label: 'Tipo', type: 'text', placeholder: 'Ex: unidade' },
      { key: 'status', label: 'Status', type: 'select', options: statusOptions },
    ],
  }, async () => (await UnidadesMedidaService.list()).map((item): LookupRow => {
    const codigo = formatSystemCode('unidadesMedida', item)
    return {
      id: String(item.id),
      display: `${codigo} - ${item.descricao ?? ''}`,
      cells: [codigo, item.descricao ?? '', item.tipo ?? '', statusLabel(item.status)],
      data: { id: String(item.id), codigo, sigla: codigo, descricao: item.descricao ?? '', tipo: item.tipo ?? '', status: statusLabel(item.status) },
    }
  })),

  produtos: configWithRows({
    entityKey: 'produtos',
    title: 'Buscar Produto',
    headers: ['Código', 'Descrição', 'Unidade', 'Categoria', 'Status'],
    searchPlaceholder: 'Buscar produto por código, descrição ou categoria...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: P-001' },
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
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: CAT-001' },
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
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: TI' },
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
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: US-001' },
      { key: 'nome', label: 'Nome Completo', type: 'text', placeholder: 'Nome...' },
      { key: 'departamento', label: 'Departamento', type: 'lookup', placeholder: 'Selecione o depto...', nestedEntity: 'departamentos', nestedTitle: 'Buscar Departamento' },
      { key: 'perfil', label: 'Perfil', type: 'select', options: [{ value: '', label: 'Todos os Perfis' }, { value: 'administrador', label: 'Administrador' }, { value: 'comprador', label: 'Comprador' }, { value: 'gerente', label: 'Gerente' }, { value: 'contabilidade', label: 'Contabilidade' }, { value: 'usuario', label: 'Usuário' }] },
    ],
  }, async () => (await UsuariosService.list()).map((item): LookupRow => {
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
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: US-001' },
      { key: 'nome', label: 'Nome Completo', type: 'text', placeholder: 'Nome...' },
      { key: 'departamento', label: 'Departamento', type: 'lookup', placeholder: 'Selecione o depto...', nestedEntity: 'departamentos', nestedTitle: 'Buscar Departamento' },
    ],
  }, async () => {
    const list = await UsuariosService.list()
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
      { key: 'numero', label: 'Número da OC', type: 'text', placeholder: 'Ex: OC-2024-001' },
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
      { key: 'numero', label: 'Número Cotação', type: 'text', placeholder: 'Ex: COT-2024-089' },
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
      { key: 'numero', label: 'Número da Solicitação', type: 'text', placeholder: 'Ex: SOL-2024-0101' },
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
      { key: 'numero', label: 'Número da Solicitação', type: 'text', placeholder: 'Ex: SOL-2026-0101' },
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

  transportadoras: emptyConfig('transportadoras', 'Buscar Transportadora'),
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
            const prodNome = it.produto?.nome || it.produto_nome || it.descricao || `Item #${itemNum}`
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
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: FOR-001' },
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
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: CP-01' },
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

function emptyConfig(entityKey: string, title: string): LookupEntityConfig {
  return { entityKey, title, headers: ['Código', 'Descrição'], searchPlaceholder: 'Pesquisar...', filters: [], rows: [] }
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

import type { Permission } from '../types/permissions'

export type NavLinkItem = {
  label: string
  path: string
  permission: Permission
  badge?: string | number
}

export type NavSection = {
  label: string
  collapsible?: boolean
  items: NavLinkItem[]
}

export const NAVIGATION: NavSection[] = [
  {
    label: 'Governança global',
    items: [
      { label: 'Console do superadmin', path: '/superadmin', permission: 'superadmin.view' },
      { label: 'Cadastros de Clientes', path: '/superadmin/clientes', permission: 'superadmin.view' },
    ],
  },
  {
    label: 'Home',
    items: [
      { label: 'Página Inicial', path: '/inicio', permission: 'dashboard.view' },
    ],
  },
  {
    label: 'Cadastros',
    collapsible: true,
    items: [
      { label: 'Usuários', path: '/cadastros/usuarios', permission: 'usuarios.view' },
      { label: 'Empresas / Estabelecimentos', path: '/cadastros/empresas', permission: 'superadmin.view' },
      { label: 'Departamentos', path: '/cadastros/departamentos', permission: 'departamentos.view' },
      { label: 'Fornecedores', path: '/cadastros/fornecedores', permission: 'fornecedores.view' },
      { label: 'Produtos', path: '/cadastros/produtos', permission: 'produtos.view' },
      { label: 'Categorias', path: '/cadastros/categorias', permission: 'categorias.view' },
      { label: 'Condições de Pagamento', path: '/cadastros/condicoes-pagamento', permission: 'condicoes.view' },
      { label: 'Unidades de Medida', path: '/cadastros/unidades-medida', permission: 'unidades.view' },
    ],
  },
  {
    label: 'Solicitações',
    collapsible: true,
    items: [
      { label: 'Solicitações', path: '/solicitacoes', permission: 'solicitacoes.view' },
      { label: 'Autorizações', path: '/solicitacoes/autorizacoes', permission: 'solicitacoes.authorize', badge: 3 },
    ],
  },
  {
    label: 'Compras',
    collapsible: true,
    items: [
      { label: 'Cotações', path: '/cotacoes', permission: 'cotacoes.view' },
      { label: 'Ordens de Compra', path: '/ordens-compra', permission: 'ordens.view' },
      { label: 'Autorizações', path: '/ordens-compra/autorizacoes', permission: 'ordens.authorize', badge: 2 },
    ],
  },
  {
    label: 'Fiscal',
    collapsible: true,
    items: [
      { label: 'Notas de Entrada', path: '/notas-fiscais', permission: 'notas.view' },
      { label: 'Importar NF-e', path: '/notas-fiscais/importar', permission: 'notas.import' },
    ],
  },
]

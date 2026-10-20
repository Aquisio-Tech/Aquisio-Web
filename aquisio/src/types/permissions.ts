export type Permission =
  | 'superadmin.view'
  | 'dashboard.view'
  | 'usuarios.view'
  | 'usuarios.manage'
  | 'departamentos.view'
  | 'departamentos.manage'
  | 'fornecedores.view'
  | 'fornecedores.manage'
  | 'produtos.view'
  | 'produtos.manage'
  | 'categorias.view'
  | 'categorias.manage'
  | 'condicoes.view'
  | 'condicoes.manage'
  | 'unidades.view'
  | 'unidades.manage'
  | 'solicitacoes.view'
  | 'solicitacoes.create'
  | 'solicitacoes.authorize'
  | 'cotacoes.view'
  | 'cotacoes.manage'
  | 'ordens.view'
  | 'ordens.manage'
  | 'ordens.authorize'
  | 'notas.view'
  | 'notas.manage'
  | 'notas.import'

export type Capability = 'buyer' | 'manager'

export type UserRole =
  | 'superadmin'
  | 'administrador'
  | 'cadastrador'
  | 'comprador'
  | 'gerente'
  | 'contabilidade'
  | 'usuario'

export function hasCapability(role: UserRole | null | undefined, capability: Capability): boolean {
  if (!role) return false
  if (capability === 'buyer') return ['superadmin', 'administrador', 'comprador', 'gerente'].includes(role)
  return ['superadmin', 'administrador', 'gerente'].includes(role)
}

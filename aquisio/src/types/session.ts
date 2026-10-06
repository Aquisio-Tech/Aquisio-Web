import type { UserRole } from './permissions'

export type SessionUser = {
  id: number
  nome: string
  email: string
  perfil: UserRole
  departamentoId: number
  departamentoCodigo: string
  eGerenteDoDepartamento: boolean
}

export function isGerenteDeCompras(user: SessionUser) {
  return user.eGerenteDoDepartamento && user.departamentoCodigo === 'compras'
}

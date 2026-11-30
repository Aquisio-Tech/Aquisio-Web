import type { UserRole } from './permissions'

export type SessionUser = {
  id: number
  nome: string
  email: string
  perfil: UserRole
  departamentoId: number
  departamentoCodigo: string
  departamentoEhCompras?: boolean
  eGerenteDoDepartamento: boolean
}

export function isGerenteDeCompras(user: SessionUser) {
  const codigo = (user.departamentoCodigo || '').toLowerCase()
  return user.eGerenteDoDepartamento && (Boolean(user.departamentoEhCompras) || ['com', 'compras'].includes(codigo))
}

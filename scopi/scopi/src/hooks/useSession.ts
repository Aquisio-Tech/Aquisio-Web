import type { SessionUser } from '../types/session'

const MOCK_USER: SessionUser = {
  id: 1,
  nome: 'Administrador do Sistema',
  email: 'admin@scopi.com',
  perfil: 'administrador',
  departamentoId: 1,
  departamentoCodigo: 'administracao',
  eGerenteDoDepartamento: true,
}

export function useSession() {
  return {
    user: MOCK_USER,
    isAuthenticated: true,
  }
}

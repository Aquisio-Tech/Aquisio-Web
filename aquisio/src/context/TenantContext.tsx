import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authService } from '../services/authService'
import { ApiError, readTenantContext } from '../services/api'
import { normalizeEmpresa, tenantService, type Empresa, type Estabelecimento } from '../services/tenantService'

type TenantState = {
  empresas: Empresa[]
  empresa: Empresa | null
  estabelecimento: Estabelecimento | null
  loading: boolean
  initialized: boolean
  error: string | null
  selectContext: (empresaId: number, estabelecimentoId?: number) => Promise<void>
  reload: () => Promise<void>
  applyOnboardingContext: (empresa: Empresa, estabelecimento: Estabelecimento) => void
}

const TenantContext = createContext<TenantState | null>(null)
const STORAGE_KEY = 'aquisio_tenant_context'

function persistTenantContext(value: { empresaId: number; estabelecimentoId?: number }): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {
    // Storage can be disabled; the in-memory context remains authoritative for UI state.
  }
}

export function TenantProvider({ children }: { children: ReactNode }) {
  const [empresas, setEmpresas] = useState<Empresa[]>([])
  const [selected, setSelected] = useState<{ empresaId: number; estabelecimentoId?: number } | null>(() => readTenantContext())
  const [loading, setLoading] = useState(false)
  const [initialized, setInitialized] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    if (!authService.isAuthenticated()) {
      setLoading(false)
      setInitialized(true)
      setEmpresas([])
      setSelected(null)
      return
    }
    setLoading(true)
    setError(null)
    try {
        const data = await tenantService.list()
        setEmpresas(data)
        const current = selected && data.find((item) => item.id === selected.empresaId)
        const empresa = current ?? data[0]
        if (empresa) {
          const estabelecimentos = Array.isArray(empresa.estabelecimentos) ? empresa.estabelecimentos : []
          const estabelecimentoSelecionado = selected && current
            ? estabelecimentos.find((item) => item.id === selected.estabelecimentoId)
            : undefined
          const estabelecimento = estabelecimentoSelecionado ?? estabelecimentos.find((item) => item.matriz) ?? estabelecimentos[0]
          const next = { empresaId: empresa.id, estabelecimentoId: estabelecimento?.id }
          if (!selected || selected.empresaId !== next.empresaId || selected.estabelecimentoId !== next.estabelecimentoId) {
            setSelected(next)
            persistTenantContext(next)
          }
       }
    } catch (cause) {
      const message = cause instanceof ApiError
        ? cause.message
        : cause instanceof Error ? cause.message : 'Erro desconhecido ao carregar os contextos.'
      console.error('Falha ao carregar contexto de tenant.', cause)
      setError(message)
    } finally { setLoading(false); setInitialized(true) }
  }, [selected])

  const applyOnboardingContext = useCallback((empresa: Empresa, estabelecimento: Estabelecimento) => {
    const normalizedEmpresa = normalizeEmpresa(empresa)
    setEmpresas([normalizedEmpresa])
    setSelected({ empresaId: empresa.id, estabelecimentoId: estabelecimento.id })
    persistTenantContext({ empresaId: empresa.id, estabelecimentoId: estabelecimento.id })
    window.dispatchEvent(new Event('aquisio:tenant-change'))
  }, [])

  useEffect(() => {
    const handleAuthChange = () => { void reload() }
    window.addEventListener('aquisio:auth-change', handleAuthChange)
    void reload()
    return () => window.removeEventListener('aquisio:auth-change', handleAuthChange)
  }, [reload])

  const selectContext = useCallback(async (empresaId: number, estabelecimentoId?: number) => {
    setLoading(true)
    setError(null)
    try {
      await tenantService.select(empresaId, estabelecimentoId)
      const value = { empresaId, estabelecimentoId }
      setSelected(value)
      persistTenantContext(value)
      window.dispatchEvent(new Event('aquisio:tenant-change'))
      window.location.reload()
    } catch {
      setError('Não foi possível trocar o contexto.')
    } finally { setLoading(false) }
  }, [])

  const empresa = empresas.find((item) => item.id === selected?.empresaId) ?? empresas[0] ?? null
  const estabelecimentos = empresa && Array.isArray(empresa.estabelecimentos) ? empresa.estabelecimentos : []
  const estabelecimento = estabelecimentos.find((item) => item.id === selected?.estabelecimentoId) ?? estabelecimentos[0] ?? null
  const value = useMemo(() => ({ empresas, empresa, estabelecimento, loading, initialized, error, selectContext, reload, applyOnboardingContext }), [empresas, empresa, estabelecimento, loading, initialized, error, selectContext, reload, applyOnboardingContext])

  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
}

export function useTenant() {
  const value = useContext(TenantContext)
  if (!value) throw new Error('useTenant deve ser usado dentro de TenantProvider')
  return value
}

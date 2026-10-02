import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authService } from '../services/authService'
import { tenantService, type Empresa, type Estabelecimento } from '../services/tenantService'

type TenantState = {
  empresas: Empresa[]
  empresa: Empresa | null
  estabelecimento: Estabelecimento | null
  loading: boolean
  error: string | null
  selectContext: (empresaId: number, estabelecimentoId?: number) => Promise<void>
  reload: () => Promise<void>
}

const TenantContext = createContext<TenantState | null>(null)
const STORAGE_KEY = 'scopi_tenant_context'

export function TenantProvider({ children }: { children: ReactNode }) {
  const [empresas, setEmpresas] = useState<Empresa[]>([])
  const [selected, setSelected] = useState<{ empresaId: number; estabelecimentoId?: number } | null>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') } catch { return null }
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    if (!authService.isAuthenticated()) return
    setLoading(true)
    setError(null)
    try {
      const data = await tenantService.list()
      setEmpresas(data)
      const current = selected && data.find((item) => item.id === selected.empresaId)
      const empresa = current ?? data[0]
      if (empresa && (!selected || !current)) {
        const estabelecimento = empresa.estabelecimentos.find((item) => item.matriz) ?? empresa.estabelecimentos[0]
        setSelected({ empresaId: empresa.id, estabelecimentoId: estabelecimento?.id })
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os contextos.')
    } finally { setLoading(false) }
  }, [selected])

  useEffect(() => { void reload() }, [reload])

  const selectContext = useCallback(async (empresaId: number, estabelecimentoId?: number) => {
    setLoading(true)
    setError(null)
    try {
      await tenantService.select(empresaId, estabelecimentoId)
      const value = { empresaId, estabelecimentoId }
      setSelected(value)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
      window.dispatchEvent(new Event('scopi:tenant-change'))
      window.location.reload()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível trocar o contexto.')
    } finally { setLoading(false) }
  }, [])

  const empresa = empresas.find((item) => item.id === selected?.empresaId) ?? empresas[0] ?? null
  const estabelecimento = empresa?.estabelecimentos.find((item) => item.id === selected?.estabelecimentoId) ?? empresa?.estabelecimentos[0] ?? null
  const value = useMemo(() => ({ empresas, empresa, estabelecimento, loading, error, selectContext, reload }), [empresas, empresa, estabelecimento, loading, error, selectContext, reload])

  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
}

export function useTenant() {
  const value = useContext(TenantContext)
  if (!value) throw new Error('useTenant deve ser usado dentro de TenantProvider')
  return value
}

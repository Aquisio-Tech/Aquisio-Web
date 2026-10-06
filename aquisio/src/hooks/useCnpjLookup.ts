import { useEffect, useRef, useState } from 'react'
import { lookupCnpj, type CnpjCompany } from '../services/cnpjService'

export function useCnpjLookup(onResult: (data: CnpjCompany) => void) {
  const controller = useRef<AbortController | null>(null)
  const consulted = useRef('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => () => controller.current?.abort(), [])

  async function lookup(value: string) {
    const cnpj = value.replace(/\D/g, '')
    if (cnpj.length !== 14 || cnpj === consulted.current) return
    consulted.current = cnpj
    controller.current?.abort()
    const nextController = new AbortController()
    controller.current = nextController
    setLoading(true)
    setError(null)
    try {
      const result = await lookupCnpj(cnpj, nextController.signal)
      if (result) onResult(result)
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'AbortError') return
      setError(cause instanceof Error ? cause.message : 'Não foi possível consultar o CNPJ.')
    } finally {
      if (controller.current === nextController) setLoading(false)
    }
  }

  function reset() {
    consulted.current = ''
    setError(null)
  }

  return { lookup, reset, loading, error }
}

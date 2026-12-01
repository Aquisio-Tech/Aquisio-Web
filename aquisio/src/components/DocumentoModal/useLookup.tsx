import { useState } from 'react'
import LookupModal, { type LookupRow } from '../LookupModal'

type Selecionado = { id: string; display: string; data?: Record<string, unknown> }

export interface OpcoesLookupTravado {
  filtroObrigatorio?: (row: LookupRow) => boolean
  avisoFiltroObrigatorio?: string
}

interface EstadoLookup {
  aberto: boolean
  entidade: string
  multi: boolean
  selecionados?: Selecionado[]
  filtrosIniciais?: Record<string, string>
  opcoesTravadas?: OpcoesLookupTravado
  aoEscolher?: (id: string, display: string, dados?: Record<string, unknown>) => void
  aoEscolherVarios?: (itens: Selecionado[]) => void
}

/**
 * Busca (lupa) dentro da janela do documento. Devolve as funções para abrir
 * a busca e o elemento que precisa ser renderizado junto da janela.
 */
export function useLookupDocumento() {
  const [estado, setEstado] = useState<EstadoLookup>({ aberto: false, entidade: '', multi: false })

  const fechar = () => setEstado((e) => ({ ...e, aberto: false }))

  const elemento = estado.aberto ? (
    <LookupModal
      isOpen
      entity={estado.entidade}
      isMultiSelect={estado.multi}
      initialSelectedItems={estado.selecionados}
      initialFilterValues={estado.filtrosIniciais}
      lockedRowFilter={estado.opcoesTravadas?.filtroObrigatorio}
      lockedFilterNotice={estado.opcoesTravadas?.avisoFiltroObrigatorio}
      onClose={fechar}
      onSelect={(id, display, row) => {
        estado.aoEscolher?.(id, display, row?.data)
        fechar()
      }}
      onSelectMulti={(itens) => {
        estado.aoEscolherVarios?.(itens)
        fechar()
      }}
    />
  ) : null

  return {
    abrirBusca: (entidade: string, aoEscolher: EstadoLookup['aoEscolher'], filtrosIniciais?: Record<string, string>, opcoesTravadas?: OpcoesLookupTravado) =>
      setEstado({ aberto: true, entidade, multi: false, aoEscolher, filtrosIniciais, opcoesTravadas }),
    abrirBuscaVarios: (
      entidade: string,
      selecionados: Selecionado[],
      aoEscolherVarios: EstadoLookup['aoEscolherVarios'],
      filtrosIniciais?: Record<string, string>,
      opcoesTravadas?: OpcoesLookupTravado,
    ) => setEstado({ aberto: true, entidade, multi: true, selecionados, aoEscolherVarios, filtrosIniciais, opcoesTravadas }),
    elemento,
  }
}

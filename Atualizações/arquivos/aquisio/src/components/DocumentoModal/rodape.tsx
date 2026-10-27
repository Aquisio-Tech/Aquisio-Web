import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** Elemento onde os botões do painel (ou da janela) vão parar. */
export const RodapeContext = createContext<HTMLElement | null>(null)

/**
 * Coloca botões no rodapé fixo do painel lateral (ou da janela, na criação).
 * Cada formulário declara o próprio rodapé; quem o hospeda só oferece o espaço.
 */
export function RodapeDocumento({ children }: { children: ReactNode }) {
  const alvo = useContext(RodapeContext)
  return alvo ? createPortal(children, alvo) : null
}

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import Modal from '../Modal'
import ConfirmDialog from '../ConfirmDialog'
import StatusPill, { type StatusPillType } from '../StatusPill'
import { RodapeContext } from './rodape'

/*
 * Documento com capa e itens (cotação, ordem de compra, nota fiscal) dentro de
 * UM modal, montado como a "object page" do SAP Fiori:
 *   - cabeçalho fixo com número, situação, fatos principais, totais e ações;
 *   - abas (Itens, Dados, Convites...) no lugar de trocar de tela;
 *   - edição em PAINEL LATERAL dentro do modal: a lista continua visível atrás.
 * Fechar o painel ou a janela com alterações não salvas pede confirmação.
 */

/* ─────────────────────────────── Estado ─────────────────────────────── */

export function useEdicaoDocumento<P>() {
  const [painel, setPainel] = useState<P | null>(null)
  const sujoRef = useRef(false)
  const [pendente, setPendente] = useState<null | (() => void)>(null)

  const proteger = useCallback((acao: () => void) => {
    if (sujoRef.current) setPendente(() => acao)
    else acao()
  }, [])

  const definir = (p: P | null) => {
    sujoRef.current = false
    setPainel(p)
  }

  return {
    painel,
    /** Abre (ou troca) o painel; pergunta antes se o atual tem alterações. */
    abrirPainel: (p: P) => proteger(() => definir(p)),
    /** Troca sem perguntar (depois de salvar). */
    abrirPainelSemConfirmar: (p: P) => definir(p),
    fecharPainel: () => proteger(() => definir(null)),
    fecharPainelSemConfirmar: () => definir(null),
    /** Executa uma ação que descartaria o que foi digitado (fechar a janela, por exemplo). */
    proteger,
    marcarSujo: (sujo: boolean) => {
      sujoRef.current = sujo
    },
    confirmacao: {
      aberta: pendente !== null,
      confirmar: () => {
        const acao = pendente
        setPendente(null)
        sujoRef.current = false
        acao?.()
      },
      cancelar: () => setPendente(null),
    },
  }
}

/* ─────────────────────────────── Painel lateral ─────────────────────────────── */

const LARGURA_PAINEL = { estreito: '480px', medio: '640px', largo: '880px' } as const

interface PainelLateralProps {
  titulo: string
  subtitulo?: string
  largura?: keyof typeof LARGURA_PAINEL
  onFechar: () => void
  children: ReactNode
}

/** Painel que entra pela direita, por cima do conteúdo da janela. */
export function PainelLateral({ titulo, subtitulo, largura = 'medio', onFechar, children }: PainelLateralProps) {
  const [rodape, setRodape] = useState<HTMLElement | null>(null)
  const ref = useRef<HTMLElement>(null)

  // Foco vai para o primeiro campo do painel e volta para quem o abriu ao fechar.
  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null
    const quadro = requestAnimationFrame(() => {
      const alvo = ref.current?.querySelector<HTMLElement>(
        '.doc-painel__corpo input:not([disabled]), .doc-painel__corpo select:not([disabled]), .doc-painel__corpo textarea:not([disabled]), .doc-painel__corpo button:not([disabled])',
      )
      ;(alvo ?? ref.current)?.focus()
    })
    return () => {
      cancelAnimationFrame(quadro)
      if (anterior && document.contains(anterior)) anterior.focus()
    }
  }, [])

  return (
    <>
      <div className="doc-painel__veu" onClick={onFechar} aria-hidden="true" />
      <section ref={ref} className="doc-painel" style={{ width: LARGURA_PAINEL[largura] }} aria-label={titulo} tabIndex={-1}>
        <header className="doc-painel__topo">
          <div>
            <h3>{titulo}</h3>
            {subtitulo && <p>{subtitulo}</p>}
          </div>
          <button type="button" className="doc-painel__fechar" onClick={onFechar} aria-label="Fechar painel">
            ✕
          </button>
        </header>
        <div className="doc-painel__corpo">
          <RodapeContext.Provider value={rodape}>{children}</RodapeContext.Provider>
        </div>
        <footer ref={setRodape} className="doc-painel__rodape doc-rodape" />
      </section>
    </>
  )
}

/* ─────────────────────────────── Janela ─────────────────────────────── */

export interface FatoDocumento {
  rotulo: string
  valor: ReactNode
}

export interface NumeroDocumento {
  rotulo: string
  valor: ReactNode
  /** O total do documento: aparece em destaque. */
  total?: boolean
}

export interface AbaDocumento {
  id: string
  rotulo: string
  contagem?: number | string
}

interface JanelaDocumentoProps {
  aberto: boolean
  icone?: string
  /** "Ordem de compra" */
  tipo: string
  /** "OC-2026-017" ou "Nova" */
  codigo: string
  situacao?: { rotulo: string; tipo: StatusPillType }
  fatos?: FatoDocumento[]
  numeros?: NumeroDocumento[]
  /** Botões do cabeçalho (Editar dados, Baixar XML...). */
  acoes?: ReactNode
  /** Faixa logo abaixo do cabeçalho: por que o documento está travado, por exemplo. */
  aviso?: ReactNode
  abas?: AbaDocumento[]
  abaAtiva?: string
  onTrocarAba?: (id: string) => void
  /** Painel lateral aberto (ou null). */
  painel?: ReactNode
  onFecharPainel?: () => void
  /** Reserva um rodapé na janela (usado na criação, quando não há painel). */
  comRodape?: boolean
  /** Janela do tamanho do conteúdo (criação), em vez da altura fixa do documento. */
  compacta?: boolean
  onFechar: () => void
  onHistorico?: () => void
  confirmacao: { aberta: boolean; confirmar: () => void; cancelar: () => void }
  children: ReactNode
}

export default function JanelaDocumento({
  aberto,
  icone,
  tipo,
  codigo,
  situacao,
  fatos = [],
  numeros = [],
  acoes,
  aviso,
  abas = [],
  abaAtiva,
  onTrocarAba,
  painel,
  onFecharPainel,
  comRodape = false,
  compacta = false,
  onFechar,
  onHistorico,
  confirmacao,
  children,
}: JanelaDocumentoProps) {
  const [rodape, setRodape] = useState<HTMLElement | null>(null)
  const abasRef = useRef<(HTMLButtonElement | null)[]>([])

  // Esc, o X e o clique fora fecham a camada de cima: primeiro o painel, depois a janela.
  const fecharCamada = () => (painel && onFecharPainel ? onFecharPainel() : onFechar())

  const teclaNasAbas = (event: KeyboardEvent<HTMLButtonElement>, indice: number) => {
    const ultimo = abas.length - 1
    let proximo: number | null = null
    if (event.key === 'ArrowRight') proximo = indice === ultimo ? 0 : indice + 1
    if (event.key === 'ArrowLeft') proximo = indice === 0 ? ultimo : indice - 1
    if (event.key === 'Home') proximo = 0
    if (event.key === 'End') proximo = ultimo
    if (proximo === null) return
    event.preventDefault()
    onTrocarAba?.(abas[proximo].id)
    abasRef.current[proximo]?.focus()
  }

  const temCabecalho = Boolean(situacao || fatos.length || numeros.length || acoes)

  const tituloFormatado = codigo && codigo !== 'Rascunho' ? `${tipo} - ${codigo}`.trim() : tipo

  return (
    <>
      <Modal
        isOpen={aberto}
        onClose={fecharCamada}
        title={tituloFormatado}
        icon={icone}
        onHistory={onHistorico}
        className={compacta ? 'doc-janela doc-janela--compacta' : 'doc-janela'}
        footer={comRodape ? <div ref={setRodape} className="doc-rodape" /> : undefined}
      >
        <RodapeContext.Provider value={rodape}>
          <div className="doc-janela__quadro">
            {temCabecalho && (
              <header className="doc-cabeca">
                <div className="doc-cabeca__linha">
                  {situacao && (
                    <div className="doc-cabeca__situacao">
                      <StatusPill label={situacao.rotulo} type={situacao.tipo} />
                    </div>
                  )}
                  {fatos.length > 0 && (
                    <dl className="doc-cabeca__fatos">
                      {fatos.map((f) => (
                        <div key={f.rotulo}>
                          <dt>{f.rotulo}</dt>
                          <dd>{f.valor === '' || f.valor === null || f.valor === undefined ? '—' : f.valor}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {acoes && <div className="doc-cabeca__acoes">{acoes}</div>}
                </div>
                {numeros.length > 0 && (
                  <dl className="doc-cabeca__numeros">
                    {numeros.map((n) => (
                      <div key={n.rotulo} className={n.total ? 'is-total' : undefined}>
                        <dt>{n.rotulo}</dt>
                        <dd className="doc-num">{n.valor}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </header>
            )}

            {aviso && <div className="doc-janela__aviso">{aviso}</div>}

            {abas.length > 0 && (
              <div className="doc-abas" role="tablist" aria-label={`Partes da ${tipo.toLowerCase()}`}>
                {abas.map((aba, indice) => {
                  const ativa = aba.id === abaAtiva
                  return (
                    <button
                      key={aba.id}
                      ref={(el) => {
                        abasRef.current[indice] = el
                      }}
                      type="button"
                      role="tab"
                      id={`doc-aba-${aba.id}`}
                      aria-selected={ativa}
                      aria-controls="doc-aba-conteudo"
                      tabIndex={ativa ? 0 : -1}
                      className={ativa ? 'doc-abas__aba is-ativa' : 'doc-abas__aba'}
                      onClick={() => onTrocarAba?.(aba.id)}
                      onKeyDown={(e) => teclaNasAbas(e, indice)}
                    >
                      {aba.rotulo}
                      {aba.contagem !== undefined && <span className="doc-abas__contagem doc-num">{aba.contagem}</span>}
                    </button>
                  )
                })}
              </div>
            )}

            <div
              className="doc-janela__conteudo"
              id={abas.length ? 'doc-aba-conteudo' : undefined}
              role={abas.length ? 'tabpanel' : undefined}
              aria-labelledby={abas.length && abaAtiva ? `doc-aba-${abaAtiva}` : undefined}
            >
              {children}
            </div>

            {painel}
          </div>
        </RodapeContext.Provider>
      </Modal>

      <ConfirmDialog
        isOpen={confirmacao.aberta}
        title="Descartar alterações?"
        message="Há alterações que ainda não foram salvas. Se continuar, elas serão perdidas."
        confirmLabel="Descartar alterações"
        cancelLabel="Continuar editando"
        isDestructive
        onConfirm={confirmacao.confirmar}
        onCancel={confirmacao.cancelar}
      />
    </>
  )
}

import type { ReactNode } from 'react'
import IconeExclamacao from '../../assets/iconeExclamacao.svg'

/* Peças pequenas usadas pelos painéis de capa, itens e item. */

export interface CampoLeitura {
  rotulo: string
  valor: ReactNode
  /** Ocupa a linha inteira (observação, descrição longa). */
  largo?: boolean
  /** Número, valor ou código: alinhado em algarismos tabulares. */
  numerico?: boolean
}

/** Campos em modo de visualização: rótulo em cima, valor embaixo, sem caixa de input. */
export function CamposLeitura({ campos, colunas = 3 }: { campos: CampoLeitura[]; colunas?: 2 | 3 | 4 }) {
  return (
    <dl className={`doc-campos doc-campos--${colunas}`}>
      {campos.map((campo) => (
        <div key={campo.rotulo} className={campo.largo ? 'doc-campos__item is-wide' : 'doc-campos__item'}>
          <dt>{campo.rotulo}</dt>
          <dd className={campo.numerico ? 'doc-num' : undefined}>
            {campo.valor === null || campo.valor === undefined || campo.valor === '' ? '—' : campo.valor}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** Agrupa campos sob um título curto (substitui os accordions numerados "1. Dados gerais..."). */
export function SecaoDocumento({ titulo, descricao, acoes, children }: { titulo: string; descricao?: string; acoes?: ReactNode; children?: ReactNode }) {
  return (
    <section className="doc-secao">
      <header className="doc-secao__head">
        <div>
          <h3>{titulo}</h3>
          {descricao && <p>{descricao}</p>}
        </div>
        {acoes && <div className="doc-secao__acoes">{acoes}</div>}
      </header>
      {children}
    </section>
  )
}

export interface ItemResumo {
  rotulo: string
  valor: ReactNode
  /** Botão que leva ao nível correspondente (ex.: "Ver itens"). */
  acao?: { rotulo: string; onClick: () => void }
}

/** Faixa de números da capa: itens, convites, total... cada um com o atalho para a lista. */
export function ResumoDocumento({ itens }: { itens: ItemResumo[] }) {
  return (
    <div className="doc-resumo">
      {itens.map((item) => (
        <div key={item.rotulo} className="doc-resumo__item">
          <span className="doc-resumo__rotulo">{item.rotulo}</span>
          <strong className="doc-resumo__valor doc-num">{item.valor}</strong>
          {item.acao && (
            <button type="button" className="doc-resumo__acao" onClick={item.acao.onClick}>
              {item.acao.rotulo}
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

/** Aviso dentro do painel: por que algo está travado, erro ao salvar, regra do RF. */
export function AvisoDocumento({
  tipo = 'info',
  titulo,
  children,
  acao,
}: {
  tipo?: 'info' | 'aviso' | 'erro' | 'sucesso'
  titulo?: string
  children?: ReactNode
  acao?: ReactNode
}) {
  return (
    <div className={`doc-aviso doc-aviso--${tipo}`} role={tipo === 'erro' ? 'alert' : 'status'}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {(tipo === 'aviso' || tipo === 'erro') && (
          <img src={IconeExclamacao} alt="" aria-hidden="true" style={{ width: '16px', height: '16px', flexShrink: 0 }} />
        )}
        <div>
          {titulo && <strong>{titulo} </strong>}
          {children}
        </div>
      </div>
      {acao}
    </div>
  )
}

export function EstadoCarregando({ texto = 'Carregando...' }: { texto?: string }) {
  return (
    <div className="doc-carregando" role="status" aria-live="polite">
      <span className="doc-carregando__spinner" aria-hidden="true" />
      {texto}
    </div>
  )
}

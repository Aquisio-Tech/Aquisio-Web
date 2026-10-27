import { formatBRL } from '../proposta'
import type { FormaDestaqueTributos, TotaisCalculados } from '../types'

export interface ProgressoProposta {
  total: number
  prontos: number
  naoFornecidos: number
  pendentes: number
}

interface ResumoTotaisPropostaProps {
  totais: TotaisCalculados
  progresso: ProgressoProposta
  formaDestaque: FormaDestaqueTributos
  onRevisar: () => void
  onAlterar: () => void
  bloqueado: boolean
  encerrada: boolean
  jaEnviada: boolean
  rascunhoSalvoEm?: string | null
}

/** Resumo sempre à vista: progresso por item e total, num painel fixo ao lado dos itens. */
export default function ResumoTotaisProposta({
  totais,
  progresso,
  formaDestaque,
  onRevisar,
  onAlterar,
  bloqueado,
  encerrada,
  jaEnviada,
  rascunhoSalvoEm,
}: ResumoTotaisPropostaProps) {
  const respondidos = progresso.prontos + progresso.naoFornecidos
  const pct = progresso.total ? Math.round((respondidos / progresso.total) * 100) : 0
  const rotuloEnviar = jaEnviada ? 'Revisar e enviar nova versão' : 'Revisar e enviar'

  const acao = encerrada ? null : bloqueado ? (
    <button type="button" className="sp-btn sp-btn--secondary sp-btn--block" onClick={onAlterar}>
      Alterar proposta
    </button>
  ) : (
    <button type="button" className="sp-btn sp-btn--primary sp-btn--block" onClick={onRevisar}>
      {rotuloEnviar}
    </button>
  )


  return (
    <aside className="sp-summary" aria-labelledby="sp-summary-title">
      <h2 id="sp-summary-title" className="sp-summary__title">Resumo da proposta</h2>

      <div className="sp-progress">
        <div className="sp-progress__text">
          <strong className="sp-num">
            {respondidos} de {progresso.total}
          </strong>{' '}
          itens respondidos
        </div>
        <div
          className="sp-progress__bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={progresso.total}
          aria-valuenow={respondidos}
          aria-label="Itens respondidos"
        >
          <span style={{ width: `${pct}%` }} />
        </div>
        <ul className="sp-progress__legend">
          <li className="is-ok">
            <span className="sp-num">{progresso.prontos}</span> com preço
          </li>
          <li className="is-skip">
            <span className="sp-num">{progresso.naoFornecidos}</span> não fornecido{progresso.naoFornecidos === 1 ? '' : 's'}
          </li>
          <li className={progresso.pendentes ? 'is-warn' : ''}>
            <span className="sp-num">{progresso.pendentes}</span> pendente{progresso.pendentes === 1 ? '' : 's'}
          </li>
        </ul>
      </div>

      <dl className="sp-totals">
        <div>
          <dt>Produtos</dt>
          <dd className="sp-num">{formatBRL(totais.subtotalBruto)}</dd>
        </div>
        {totais.totalDescontos > 0 && (
          <div>
            <dt>Descontos</dt>
            <dd className="sp-num">− {formatBRL(totais.totalDescontos)}</dd>
          </div>
        )}
        <div>
          <dt>{formaDestaque === 'inclusos' ? 'IPI' : 'Tributos'}</dt>
          <dd className="sp-num">{formatBRL(totais.totalTributosSomados)}</dd>
        </div>
        <div>
          <dt>Frete e despesas</dt>
          <dd className="sp-num">{formatBRL(totais.totalFrete + totais.totalOutrasTaxas)}</dd>
        </div>
        <div className="sp-totals__grand">
          <dt>Total da proposta</dt>
          <dd className="sp-num">{formatBRL(totais.totalGeral)}</dd>
        </div>
      </dl>

      {formaDestaque === 'inclusos' && totais.totalTributosInclusos > 0 && (
        <p className="sp-summary__note">
          Já inclusos nos preços: <span className="sp-num">{formatBRL(totais.totalTributosInclusos)}</span> de ICMS, PIS e COFINS.
        </p>
      )}

      {acao}

      {rascunhoSalvoEm && !bloqueado && (
        <p className="sp-summary__draft" aria-live="polite">
          Rascunho salvo neste navegador às {rascunhoSalvoEm}.
        </p>
      )}
    </aside>
  )
}

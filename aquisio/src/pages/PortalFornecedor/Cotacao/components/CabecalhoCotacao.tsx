import StatusPill, { type StatusPillType } from '../../../../components/StatusPill'
import { diasAte, textoPrazo } from '../proposta'
import type { CotacaoInfo } from '../types'

interface CabecalhoCotacaoProps {
  cotacaoInfo: CotacaoInfo
  propostaEnviada: boolean
  encerrada: boolean
  totalItens: number
}

export default function CabecalhoCotacao({ cotacaoInfo, propostaEnviada, encerrada, totalItens }: CabecalhoCotacaoProps) {
  const dias = diasAte(cotacaoInfo.dataEncerramento)
  const status: { label: string; type: StatusPillType } = encerrada
    ? { label: 'Cotação encerrada', type: 'error' }
    : propostaEnviada
      ? { label: 'Proposta enviada', type: 'success' }
      : { label: 'Aguardando sua proposta', type: 'warning' }

  const urgente = dias !== null && dias >= 0 && dias <= 2

  return (
    <section className="sp-header-card" aria-labelledby="sp-intro-title">
      <div className="sp-header-card__top">
        <div className="sp-header-card__title-group">
          <span className="sp-header-card__eyebrow">
            PORTAL DO FORNECEDOR • {String(cotacaoInfo.cotacaoNumero ?? '').toUpperCase().startsWith('COT') ? `COTAÇÃO ${cotacaoInfo.cotacaoNumero}` : `COTAÇÃO Nº ${cotacaoInfo.cotacaoNumero}`}
          </span>
          <h1 id="sp-intro-title" className="sp-header-card__title">
            {cotacaoInfo.empresaNome || 'Empresa Compradora'}
          </h1>
        </div>
        <StatusPill label={status.label} type={status.type} className="sp-header-card__status" />
      </div>

      <div className="sp-header-card__grid">
        <div className="sp-header-card__meta-item">
          <span className="sp-header-card__meta-label">Fornecedor Convidado</span>
          <span className="sp-header-card__meta-value">{cotacaoInfo.fornecedorNome}</span>
          {cotacaoInfo.fornecedorDocumento && (
            <span className="sp-header-card__meta-sub">
              {cotacaoInfo.fornecedorTipoDocumento === 'cpf' ? 'CPF' : 'CNPJ'}: {cotacaoInfo.fornecedorDocumento}
            </span>
          )}
        </div>

        <div className="sp-header-card__meta-item">
          <span className="sp-header-card__meta-label">Prazo para Resposta</span>
          <div className="sp-header-card__deadline-row">
            <span className={`sp-header-card__meta-value ${urgente ? 'is-urgent' : ''}`}>
              {cotacaoInfo.dataEncerramento || 'Data não informada'}
            </span>
            {dias !== null && (
              <span className={`sp-header-card__days-pill ${urgente ? 'is-urgent' : ''}`}>
                {textoPrazo(dias)}
              </span>
            )}
          </div>
        </div>

        <div className="sp-header-card__meta-item">
          <span className="sp-header-card__meta-label">Total de Itens</span>
          <span className="sp-header-card__meta-value sp-num">
            {totalItens} {totalItens === 1 ? 'item solicitado' : 'itens solicitados'}
          </span>
        </div>
      </div>

      {cotacaoInfo.observacao && (
        <div className="sp-header-card__instruction">
          <div className="sp-header-card__instruction-header">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <span>Instruções do Comprador</span>
          </div>
          <p className="sp-header-card__instruction-text">{cotacaoInfo.observacao}</p>
        </div>
      )}
    </section>
  )
}

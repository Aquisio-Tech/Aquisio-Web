import StatusPill, { type StatusPillType } from '../../../../components/StatusPill'
import { diasAte, formatBRL, textoPrazo } from '../proposta'
import type { CotacaoInfo } from '../types'

interface CabecalhoCotacaoProps {
  cotacaoInfo: CotacaoInfo
  propostaEnviada: boolean
  encerrada: boolean
  totalItens: number
}

export default function CabecalhoCotacao({ cotacaoInfo, propostaEnviada, encerrada, totalItens }: CabecalhoCotacaoProps) {
  const dias = diasAte(cotacaoInfo.dataEncerramento)
  const diasLink = diasAte(cotacaoInfo.tokenExpiraEm)
  const numEnvios = cotacaoInfo.numeroEnvios ?? 0

  const status: { label: string; type: StatusPillType } = encerrada
    ? { label: 'Cotação encerrada', type: 'error' }
    : propostaEnviada
      ? {
          label: cotacaoInfo.dataEncerramento
            ? `Enviada (Envio #${Math.max(1, numEnvios)}) • atualizável até ${cotacaoInfo.dataEncerramento}`
            : `Proposta enviada (Envio #${Math.max(1, numEnvios)})`,
          type: 'success',
        }
      : { label: 'Aguardando envio da proposta', type: 'warning' }

  const urgente = dias !== null && dias >= 0 && dias <= 2
  const emRenegociacao = numEnvios > 1 || (!propostaEnviada && numEnvios >= 1)
  const historico = cotacaoInfo.historicoEnvios ?? []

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
          <span className="sp-header-card__meta-label">Prazo da Cotação</span>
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
          {cotacaoInfo.tokenExpiraEm && (
            <span className="sp-header-card__meta-sub">
              Validade do link: {cotacaoInfo.tokenExpiraEm}
              {diasLink !== null && diasLink >= 0 ? ` (${diasLink === 0 ? 'expira hoje' : `${diasLink}d restantes`})` : ''}
            </span>
          )}
        </div>

        <div className="sp-header-card__meta-item">
          <span className="sp-header-card__meta-label">Total de Itens & Situação</span>
          <span className="sp-header-card__meta-value sp-num">
            {totalItens} {totalItens === 1 ? 'item solicitado' : 'itens solicitados'}
          </span>
          <span className="sp-header-card__meta-sub">
            {propostaEnviada
              ? 'Você pode revisar valores e reenviar enquanto o prazo estiver aberto.'
              : 'Preencha os itens disponíveis para transmitir sua proposta.'}
          </span>
        </div>
      </div>

      {emRenegociacao && (
        <div
          role="status"
          style={{
            marginTop: '12px',
            padding: '10px 14px',
            borderRadius: '6px',
            border: '1px solid #bfdbfe',
            background: '#eff6ff',
            color: '#1e3a8a',
            fontSize: '13px',
            lineHeight: 1.45,
          }}
        >
          <strong>Revisão / Renegociação registrada:</strong> Esta cotação já possui {numEnvios} envio(s) arquivado(s). Caso o comprador tenha solicitado ajustes comerciais, atualize os campos desejados e transmita um novo envio.
        </div>
      )}

      {historico.length > 0 && (
        <div
          style={{
            marginTop: '12px',
            padding: '10px 14px',
            borderRadius: '6px',
            border: '1px solid #e2e8f0',
            background: '#f8fafc',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#475569', marginBottom: '6px' }}>
            Histórico de Envios Arquivados
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {historico.map((h) => (
              <span
                key={h.numeroEnvio}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 10px',
                  borderRadius: '4px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  fontSize: '12px',
                  color: '#0f172a',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <strong>Envio #{h.numeroEnvio}</strong>
                <span style={{ color: '#64748b' }}>• {h.dataArquivamento || 'Data registrada'}</span>
                <span style={{ color: '#64748b' }}>• {h.itensCotados} item(ns)</span>
                <span style={{ fontWeight: 600, color: '#1e40af' }}>{formatBRL(h.valorTotal)}</span>
              </span>
            ))}
          </div>
        </div>
      )}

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

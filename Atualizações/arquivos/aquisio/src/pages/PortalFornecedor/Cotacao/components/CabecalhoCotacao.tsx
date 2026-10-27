import StatusPill, { type StatusPillType } from '../../../../components/StatusPill'
import { diasAte, textoPrazo } from '../proposta'
import type { CotacaoInfo } from '../types'

interface CabecalhoCotacaoProps {
  cotacaoInfo: CotacaoInfo
  propostaEnviada: boolean
  encerrada: boolean
  totalItens: number
}

/**
 * Abertura da página: quem está pedindo, para quem, até quando e o que o comprador
 * pediu de especial. Sem caixas cinzas aninhadas nem estilos inline.
 */
export default function CabecalhoCotacao({ cotacaoInfo, propostaEnviada, encerrada, totalItens }: CabecalhoCotacaoProps) {
  const dias = diasAte(cotacaoInfo.dataEncerramento)
  const status: { label: string; type: StatusPillType } = encerrada
    ? { label: 'Cotação encerrada', type: 'error' }
    : propostaEnviada
      ? { label: 'Proposta enviada', type: 'success' }
      : { label: 'Aguardando sua proposta', type: 'warning' }

  const urgente = dias !== null && dias >= 0 && dias <= 2

  return (
    <section className="sp-intro" aria-labelledby="sp-intro-title">
      <div className="sp-intro__top">
        <div>
          <p className="sp-intro__from">
            Pedido de proposta de <strong>{cotacaoInfo.empresaNome || 'empresa compradora'}</strong>
          </p>
          <h1 id="sp-intro-title" className="sp-intro__title">
            Cotação <span className="sp-num">{cotacaoInfo.cotacaoNumero}</span>
          </h1>
        </div>
        <StatusPill label={status.label} type={status.type} className="sp-intro__status" />
      </div>

      <dl className="sp-intro__meta">
        <div>
          <dt>Fornecedor convidado</dt>
          <dd>
            {cotacaoInfo.fornecedorNome}
            {cotacaoInfo.fornecedorDocumento && (
              <span className="sp-intro__doc sp-num">
                {cotacaoInfo.fornecedorTipoDocumento === 'cpf' ? 'CPF' : 'CNPJ'} {cotacaoInfo.fornecedorDocumento}
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt>Responder até</dt>
          <dd className={urgente ? 'sp-intro__deadline is-urgent' : 'sp-intro__deadline'}>
            <span className="sp-num">{cotacaoInfo.dataEncerramento || 'Data não informada'}</span>
            {dias !== null && <span className="sp-intro__days">{textoPrazo(dias)}</span>}
          </dd>
        </div>
        <div>
          <dt>Itens pedidos</dt>
          <dd className="sp-num">{totalItens}</dd>
        </div>
      </dl>

      {cotacaoInfo.observacao && (
        <blockquote className="sp-intro__note">
          <span className="sp-intro__note-label">Instruções do comprador</span>
          <p>{cotacaoInfo.observacao}</p>
        </blockquote>
      )}
    </section>
  )
}

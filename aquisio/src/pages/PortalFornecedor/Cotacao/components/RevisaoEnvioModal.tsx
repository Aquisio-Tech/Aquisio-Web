import Modal from '../../../../components/Modal'
import { formatBRL, formatDataBR, itemVazio } from '../proposta'
import type { DadosGeraisPropostaForm, PropostaItem, TotaisCalculados } from '../types'

interface RevisaoEnvioModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirmar: () => void
  enviando: boolean
  erroEnvio: string | null
  itens: PropostaItem[]
  totais: TotaisCalculados
  form: DadosGeraisPropostaForm
  dataEncerramento?: string
  jaEnviada: boolean
}

const FRETE: Record<string, string> = {
  cif: 'CIF, por conta do fornecedor',
  fob: 'FOB, por conta do comprador',
  terceiros: 'Por conta de terceiros',
  sem_frete: 'Sem frete, retirada no local',
}

/** Última conferência antes do envio: o que vai, o que fica de fora e quanto dá. */
export default function RevisaoEnvioModal({
  isOpen,
  onClose,
  onConfirmar,
  enviando,
  erroEnvio,
  itens,
  totais,
  form,
  dataEncerramento,
  jaEnviada,
}: RevisaoEnvioModalProps) {
  const cotados = itens.filter((i) => i.disponivel && !itemVazio(i))
  const fora = itens.filter((i) => !i.disponivel || itemVazio(i))

  return (
    <Modal
      isOpen={isOpen}
      onClose={enviando ? () => {} : onClose}
      title={jaEnviada ? 'Enviar nova versão da proposta' : 'Enviar proposta'}
      width="560px"
      className="sp-review-modal"
      primaryLabel={jaEnviada ? 'Enviar nova versão' : 'Enviar proposta'}
      onPrimary={onConfirmar}
      secondaryLabel="Voltar e editar"
      onSecondary={onClose}
      isLoading={enviando}
    >
      <div className="sp-review">
        <dl className="sp-review__list">
          <div>
            <dt>Itens com preço</dt>
            <dd className="sp-num">{cotados.length}</dd>
          </div>
          {fora.length > 0 && (
            <div>
              <dt>Não cotados</dt>
              <dd>{fora.map((i) => i.produtoNome).join('; ')}</dd>
            </div>
          )}
          <div>
            <dt>Frete</dt>
            <dd>{FRETE[form.modalidadeFrete] ?? form.modalidadeFrete}</dd>
          </div>
          {form.transportadoraNome && form.modalidadeFrete !== 'sem_frete' && (
            <div>
              <dt>Transportadora</dt>
              <dd>{form.transportadoraNome}</dd>
            </div>
          )}
          <div>
            <dt>Válida até</dt>
            <dd className="sp-num">{formatDataBR(form.validadeProposta)}</dd>
          </div>
          <div>
            <dt>Tributos</dt>
            <dd>{form.formaDestaque === 'inclusos' ? 'ICMS, PIS e COFINS inclusos; IPI somado' : 'Todos somados ao preço'}</dd>
          </div>
          <div className="sp-review__total">
            <dt>Total da proposta</dt>
            <dd className="sp-num">{formatBRL(totais.totalGeral)}</dd>
          </div>
        </dl>

        <p className="sp-review__note">
          {dataEncerramento
            ? `Você pode alterar a proposta até ${dataEncerramento}. O comprador sempre recebe a versão mais recente, e as anteriores ficam no histórico.`
            : 'Você pode alterar a proposta enquanto a cotação estiver aberta. O comprador sempre recebe a versão mais recente.'}
        </p>

        {erroEnvio && (
          <div className="sp-alert sp-alert--error" role="alert">
            <strong>A proposta não foi enviada.</strong> {erroEnvio}
          </div>
        )}
      </div>
    </Modal>
  )
}

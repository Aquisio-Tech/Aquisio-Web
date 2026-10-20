import IconeCondPagamento from '../../../../assets/iconeCondPagamento.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import type { CondicaoPagamentoView as CondicaoPagamento } from '../../../../services/viewMappers'

interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  condicao: CondicaoPagamento | null
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, condicao, onShowHistory }: VisualizacaoModalProps) {
  if (!isOpen || !condicao) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeCondPagamento}
      title={`Visualização de Condição de Pagamento - ${condicao.codigo}`}
      onHistory={onShowHistory}
      secondaryLabel="Fechar"
      onSecondary={onClose}
      width="680px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection title="1. Dados da Condição de Pagamento" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
            <FormField label="Código" value={condicao.codigo} onChange={() => {}} disabled />
            <FormField label="Status" value={condicao.status} onChange={() => {}} disabled />
            <FormField label="Descrição" value={condicao.descricao} onChange={() => {}} disabled />
            <FormField label="Quantidade de Parcelas" value={condicao.qtdParcelas} onChange={() => {}} disabled />
            <FormField label="Dias das Parcelas" value={condicao.diasParcelas} onChange={() => {}} disabled />
          </div>
        </AccordionSection>
      </div>
    </Modal>
  )
}

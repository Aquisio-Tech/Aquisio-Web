import IconeUnidade from '../../../../assets/iconeUniMedida.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import type { UnidadeMedidaView as UnidadeMedida } from '../../../../services/viewMappers'

interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  unidade: UnidadeMedida | null
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, unidade, onShowHistory }: VisualizacaoModalProps) {
  if (!isOpen || !unidade) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeUnidade}
      title={`Visualização de Unidade de Medida - ${unidade.codigo}`}
      onHistory={onShowHistory}
      secondaryLabel="Fechar"
      onSecondary={onClose}
      width="680px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection title="1. Dados da Unidade de Medida" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
            <FormField label="Código" value={unidade.codigo} onChange={() => {}} disabled />
            <FormField label="Status" value={unidade.status} onChange={() => {}} disabled />
            <FormField label="Sigla" value={unidade.sigla} onChange={() => {}} disabled />
            <FormField label="Descrição" value={unidade.descricao} onChange={() => {}} disabled />
          </div>
        </AccordionSection>
      </div>
    </Modal>
  )
}

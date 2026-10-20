import IconeDepartamentos from '../../../../assets/iconeDepartamentos.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import type { DepartamentoView as Departamento } from '../../../../services/viewMappers'

interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  departamento: Departamento | null
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, departamento, onShowHistory }: VisualizacaoModalProps) {
  if (!isOpen || !departamento) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeDepartamentos}
      title={`Visualização de Departamento - ${departamento.codigo}`}
      onHistory={onShowHistory}
      secondaryLabel="Fechar"
      onSecondary={onClose}
      width="680px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection title="1. Dados do Departamento" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
            <FormField label="Código" value={departamento.codigo} onChange={() => {}} disabled />
            <FormField label="Status" value={departamento.status} onChange={() => {}} disabled />
            <FormField label="Nome do Departamento" value={departamento.nome} onChange={() => {}} disabled />
            <FormField label="Gerente Responsável" value={departamento.gerenteResponsavel} onChange={() => {}} disabled />
          </div>
        </AccordionSection>
      </div>
    </Modal>
  )
}

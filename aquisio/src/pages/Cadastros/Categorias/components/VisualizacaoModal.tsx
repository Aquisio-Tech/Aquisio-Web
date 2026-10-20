import IconeCategorias from '../../../../assets/iconeCategorias.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import type { CategoriaView as Categoria } from '../../../../services/viewMappers'

interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  categoria: Categoria | null
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, categoria, onShowHistory }: VisualizacaoModalProps) {
  if (!isOpen || !categoria) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeCategorias}
      title={`Visualização de Categoria - ${categoria.codigo}`}
      onHistory={onShowHistory}
      secondaryLabel="Fechar"
      onSecondary={onClose}
      width="680px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection title="1. Dados da Categoria" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
            <FormField label="Código" value={categoria.codigo} onChange={() => {}} disabled />
            <FormField label="Status" value={categoria.status} onChange={() => {}} disabled />
            <FormField label="Nome" value={categoria.nome} onChange={() => {}} disabled />
            <FormField label="Qtd Produtos Vinculados" value={categoria.produtosVinculados} onChange={() => {}} disabled />
          </div>
        </AccordionSection>
      </div>
    </Modal>
  )
}

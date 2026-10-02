import { useState } from 'react'
import toast from 'react-hot-toast'
import IconeUnidade from '../../../../assets/iconeUniMedida.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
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
        icon={IconeUnidade} title="Visualizar Unidade de Medida"
        onHistory={onShowHistory}
        secondaryLabel="Fechar" onSecondary={onClose}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código" value={unidade.codigo} onChange={() => {}} disabled />
          <FormField label="Status" value={unidade.status} onChange={() => {}} disabled />
          <FormField label="Sigla" value={unidade.sigla} onChange={() => {}} disabled />
                    <FormField label="Descrição" value={unidade.descricao} onChange={() => {}} disabled />
        </div>
      </Modal>
  )
}

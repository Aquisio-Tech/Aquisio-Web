import { useState } from 'react'
import toast from 'react-hot-toast'
import IconeDepartamentos from '../../../../assets/iconeDepartamentos.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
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
        icon={IconeDepartamentos} title="Visualizar Departamento"
        onHistory={onShowHistory}
        secondaryLabel="Fechar" onSecondary={onClose}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código" value={departamento.codigo} onChange={() => {}} disabled />
          <FormField label="Status" value={departamento.status} onChange={() => {}} disabled />
                    <FormField label="Nome" value={departamento.nome} onChange={() => {}} disabled />
          <FormField label="Gerente Responsável" value={departamento.gerenteResponsavel} onChange={() => {}} disabled />
        </div>
      </Modal>
  )
}

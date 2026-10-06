import { useState } from 'react'
import toast from 'react-hot-toast'
import IconeCategorias from '../../../../assets/iconeCategorias.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import ConfirmDialog from '../../../../components/ConfirmDialog'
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
        icon={IconeCategorias} title="Visualizar Categoria"
        onHistory={onShowHistory}
        secondaryLabel="Fechar" onSecondary={onClose}
      >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <FormField label="Código" value={categoria.codigo} onChange={() => {}} disabled />
          <FormField label="Status" value={categoria.status} onChange={() => {}} disabled />
                <FormField label="Nome" value={categoria.nome} onChange={() => {}} disabled />
        <FormField label="Qtd Produtos Vinculados" value={categoria.produtosVinculados} onChange={() => {}} disabled />
      </div>
      </Modal>
  )
}

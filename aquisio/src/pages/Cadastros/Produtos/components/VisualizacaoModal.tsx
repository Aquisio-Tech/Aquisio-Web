import { useState } from 'react'
import toast from 'react-hot-toast'
import IconeProdutos from '../../../../assets/iconeProdutos.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import type { ProdutoView as Produto } from '../../../../services/viewMappers'

interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  produto: Produto | null
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, produto, onShowHistory }: VisualizacaoModalProps) {
    
  if (!isOpen || !produto) return null



  return (
    <Modal
        isOpen={isOpen}
        onClose={onClose}
        icon={IconeProdutos} title="Visualizar Produto/Serviço"
        onHistory={onShowHistory}
        secondaryLabel="Fechar" onSecondary={onClose}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código" value={produto.codigo} onChange={() => {}} disabled />
          <FormField label="Status" value={produto.status} onChange={() => {}} disabled />
                    <FormField label="Descrição" value={produto.descricao} onChange={() => {}} disabled />
          <FormField label="Categoria" value={produto.categoria} onChange={() => {}} disabled />
          <FormField label="Unidade" value={produto.unidade} onChange={() => {}} disabled />
          <FormField label="NCM" value={produto.ncm} onChange={() => {}} disabled />
          <FormField label="Preço Estimado" value={produto.precoEstimado || 'R$ 0,00'} onChange={() => {}} disabled />
        </div>
      </Modal>
  )
}

import { useState } from 'react'
import toast from 'react-hot-toast'
import IconeCondPagamento from '../../../../assets/iconeCondPagamento.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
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
        icon={IconeCondPagamento} title="Visualizar Condição de Pagamento"
        onHistory={onShowHistory}
        secondaryLabel="Fechar" onSecondary={onClose}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código" value={condicao.codigo} onChange={() => {}} disabled />
          <FormField label="Status" value={condicao.status} onChange={() => {}} disabled />
                    <FormField label="Descrição" value={condicao.descricao} onChange={() => {}} disabled />
          <FormField label="Qtd Parcelas" value={condicao.qtdParcelas} onChange={() => {}} disabled />
          <FormField label="Dias Parcelas" value={condicao.diasParcelas} onChange={() => {}} disabled />
        </div>
      </Modal>
  )
}

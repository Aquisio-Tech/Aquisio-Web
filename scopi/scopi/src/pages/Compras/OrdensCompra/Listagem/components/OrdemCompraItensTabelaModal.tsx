import React, { useState } from 'react'
import Modal from '../../../../../components/Modal'
import DataTable, { DataTableRow } from '../../../../../components/DataTable'
import OrdemCompraItemModal from './OrdemCompraItemModal'
import IconeOrdensCompra from '../../../../../assets/iconeOrdensCompra.svg'
import IconeDownload from '../../../../../assets/iconeDownload.svg'
import IconeInserir from '../../../../../assets/iconeInserir.svg'

interface Props {
  isOpen: boolean
  onClose: () => void
  itens: any[]
  onSaveItem: (items: any[]) => void
  onOpenLookup: (entity: string, onSelect: (id: string, display: string) => void) => void
}

export default function OrdemCompraItensTabelaModal({ isOpen, onClose, itens, onSaveItem, onOpenLookup }: Props) {
  const [itemModalOpen, setItemModalOpen] = useState(false)

  if (!isOpen) return null

  const handleLancar = () => {
    setItemModalOpen(true)
  }

  const handleSaveBulk = (updatedItems: any[]) => {
    onSaveItem(updatedItems)
    setItemModalOpen(false)
  }

  const tableHeaders = [
    'Nº Item',
    'Produto',
    'Qtd',
    'V. Unit.',
    'Subtotal',
    'Status'
  ]

  const tableRows: DataTableRow[] = itens.map((item, idx) => {
    const sub = (Number(item.quantidade || 0) * Number(item.precoUnitario || 0)).toFixed(2)
    return {
      id: item.id || String(idx),
      cells: [
        String(idx + 1),
        item.produtoNome || '—',
        item.quantidade || '—',
        item.precoUnitario ? `R$ ${Number(item.precoUnitario).toFixed(2)}` : '—',
        `R$ ${sub}`,
        {
          type: 'status',
          label: item.status || 'Pendente',
          variant: item.status === 'Atendido' ? 'success' : (item.status === 'Cancelado' ? 'danger' : 'warning')
        }
      ]
    }
  })

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Itens da Ordem de Compra"
        icon={IconeOrdensCompra}
        width="950px"
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
            <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={onClose}>Fechar</button>
          </div>
        }
      >
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <button type="button" className="btn-primary" onClick={handleLancar} style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <img src={IconeInserir} alt="" style={{ width: '16px', filter: 'brightness(0) invert(1)' }} />
            Gerenciar Itens (Lote)
          </button>
          <button type="button" className="btn-secondary" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <img src={IconeDownload} alt="" style={{ width: '16px' }} />
            Exportar
          </button>
        </div>

        {itens.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', background: '#f1f5f9', borderRadius: '8px' }}>
            Nenhum item adicionado.
          </div>
        ) : (
          <DataTable
            headers={tableHeaders}
            rows={tableRows}
          />
        )}
      </Modal>

      <OrdemCompraItemModal
        isOpen={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        onSave={handleSaveBulk}
        itens={itens}
        onOpenLookup={onOpenLookup}
      />
    </>
  )
}

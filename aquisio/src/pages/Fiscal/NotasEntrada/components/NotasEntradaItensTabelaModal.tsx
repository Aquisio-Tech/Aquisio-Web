import React, { useState } from 'react'
import Modal from '../../../../components/Modal'
import DataTable, { DataTableRow } from '../../../../components/DataTable'
import NotaEntradaItemModal from './NotaEntradaItemModal'
import IconeNotas from '../../../../assets/iconeNotas.svg'
import IconeDownload from '../../../../assets/iconeDownload.svg'
import IconeInserir from '../../../../assets/iconeInserir.svg'

interface Props {
  isOpen: boolean
  onClose: () => void
  itens: any[]
  onSaveItem: (items: any[]) => void
  onOpenLookup: (entity: string, onSelect: (id: string, display: string) => void) => void
}

export default function NotasEntradaItensTabelaModal({ isOpen, onClose, itens, onSaveItem, onOpenLookup }: Props) {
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
    'Produto (XML)',
    'Qtd',
    'V. Unit.',
    'ICMS %',
    'IPI %',
    'OC Vinculada',
    'Item da OC',
    'Status'
  ]

  const tableRows: DataTableRow[] = itens.map((item, idx) => ({
    id: item.id || String(idx),
    cells: [
      item.numeroItemXml || String(idx + 1),
      item.produtoXml || '—',
      item.quantidadeXml || '—',
      item.valorUnitarioXml ? `R$ ${Number(item.valorUnitarioXml).toFixed(2)}` : '—',
      item.icms || '—',
      item.ipi || '—',
      item.ocVinculada || '—',
      item.itemOcVinculado || '—',
      {
        type: 'status',
        label: item.status || 'Não Lançado',
        variant: item.status === 'Lançado' ? 'success' : 'danger'
      }
    ]
  }))

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Itens da Nota Fiscal"
        icon={IconeNotas}
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
            <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={onClose}>Fechar</button>
          </div>
        }
        width="950px"
      >
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <button type="button" className="btn-primary" onClick={handleLancar} style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <img src={IconeInserir} alt="" style={{ width: '16px', filter: 'brightness(0) invert(1)' }} />
            Lançar
          </button>
          <button type="button" className="btn-secondary" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <img src={IconeDownload} alt="" style={{ width: '16px' }} />
            Exportar
          </button>
        </div>

        {itens.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', background: '#f1f5f9', borderRadius: '8px' }}>
            Nenhum item importado.
          </div>
        ) : (
          <DataTable
            headers={tableHeaders}
            rows={tableRows}
          />
        )}
      </Modal>

      <NotaEntradaItemModal
        isOpen={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        onSave={handleSaveBulk}
        itens={itens}
        onOpenLookup={onOpenLookup}
      />
    </>
  )
}

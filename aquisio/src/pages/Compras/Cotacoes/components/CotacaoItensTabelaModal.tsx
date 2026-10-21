import React, { useState } from 'react'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import DataTable, { DataTableRow } from '../../../../components/DataTable'
import HistoryModal from '../../../../components/HistoryModal'
import CotacaoItemModal from './CotacaoItemModal'
import CotacaoItemFormModal, { CotacaoItemData } from './CotacaoItemFormModal'
import ImportarItensSolicitacaoModal from './ImportarItensSolicitacaoModal'
import IconeCotacoes from '../../../../assets/iconeCotacoes.svg'
import IconeDownload from '../../../../assets/iconeDownload.svg'
import IconeInserir from '../../../../assets/iconeInserir.svg'

interface Props {
  isOpen: boolean
  onClose: () => void
  cotacao?: any
  itens: any[]
  onSaveItem: (items: any[]) => Promise<void> | void
  onOpenLookup: (entity: string, onSelect: (id: string, display: string) => void) => void
  onHistory?: () => void
}

export default function CotacaoItensTabelaModal({
  isOpen,
  onClose,
  cotacao,
  itens,
  onSaveItem,
  onOpenLookup,
  onHistory,
}: Props) {
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [bulkModalOpen, setBulkModalOpen] = useState(false)
  const [singleModalOpen, setSingleModalOpen] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [editingItem, setEditingItem] = useState<CotacaoItemData | null>(null)
  const [itemHistoryOpen, setItemHistoryOpen] = useState(false)
  const [selectedItemHistory, setSelectedItemHistory] = useState<{ id: string; nome: string } | null>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<{ item: any; index: number } | null>(null)

  if (!isOpen) return null

  const handleOpenNewItem = () => {
    setEditingIndex(null)
    setEditingItem(null)
    setSingleModalOpen(true)
  }

  const handleEditRow = (item: any, idx: number) => {
    setEditingIndex(idx)
    setEditingItem(item)
    setSingleModalOpen(true)
  }

  const handleDeleteRow = (idx: number) => {
    const updated = [...itens]
    updated.splice(idx, 1)
    onSaveItem(updated)
  }

  const handleSaveSingleItem = (savedItem: CotacaoItemData) => {
    const updated = [...itens]
    if (editingIndex !== null && editingIndex >= 0) {
      updated[editingIndex] = savedItem
    } else {
      updated.push(savedItem)
    }
    onSaveItem(updated)
    setSingleModalOpen(false)
  }

  const handleSaveBulk = (updatedItems: any[]) => {
    onSaveItem(updatedItems)
    setBulkModalOpen(false)
  }

  const handleImportItems = async (importedItems: any[]) => {
    const updated = [...itens, ...importedItems]
    await onSaveItem(updated)
  }

  // Calculate totals
  const totalQuantidade = itens.reduce((acc, item) => {
    return acc + (parseFloat(String(item.quantidade_solicitada || item.quantidade || 0)) || 0)
  }, 0)

  const tableHeaders = [
    'Nº Item',
    'Código',
    'Produto',
    'Solicitação Origem',
    'Qtd em Cotação',
    'Condição Sugerida',
    'Prazo Sugerido',
    'Status',
    'Ações',
  ]

  const tableRows: DataTableRow[] = itens.map((item, idx) => ({
    id: item.id || String(idx),
    cells: [
      String(idx + 1),
      item.produto_codigo || item.codigo || '—',
      item.produtoNome || item.produto_nome || item.nome || '—',
      item.solicitacaoOrigem || item.origem || (item.solicitacao_numero ? `SOL-${item.solicitacao_numero}` : 'Manual'),
      `${item.quantidade_solicitada || item.quantidade || 1} ${item.unidade_sigla || item.unidade || 'UN'}`,
      item.condicao_pagamento_sugerida_label || item.condicaoPagamentoLabel || '—',
      item.prazo_entrega_sugerido ? `${item.prazo_entrega_sugerido} dias` : '—',
      {
        type: 'status',
        label: item.status || 'Ativo',
        variant: item.status === 'Cancelado' ? 'danger' : 'success',
      },
      (
        <div key={`actions-${idx}`} style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '4px 8px', fontSize: '12px', height: '28px', cursor: 'pointer' }}
            onClick={(e) => {
              e.stopPropagation()
              handleEditRow(item, idx)
            }}
            title="Editar este item"
          >
            Editar
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '4px 8px', fontSize: '12px', height: '28px', cursor: 'pointer' }}
            onClick={(e) => {
              e.stopPropagation()
              setSelectedItemHistory({
                id: String(item.id || idx + 1),
                nome: item.produtoNome || item.produto_nome || `Item #${idx + 1}`,
              })
              setItemHistoryOpen(true)
            }}
            title="Histórico deste item"
          >
            Histórico
          </button>
          <button
            type="button"
            className="btn-destructive"
            style={{
              padding: '4px 8px',
              fontSize: '12px',
              height: '28px',
              background: 'var(--color-error-surface, #fee2e2)',
              color: 'var(--color-error, #dc2626)',
              border: '1px solid var(--color-error-border, #fca5a5)',
              borderRadius: 'var(--radius-control, 4px)',
              cursor: 'pointer',
            }}
            onClick={(e) => {
              e.stopPropagation()
              setItemToDelete({ item, index: idx })
              setDeleteConfirmOpen(true)
            }}
            title="Excluir este item"
          >
            Excluir
          </button>
        </div>
      ),
    ],
  }))

  const modalTitle = cotacao?.codigo ? `Itens da Cotação - ${cotacao.codigo}` : 'Itens da Cotação'

  return (
    <>
      <Modal
        isOpen={isOpen && !singleModalOpen && !bulkModalOpen && !importModalOpen}
        onClose={onClose}
        title={modalTitle}
        icon={IconeCotacoes}
        onHistory={onHistory}
        width="1060px"
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
            <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={onClose}>Fechar</button>
          </div>
        }
      >
        {/* KPI Totals Bar */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          padding: '12px 16px',
          marginBottom: '16px',
        }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Total de Linhas</div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>{itens.length} {itens.length === 1 ? 'item' : 'itens'}</div>
          </div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Volume Total em Disputa</div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: '#0284c7' }}>{totalQuantidade} unid.</div>
          </div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Situação do Lote</div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: itens.length > 0 ? '#16a34a' : '#94a3b8' }}>
              {itens.length > 0 ? 'Disponível para Propostas' : 'Aguardando Importação de Itens'}
            </div>
          </div>
        </div>

        {/* Action Header */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setImportModalOpen(true)}
              style={{
                padding: '8px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 600,
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
              }}
            >
              <img src={IconeInserir} alt="" style={{ width: '16px', filter: 'brightness(0) invert(1)' }} />
              + Importar Itens de Solicitações
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleOpenNewItem}
              style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              + Inserir Item Avulso
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setBulkModalOpen(true)}
              style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              Gerenciar Itens (Lote)
            </button>
          </div>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <img src={IconeDownload} alt="" style={{ width: '16px' }} />
            Exportar
          </button>
        </div>

        {itens.length === 0 ? (
          <div style={{ padding: '36px', textAlign: 'center', color: '#64748b', background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '8px', fontSize: '13px' }}>
            Nenhum item em cotação. Clique em <strong>+ Importar Itens de Solicitações</strong> acima para trazer os itens autorizados.
          </div>
        ) : (
          <DataTable
            headers={tableHeaders}
            rows={tableRows}
          />
        )}
      </Modal>

      {/* Import Modal */}
      <ImportarItensSolicitacaoModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={handleImportItems}
      />

      <CotacaoItemFormModal
        isOpen={singleModalOpen}
        onClose={() => setSingleModalOpen(false)}
        onSave={handleSaveSingleItem}
        initialData={editingItem}
        itemIndex={editingIndex}
        onOpenLookup={onOpenLookup}
        onHistory={() => {
          setSelectedItemHistory({
            id: String(editingItem?.id || (editingIndex ?? 0) + 1),
            nome: editingItem?.produtoNome || `Item #${(editingIndex ?? 0) + 1}`,
          })
          setItemHistoryOpen(true)
        }}
      />

      <CotacaoItemModal
        isOpen={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        onSave={handleSaveBulk}
        itens={itens}
        onOpenLookup={onOpenLookup}
      />

      {/* Item History Modal */}
      {itemHistoryOpen && selectedItemHistory && (
        <HistoryModal
          isOpen={itemHistoryOpen}
          onClose={() => { setItemHistoryOpen(false); setSelectedItemHistory(null) }}
          title={`Histórico do Item da Cotação - ${selectedItemHistory.nome}`}
          entity="cotacao_item"
          entityId={selectedItemHistory.id}
        />
      )}

      {/* Delete Item Confirmation with Item Visualizer */}
      <ConfirmDialog
        isOpen={deleteConfirmOpen}
        title="Confirmar Exclusão de Item"
        message="Tem certeza que deseja remover este item da cotação? Esta ação não pode ser desfeita."
        confirmLabel="Excluir Item"
        cancelLabel="Cancelar"
        isDestructive={true}
        onConfirm={() => {
          if (itemToDelete) {
            handleDeleteRow(itemToDelete.index)
          }
          setDeleteConfirmOpen(false)
          setItemToDelete(null)
        }}
        onCancel={() => {
          setDeleteConfirmOpen(false)
          setItemToDelete(null)
        }}
      >
        {itemToDelete && (
          <div style={{
            marginTop: '12px',
            padding: '12px 14px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 'var(--radius-control, 4px)',
            fontSize: '13px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            textAlign: 'left',
          }}>
            <div>
              <span style={{ color: '#64748b', fontWeight: 600 }}>Produto: </span>
              <strong style={{ color: '#0f172a' }}>{itemToDelete.item.produtoNome || itemToDelete.item.produto_nome || '—'}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b', fontWeight: 600 }}>Quantidade: </span>
              <span style={{ color: '#0f172a' }}>{itemToDelete.item.quantidade_solicitada || itemToDelete.item.quantidade || 1} {itemToDelete.item.unidade_sigla || itemToDelete.item.unidade || 'UN'}</span>
            </div>
            {(itemToDelete.item.solicitacaoOrigem || itemToDelete.item.origem) && (
              <div>
                <span style={{ color: '#64748b', fontWeight: 600 }}>Origem: </span>
                <span style={{ color: '#334155' }}>{itemToDelete.item.solicitacaoOrigem || itemToDelete.item.origem}</span>
              </div>
            )}
          </div>
        )}
      </ConfirmDialog>
    </>
  )
}

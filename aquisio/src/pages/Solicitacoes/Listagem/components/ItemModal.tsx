import React, { useState, useEffect } from 'react'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'

interface ItemModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (items: any[]) => void
  itens: any[]
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
}

export default function ItemModal({ isOpen, onClose, onSave, itens, onOpenLookup }: ItemModalProps) {
  const [formList, setFormList] = useState<any[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (isOpen) {
      setFormList(itens.length > 0 ? JSON.parse(JSON.stringify(itens)) : [])
      setError('')
    }
  }, [isOpen, itens])

  if (!isOpen) return null

  const handleSave = () => {
    const filled = formList.filter(i => i.produtoNome || i.produtoId)
    if (filled.some(i => !i.produtoId)) {
      setError('Selecione o produto pela busca (lupa) em todas as linhas.')
      return
    }
    if (filled.some(i => !(Number(String(i.quantidade).replace(',', '.')) > 0))) {
      setError('Informe uma quantidade maior que zero em todas as linhas.')
      return
    }
    setError('')
    onSave(filled)
  }

  const patchItem = (index: number, patch: Record<string, string>) => {
    setFormList(prev => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }

  const addRow = () => {
    setFormList(prev => [...prev, { id: Date.now().toString(), produtoId: '', produtoNome: '', quantidade: '1', observacao: '', status: 'Aberto' }])
  }

  const removeRow = (index: number) => {
    setFormList(prev => prev.filter((_, i) => i !== index))
  }

  const handleClose = () => {
    setFormList(itens.length > 0 ? JSON.parse(JSON.stringify(itens)) : [])
    setError('')
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Edição em Lote - Itens"
      primaryLabel="Confirmar Lote"
      onPrimary={handleSave}
      secondaryLabel="Cancelar"
      onSecondary={handleClose}
      width="950px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection title="1. Itens da Grade em Lote" defaultOpen={true}>
          <div style={{ paddingTop: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
              <button type="button" className="btn-primary" onClick={addRow} style={{ padding: '6px 12px', fontSize: '14px' }}>+ Adicionar Linha</button>
            </div>
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflowX: 'auto', marginBottom: '16px', minHeight: '200px' }}>
              <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
                <thead style={{ background: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
                  <tr>
                    <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '300px' }}>Produto</th>
                    <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '120px' }}>Qtd</th>
                    <th style={{ padding: '12px', fontWeight: 600, color: '#334155' }}>Observação</th>
                    <th style={{ padding: '12px', width: '60px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {formList.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>Nenhuma linha. Adicione uma nova linha.</td>
                    </tr>
                  ) : (
                    formList.map((item, idx) => (
                      <tr key={item.id || idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '12px' }}>
                          <FormField
                            type="lookup"
                            value={item.produtoNome || ''}
                            onChange={(v: string) => patchItem(idx, { produtoNome: v, produtoId: '' })}
                            placeholder="Buscar..."
                            lookupEntity="produtos"
                            onLookup={() => {
                              onOpenLookup('produtos', (id, display) => {
                                patchItem(idx, { produtoId: id, produtoNome: display })
                              })
                            }}
                          />
                        </td>
                        <td style={{ padding: '12px' }}>
                          <FormField
                            type="number"
                            value={item.quantidade || ''}
                            onChange={(v: string) => patchItem(idx, { quantidade: v })}
                          />
                        </td>
                        <td style={{ padding: '12px' }}>
                          <FormField
                            value={item.observacao || ''}
                            onChange={(v: string) => patchItem(idx, { observacao: v })}
                          />
                        </td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>
                          <button type="button" onClick={() => removeRow(idx)} style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>✕</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </AccordionSection>
      </div>
      {error && <div style={{ color: '#ef4444', fontSize: '14px' }}>{error}</div>}
    </Modal>
  )
}

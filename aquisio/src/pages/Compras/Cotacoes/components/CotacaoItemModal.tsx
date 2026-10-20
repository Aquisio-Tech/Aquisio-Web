import React, { useState, useEffect } from 'react'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'

interface CotacaoItemModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (items: any[]) => void
  itens: any[]
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
}

export default function CotacaoItemModal({ isOpen, onClose, onSave, itens, onOpenLookup }: CotacaoItemModalProps) {
  const [formList, setFormList] = useState<any[]>([])

  useEffect(() => {
    if (isOpen) {
      setFormList(itens.length > 0 ? JSON.parse(JSON.stringify(itens)) : []) 
    }
  }, [isOpen, itens])

  if (!isOpen) return null

  const handleSave = () => {
    // Filter out completely empty rows
    const validItems = formList.filter(i => i.produtoNome)
    onSave(validItems)
  }

  const updateItem = (index: number, field: string, value: string) => {
    const newList = [...formList]
    newList[index][field] = value
    setFormList(newList)
  }
  
  const addRow = () => {
    setFormList([...formList, { id: Date.now().toString(), produtoNome: '', solicitacaoOrigem: '', quantidade: '1', status: 'Ativo' }])
  }
  
  const removeRow = (index: number) => {
    const newList = [...formList]
    newList.splice(index, 1)
    setFormList(newList)
  }

  const handleClose = () => {
    setFormList(itens.length > 0 ? JSON.parse(JSON.stringify(itens)) : [])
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
              <table style={{ width: '100%', minWidth: '800px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
                <thead style={{ background: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
                  <tr>
                    <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '250px' }}>Produto</th>
                    <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '250px' }}>Solicitação Origem</th>
                    <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '100px' }}>Qtd</th>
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
                            onChange={(v: string) => updateItem(idx, 'produtoNome', v)}
                            placeholder="Buscar..."
                            lookupEntity="produtos"
                            onLookup={() => {
                              onOpenLookup('produtos', (_id, display) => {
                                updateItem(idx, 'produtoNome', display)
                              })
                            }}
                            onLookupMatch={(_id, display) => updateItem(idx, 'produtoNome', display || item.produtoNome)}
                          />
                        </td>
                        <td style={{ padding: '12px' }}>
                          <FormField
                            type="lookup"
                            value={item.solicitacaoOrigem || ''}
                            onChange={(v: string) => updateItem(idx, 'solicitacaoOrigem', v)}
                            placeholder="Buscar SOL..."
                            lookupEntity="solicitacoes"
                            onLookup={() => {
                              onOpenLookup('solicitacoes', (_id, display) => {
                                updateItem(idx, 'solicitacaoOrigem', display)
                              })
                            }}
                            onLookupMatch={(_id, display) => updateItem(idx, 'solicitacaoOrigem', display || item.solicitacaoOrigem)}
                          />
                        </td>
                        <td style={{ padding: '12px' }}>
                          <FormField
                            type="number"
                            value={item.quantidade || ''}
                            onChange={(v: string) => updateItem(idx, 'quantidade', v)}
                          />
                        </td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>
                          <button onClick={() => removeRow(idx)} style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>✕</button>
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
    </Modal>
  )
}

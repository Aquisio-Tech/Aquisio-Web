import React, { useState, useEffect } from 'react'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'

interface NotaEntradaItemModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (items: any[]) => void
  itens: any[]
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
}

export default function NotaEntradaItemModal({ isOpen, onClose, onSave, itens, onOpenLookup }: NotaEntradaItemModalProps) {
  const [formList, setFormList] = useState<any[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (isOpen) {
      setFormList(JSON.parse(JSON.stringify(itens))) // Deep copy
      setErrors({})
    }
  }, [isOpen, itens])

  if (!isOpen) return null

  const handleSave = () => {
    const err: Record<string, string> = {}
    let hasError = false
    
    // We can require that all items have an OC mapped, or we can just save whatever is filled.
    // Assuming we want to mark them as 'Lançado' only if they have OC, otherwise keep them 'Não Lançado'
    const finalItems = formList.map(item => {
      if (item.ocVinculada && item.itemOcVinculado) {
        return { ...item, status: 'Lançado' }
      }
      return item
    })

    if (hasError) {
      setErrors(err)
      return
    }

    onSave(finalItems)
  }

  const updateItem = (index: number, field: string, value: string) => {
    const newList = [...formList]
    newList[index][field] = value
    
    // Auto clear item OC if OC changes
    if (field === 'ocVinculada') {
      newList[index]['itemOcVinculado'] = ''
    }
    
    setFormList(newList)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Lançamento em Lote (De-Para)"
      primaryLabel="Confirmar Vínculos"
      onPrimary={handleSave}
      secondaryLabel="Cancelar"
      onSecondary={onClose}
      width="950px"
    >
      <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflowX: 'auto', marginBottom: '16px' }}>
        <table style={{ width: '100%', minWidth: '800px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead style={{ background: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
            <tr>
              <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '60px' }}>Nº</th>
              <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '200px' }}>Produto (XML)</th>
              <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '80px' }}>Qtd</th>
              <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '200px' }}>Ordem de Compra</th>
              <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '200px' }}>Item da OC</th>
            </tr>
          </thead>
          <tbody>
            {formList.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>Nenhum item importado.</td>
              </tr>
            ) : (
              formList.map((item, idx) => (
                <tr key={item.id || idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '12px' }}>{item.numeroItemXml || (idx + 1)}</td>
                  <td style={{ padding: '12px' }}>{item.produtoXml}</td>
                  <td style={{ padding: '12px' }}>{item.quantidadeXml}</td>
                  <td style={{ padding: '12px' }}>
                    <FormField
                      type="lookup"
                      value={item.ocVinculada || ''}
                      onChange={(v: string) => updateItem(idx, 'ocVinculada', v)}
                      placeholder="Buscar OC..."
                      lookupEntity="ordens"
                      onLookup={() => {
                        onOpenLookup('ordens', (_id, display) => {
                          updateItem(idx, 'ocVinculada', display)
                        })
                      }}
                      onLookupMatch={(_id, display) => updateItem(idx, 'ocVinculada', display || item.ocVinculada)}
                    />
                  </td>
                  <td style={{ padding: '12px' }}>
                    <FormField
                      type="lookup"
                      value={item.itemOcVinculado || ''}
                      onChange={(v: string) => updateItem(idx, 'itemOcVinculado', v)}
                      placeholder="Buscar Item..."
                      lookupEntity="ordensItens"
                      onLookup={() => {
                        if (!item.ocVinculada) {
                          alert('Selecione a Ordem de Compra primeiro para o item ' + (item.numeroItemXml || (idx + 1)))
                          return
                        }
                        onOpenLookup('ordensItens', (_id, display) => {
                          updateItem(idx, 'itemOcVinculado', display)
                        })
                      }}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}

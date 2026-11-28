import { useState, useEffect } from 'react'
import IconeSolicitacoes from '../../../../assets/iconeSolicitacoes.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import './style.css'
import type { SolicitacaoItemView } from '../../../../services/viewMappers'
import { authService } from '../../../../services/authService'

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string, row?: any) => void) => void
}

const emptyForm = () => ({
  departamentoId: '',
  departamentoNome: '',
  solicitanteId: '',
  solicitanteNome: '',
  data: new Date().toLocaleDateString('pt-BR'),
  justificativa: '',
  status: 'Aberto',
})

export default function CadastroModal({ isOpen, onClose, onSave, onOpenLookup }: CadastroModalProps) {
  const [form, setForm] = useState(emptyForm())
  const [itens, setItens] = useState<SolicitacaoItemView[]>([])
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<{ index: number; item: SolicitacaoItemView } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const canDelegateCreate = authService.getUsuario()?.permissions?.includes('solicitacoes.create.delegated') ?? false

  const handleReset = () => {
    setForm(emptyForm())
    setItens([])
    setDeleteConfirmOpen(false)
    setItemToDelete(null)
    setError('')
    setFieldErrors({})
    setFeedbackOpen(false)
  }

  useEffect(() => {
    if (isOpen) {
      handleReset()
      const user = authService.getUsuario()
      if (user) {
        setForm(prev => ({
          ...prev,
          departamentoId: user.departamento ? String(user.departamento.id) : '',
          departamentoNome: user.departamento?.nome ?? '',
          solicitanteId: String(user.id),
          solicitanteNome: user.nome,
        }))
      }
    }
  }, [isOpen, canDelegateCreate])

  const handleClose = () => {
    handleReset()
    onClose()
  }

  const handleFeedbackClose = () => {
    handleReset()
    onClose()
  }

  if (!isOpen) return null

  const handleAddItem = () => {
    setItens(prev => [
      ...prev,
      {
        id: String(Date.now()),
        produtoId: '',
        produtoNome: '',
        quantidade: '1',
        observacao: '',
        status: 'Aberto',
      },
    ])
  }

  const patchItem = (index: number, patch: Partial<SolicitacaoItemView>) => {
    setItens(prev => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }

  const handleRequestRemoveItem = (index: number, item: SolicitacaoItemView) => {
    setItemToDelete({ index, item })
    setDeleteConfirmOpen(true)
  }

  const handleConfirmRemoveItem = () => {
    if (itemToDelete) {
      setItens(prev => prev.filter((_, i) => i !== itemToDelete.index))
    }
    setDeleteConfirmOpen(false)
    setItemToDelete(null)
  }

  const handleSubmit = async () => {
    const errors: Record<string, string> = {}
    if (!form.departamentoNome) errors.departamentoNome = 'Campo obrigatório'
    else if (!form.departamentoId) errors.departamentoNome = 'Selecione um departamento válido da lista'

    if (!form.solicitanteNome) errors.solicitanteNome = 'Campo obrigatório'
    else if (!form.solicitanteId) errors.solicitanteNome = 'Selecione um solicitante válido da lista'

    if (!form.justificativa.trim()) errors.justificativa = 'Campo obrigatório'

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setLoading(true)
      setError('')

      if (itens.length === 0) {
        throw new Error('Adicione pelo menos um item à solicitação.')
      }

      for (let i = 0; i < itens.length; i++) {
        const item = itens[i]
        if (!item.produtoId) {
          throw new Error(`Linha ${i + 1}: selecione o produto usando o botão de busca.`)
        }
        const qtd = Number(String(item.quantidade).replace(',', '.'))
        if (!(qtd > 0)) {
          throw new Error(`Linha ${i + 1}: informe uma quantidade maior que zero.`)
        }
      }

      await onSave({
        departamentoId: form.departamentoId,
        solicitanteId: form.solicitanteId,
        justificativa: form.justificativa,
        itens,
      })
      setFeedbackOpen(true)
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar solicitação')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Modal
        isOpen={isOpen && !feedbackOpen}
        onClose={handleClose}
        icon={IconeSolicitacoes}
        title="Cadastro de Solicitação de Compra"
        onPrimary={handleSubmit}
        primaryLabel="Cadastrar"
        secondaryLabel="Cancelar"
        onSecondary={handleClose}
        isLoading={loading}
        width="980px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <AccordionSection title="1. Dados Gerais da Solicitação" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Código" value="" placeholder="Gerado automaticamente" onChange={() => {}} disabled />
              <FormField label="Data" value={form.data} onChange={() => {}} disabled />
              <FormField
                label="Departamento"
                required
                error={fieldErrors.departamentoNome}
                type="lookup"
                value={form.departamentoNome}
                onChange={(v) => {
                  setForm(prev => ({ ...prev, departamentoNome: v, departamentoId: '' }))
                  if (fieldErrors.departamentoNome) setFieldErrors(prev => ({ ...prev, departamentoNome: '' }))
                }}
                placeholder="Buscar departamento..."
                lookupEntity="departamentos"
                onLookup={() => {
                  onOpenLookup('departamentos', (id, display) => {
                    setForm(prev => ({ ...prev, departamentoId: id, departamentoNome: display }))
                    if (fieldErrors.departamentoNome) setFieldErrors(prev => ({ ...prev, departamentoNome: '' }))
                  })
                }}
                onLookupMatch={(id, display) => {
                  setForm(prev => ({ ...prev, departamentoId: id, departamentoNome: display || prev.departamentoNome }))
                  if (fieldErrors.departamentoNome) setFieldErrors(prev => ({ ...prev, departamentoNome: '' }))
                }}
                disabled={!canDelegateCreate}
              />
              <FormField
                label="Solicitante"
                required
                error={fieldErrors.solicitanteNome}
                type="lookup"
                value={form.solicitanteNome}
                onChange={(v) => {
                  setForm(prev => ({ ...prev, solicitanteNome: v, solicitanteId: '' }))
                  if (fieldErrors.solicitanteNome) setFieldErrors(prev => ({ ...prev, solicitanteNome: '' }))
                }}
                placeholder="Buscar solicitante..."
                lookupEntity="usuarios"
                onLookup={() => {
                  onOpenLookup('usuarios', (id, display, row) => {
                    const depId = row?.data?.departamento_id ? String(row.data.departamento_id) : ''
                    const depDisplay = row?.data?.departamento_display || row?.data?.departamento || ''
                    setForm(prev => ({
                      ...prev,
                      solicitanteId: id,
                      solicitanteNome: display,
                      ...(depId && !prev.departamentoId ? { departamentoId: depId, departamentoNome: String(depDisplay) } : {}),
                    }))
                    if (fieldErrors.solicitanteNome) setFieldErrors(prev => ({ ...prev, solicitanteNome: '' }))
                  })
                }}
                onLookupMatch={(id, display) => {
                  setForm(prev => ({
                    ...prev,
                    solicitanteId: id,
                    solicitanteNome: display || prev.solicitanteNome,
                  }))
                  if (fieldErrors.solicitanteNome) setFieldErrors(prev => ({ ...prev, solicitanteNome: '' }))
                }}
                disabled={!canDelegateCreate}
              />
            </div>
            <div style={{ marginTop: '16px' }}>
              <FormField
                label="Justificativa"
                required
                 error={fieldErrors.justificativa}
                 type="textarea"
                 value={form.justificativa}
                onChange={(v) => setForm(prev => ({ ...prev, justificativa: v }))}
                placeholder="Motivo da solicitação de compra..."
              />
            </div>
          </AccordionSection>

          <AccordionSection title="2. Itens Solicitados" defaultOpen={true} badge={`${itens.length} item(ns)`}>
            <div style={{ paddingTop: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleAddItem}
                  style={{ padding: '6px 14px', fontSize: '13px' }}
                >
                  + Adicionar Item
                </button>
              </div>

              {itens.length === 0 ? (
                <div style={{ padding: '28px', textAlign: 'center', background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '8px', color: '#64748b', fontSize: '13px' }}>
                  Nenhum item adicionado ainda. Clique em <strong>+ Adicionar Item</strong> acima para incluir produtos.
                </div>
              ) : (
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflowX: 'auto' }}>
                  <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', fontSize: '13px' }}>
                    <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <tr>
                        <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, color: '#334155', width: '42%' }}>Produto *</th>
                        <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, color: '#334155', width: '130px' }}>Qtd *</th>
                        <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, color: '#334155' }}>Observação</th>
                        <th style={{ padding: '10px 12px', textAlign: 'center', width: '50px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {itens.map((item, idx) => (
                        <tr key={item.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '8px 12px' }}>
                            <FormField
                              type="lookup"
                              value={item.produtoNome}
                              placeholder="Buscar produto..."
                              lookupEntity="produtos"
                              onChange={(v) => patchItem(idx, { produtoNome: v, produtoId: '' })}
                              onLookup={() => {
                                onOpenLookup('produtos', (id, display) => {
                                  patchItem(idx, { produtoId: id, produtoNome: display })
                                })
                              }}
                              onLookupMatch={(id, display) => {
                                patchItem(idx, { produtoId: id, produtoNome: display || item.produtoNome })
                              }}
                            />
                          </td>
                          <td style={{ padding: '8px 12px' }}>
                            <FormField
                              type="number"
                              value={item.quantidade}
                              onChange={(v) => patchItem(idx, { quantidade: v })}
                            />
                          </td>
                          <td style={{ padding: '8px 12px' }}>
                            <FormField
                              value={item.observacao}
                              placeholder="Obs (opcional)"
                              onChange={(v) => patchItem(idx, { observacao: v })}
                            />
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleRequestRemoveItem(idx, item)}
                              style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', padding: '4px' }}
                              title="Remover linha"
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </AccordionSection>
        </div>

        {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px', background: '#fef2f2', padding: '10px 14px', borderRadius: '6px' }}>{error}</div>}
      </Modal>

      {/* Delete Item Confirmation with Item Visualizer */}
      <ConfirmDialog
        isOpen={deleteConfirmOpen}
        title="Confirmar Exclusão de Item"
        message="Tem certeza que deseja remover este item da solicitação? Esta ação não pode ser desfeita."
        confirmLabel="Excluir Item"
        cancelLabel="Cancelar"
        isDestructive={true}
        onConfirm={handleConfirmRemoveItem}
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
            textAlign: 'left'
          }}>
            <div>
              <span style={{ color: '#64748b', fontWeight: 600 }}>Produto: </span>
              <strong style={{ color: '#0f172a' }}>{itemToDelete.item.produtoNome || '—'}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b', fontWeight: 600 }}>Quantidade: </span>
              <span style={{ color: '#0f172a' }}>{itemToDelete.item.quantidade || 1}</span>
            </div>
            {itemToDelete.item.observacao && (
              <div>
                <span style={{ color: '#64748b', fontWeight: 600 }}>Observação: </span>
                <span style={{ color: '#334155' }}>{itemToDelete.item.observacao}</span>
              </div>
            )}
          </div>
        )}
      </ConfirmDialog>

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={handleFeedbackClose}
        title="Solicitação Criada com Sucesso!"
        message={`A solicitação com ${itens.length} item(ns) para o departamento "${form.departamentoNome}" foi registrada no sistema.`}
        durationSeconds={4}
      />
    </>
  )
}

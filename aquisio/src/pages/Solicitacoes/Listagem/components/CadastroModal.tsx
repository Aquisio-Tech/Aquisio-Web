import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeSolicitacoes from '../../../../assets/iconeSolicitacoes.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import './style.css'
import type { SolicitacaoItemView } from '../../../../services/viewMappers'

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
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
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (isOpen) {
      setForm(emptyForm())
      setItens([])
      setError('')
      setFieldErrors({})
    }
  }, [isOpen])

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

  const removeItem = (index: number) => {
    setItens(prev => prev.filter((_, i) => i !== index))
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
      toast.success('Solicitação cadastrada com sucesso!')
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar solicitação')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeSolicitacoes}
      title="Nova Solicitação de Compra"
      onPrimary={handleSubmit}
      primaryLabel="Salvar Solicitação"
      secondaryLabel="Cancelar"
      onSecondary={onClose}
      isLoading={loading}
      width="980px"
    >
      <div className="form-section">
        <h3 className="section-title">Dados da Solicitação</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código" value="SOL-GERADO" onChange={() => {}} disabled />
          <FormField label="Data" value={form.data} onChange={() => {}} disabled />
          <FormField
            label="Departamento"
            required
            error={fieldErrors.departamentoNome}
            type="lookup"
            value={form.departamentoNome}
            onChange={(v) => setForm(prev => ({ ...prev, departamentoNome: v, departamentoId: '' }))}
            placeholder="Buscar departamento..."
            lookupEntity="departamentos"
            onLookup={() => {
              onOpenLookup('departamentos', (id, display) => {
                setForm(prev => ({ ...prev, departamentoId: id, departamentoNome: display }))
              })
            }}
            onLookupMatch={(id, display) => {
              setForm(prev => ({ ...prev, departamentoId: id, departamentoNome: display || prev.departamentoNome }))
            }}
          />
          <FormField
            label="Solicitante"
            required
            error={fieldErrors.solicitanteNome}
            type="lookup"
            value={form.solicitanteNome}
            onChange={(v) => setForm(prev => ({ ...prev, solicitanteNome: v, solicitanteId: '' }))}
            placeholder="Buscar solicitante..."
            lookupEntity="usuarios"
            onLookup={() => {
              onOpenLookup('usuarios', (id, display) => {
                setForm(prev => ({ ...prev, solicitanteId: id, solicitanteNome: display }))
              })
            }}
            onLookupMatch={(id, display) => {
              setForm(prev => ({ ...prev, solicitanteId: id, solicitanteNome: display || prev.solicitanteNome }))
            }}
          />
        </div>
        <div style={{ marginTop: '16px' }}>
          <FormField
            label="Justificativa"
            required
            error={fieldErrors.justificativa}
            value={form.justificativa}
            onChange={(v) => setForm(prev => ({ ...prev, justificativa: v }))}
            placeholder="Motivo da solicitação de compra..."
          />
        </div>
      </div>

      <div className="form-section" style={{ marginTop: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div>
            <h3 className="section-title" style={{ margin: 0 }}>Itens da Solicitação</h3>
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              Liste os produtos e quantidades requisitados
            </span>
          </div>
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
                        onClick={() => removeItem(idx)}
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

      {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px', background: '#fef2f2', padding: '10px 14px', borderRadius: '6px' }}>{error}</div>}
    </Modal>
  )
}

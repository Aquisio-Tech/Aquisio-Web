import { useState, useEffect } from 'react'
import IconeCotacoes from '../../../../assets/iconeCotacoes.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import '../../../Solicitacoes/Listagem/components/style.css'

interface FornecedorConvidado {
  id: string
  nome: string
}

interface CotacaoItem {
  id: string
  produtoNome: string
  quantidade: string
}

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onOpenLookupMulti?: (entity: string, selectedItems: { id: string; display: string }[], multiCb: (items: any[]) => void) => void
}

const emptyForm = () => ({
  periodoInicio: '',
  periodoFim: '',
  condicaoPagamentoNome: '',
  observacoes: '',
  status: 'Aberta',
})

export default function CadastroModal({ isOpen, onClose, onSave, onOpenLookup, onOpenLookupMulti }: CadastroModalProps) {
  const [form, setForm] = useState(emptyForm())
  const [itens, setItens] = useState<CotacaoItem[]>([])
  const [fornecedores, setFornecedores] = useState<FornecedorConvidado[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [fornecedorToDelete, setFornecedorToDelete] = useState<FornecedorConvidado | null>(null)

  const handleReset = () => {
    setForm(emptyForm())
    setItens([])
    setFornecedores([])
    setError('')
    setFieldErrors({})
    setFeedbackOpen(false)
    setDeleteConfirmOpen(false)
    setFornecedorToDelete(null)
  }

  useEffect(() => {
    if (isOpen) {
      handleReset()
    }
  }, [isOpen])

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
    setItens([...itens, { id: Date.now().toString(), produtoNome: '', quantidade: '1' }])
  }
  const handleRemoveItem = (id: string) => setItens(itens.filter(i => i.id !== id))

  const handleAddFornecedor = () => {
    if (onOpenLookupMulti) {
      onOpenLookupMulti('fornecedores', fornecedores.map(f => ({ id: f.id, display: f.nome })), (items) => {
        setFornecedores(items.map(i => ({ id: i.id, nome: i.display })))
      })
    } else {
      onOpenLookup('fornecedores', (id, display) => {
        if (!fornecedores.find(f => f.id === id)) {
          setFornecedores([...fornecedores, { id, nome: display }])
        }
      })
    }
  }
  const handleRemoveFornecedor = (id: string) => setFornecedores(fornecedores.filter(f => f.id !== id))

  const handleSubmit = async () => {
    const errors: Record<string, string> = {}
    if (!form.condicaoPagamentoNome) errors.condicaoPagamentoNome = 'Campo obrigatório'
    if (!form.periodoInicio) errors.periodoInicio = 'Campo obrigatório'
    if (!form.periodoFim) errors.periodoFim = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.periodoInicio || !form.periodoFim || !form.condicaoPagamentoNome) {
        throw new Error('Preencha os campos obrigatórios da capa')
      }
      if (fornecedores.length === 0) throw new Error('Convide pelo menos um fornecedor.')

      await onSave({
        codigo: '',
        periodo: `${form.periodoInicio} a ${form.periodoFim}`,
        data_abertura: form.periodoInicio,
        data_encerramento: form.periodoFim,
        fornecedores: fornecedores.map(f => Number(f.id)),
        convidados: String(fornecedores.length),
        respostas: '0',
        vencedor: '—',
        status: form.status,
        observacao: form.observacoes,
      })
      setFeedbackOpen(true)
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Modal
        isOpen={isOpen && !feedbackOpen}
        onClose={handleClose}
        icon={IconeCotacoes}
        title="Nova Cotação"
        onPrimary={handleSubmit}
        primaryLabel="Salvar"
        secondaryLabel="Cancelar"
        onSecondary={handleClose}
        isLoading={loading}
        className="solicitacao-modal"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <AccordionSection title="1. Dados Gerais da Cotação" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Código (Gerado)" value="" onChange={() => {}} disabled />
              <FormField
                label="Condição de Pagamento"
                required
                error={fieldErrors.condicaoPagamentoNome}
                type="lookup"
                value={form.condicaoPagamentoNome}
                onChange={(v) => setForm({ ...form, condicaoPagamentoNome: v })}
                placeholder="Buscar condição..."
                lookupEntity="condicoesPagamento"
                onLookup={() => {
                  onOpenLookup('condicoesPagamento', (_id, display) => {
                    setForm({ ...form, condicaoPagamentoNome: display })
                  })
                }}
                onLookupMatch={(_id, display) => setForm(prev => ({ ...prev, condicaoPagamentoNome: display || prev.condicaoPagamentoNome }))}
              />
              <FormField
                label="Período Início"
                required
                error={fieldErrors.periodoInicio}
                type="date"
                value={form.periodoInicio}
                onChange={v => setForm({ ...form, periodoInicio: v })}
              />
              <FormField
                label="Período Fim"
                required
                error={fieldErrors.periodoFim}
                type="date"
                value={form.periodoFim}
                onChange={v => setForm({ ...form, periodoFim: v })}
              />
            </div>
            <div style={{ marginTop: '16px' }}>
              <FormField
                label="Observações"
                value={form.observacoes}
                onChange={v => setForm({ ...form, observacoes: v })}
                placeholder="Observações da cotação..."
              />
            </div>
          </AccordionSection>

          <AccordionSection title="2. Fornecedores Convidados" defaultOpen={true} badge={`${fornecedores.length} convidado(s)`}>
            <div style={{ paddingTop: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleAddFornecedor}
                  style={{ padding: '6px 14px', fontSize: '13px' }}
                >
                  + Convidar Fornecedor
                </button>
              </div>
              {fornecedores.length === 0 ? (
                <div className="empty-items" style={{ padding: '24px', textAlign: 'center', background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '6px', color: '#64748b', fontSize: '13px' }}>
                  Nenhum fornecedor convidado ainda. Clique em <strong>+ Convidar Fornecedor</strong> para adicionar.
                </div>
              ) : (
                <div className="items-grid" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {fornecedores.map((f) => (
                    <div className="item-row" key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                      <span style={{ fontSize: '13px', color: '#334155', fontWeight: 500 }}>{f.nome}</span>
                      <button
                        type="button"
                        className="btn-remove-item"
                        onClick={() => {
                          setFornecedorToDelete(f)
                          setDeleteConfirmOpen(true)
                        }}
                        style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}
                        title="Remover convidado"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </AccordionSection>
        </div>

        {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
      </Modal>

      {/* Confirmação de Remoção com Visualização */}
      <ConfirmDialog
        isOpen={deleteConfirmOpen}
        title="Confirmar Remoção de Fornecedor"
        message="Tem certeza que deseja remover este fornecedor da cotação?"
        confirmLabel="Remover Fornecedor"
        cancelLabel="Cancelar"
        isDestructive={true}
        onConfirm={() => {
          if (fornecedorToDelete) {
            handleRemoveFornecedor(fornecedorToDelete.id)
          }
          setDeleteConfirmOpen(false)
          setFornecedorToDelete(null)
        }}
        onCancel={() => {
          setDeleteConfirmOpen(false)
          setFornecedorToDelete(null)
        }}
      >
        {fornecedorToDelete && (
          <div style={{
            marginTop: '12px',
            padding: '12px 14px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 'var(--radius-control, 4px)',
            fontSize: '13px',
            textAlign: 'left'
          }}>
            <span style={{ color: '#64748b', fontWeight: 600 }}>Fornecedor: </span>
            <strong style={{ color: '#0f172a' }}>{fornecedorToDelete.nome}</strong>
          </div>
        )}
      </ConfirmDialog>

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={handleFeedbackClose}
        title="Cotação Criada com Sucesso!"
        message={`A Cotação com ${fornecedores.length} fornecedor(es) convidado(s) foi registrada no sistema.`}
        durationSeconds={4}
      />
    </>
  )
}

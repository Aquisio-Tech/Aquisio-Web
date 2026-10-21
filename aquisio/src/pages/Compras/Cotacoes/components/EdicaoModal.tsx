import { useState, useEffect } from 'react'
import IconeCotacoes from '../../../../assets/iconeCotacoes.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import type { CotacaoView as Cotacao } from '../../../../services/viewMappers'
import '../../../Solicitacoes/Listagem/components/style.css'

type CotacaoUpdatePayload = Partial<Omit<Cotacao, 'fornecedores'>> & {
  fornecedores?: number[]
  data_abertura?: string
  data_encerramento?: string
  convidados?: string
  observacao?: string
}

interface FornecedorConvidado {
  id: string
  nome: string
}

interface CotacaoItem {
  id: string
  produtoNome: string
  quantidade: string
}

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  cotacao: Cotacao | null
  onSave: (id: string, data: CotacaoUpdatePayload) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onOpenLookupMulti?: (entity: string, selectedItems: { id: string; display: string }[], multiCb: (items: any[]) => void) => void
  onHistory?: () => void
}

export default function EdicaoModal({ isOpen, onClose, cotacao, onSave, onOpenLookup, onOpenLookupMulti, onHistory }: EdicaoModalProps) {
  const [form, setForm] = useState({
    periodoInicio: '',
    periodoFim: '',
    condicaoPagamentoNome: '',
    observacoes: '',
    status: '',
  })
  
  const [itens, setItens] = useState<CotacaoItem[]>([])
  const [fornecedores, setFornecedores] = useState<FornecedorConvidado[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [fornecedorToDelete, setFornecedorToDelete] = useState<FornecedorConvidado | null>(null)

  const resetToCotacao = () => {
    if (cotacao) {
      const [periodoInicio = '', periodoFim = ''] = (cotacao.periodo || '').split(' – ')
      setForm({
        periodoInicio: periodoInicio.trim(),
        periodoFim: periodoFim.trim(),
        condicaoPagamentoNome: (cotacao as any).condicao_pagamento || '',
        observacoes: (cotacao as any).observacoes || '',
        status: cotacao.status || 'Aberta',
      })
      setItens((cotacao.itens ?? []).map((item, index) => ({
        id: String(item.id ?? index),
        produtoNome: String(item.produto_nome ?? '—'),
        quantidade: String(item.quantidade_solicitada ?? 0),
      })))
      setFornecedores((cotacao.fornecedores ?? []).map((item, index) => ({
        id: String(item.fornecedor_id ?? item.id ?? index),
        nome: String(item.razao_social ?? item.nome_fantasia ?? '—'),
      })))
    } else {
      setForm({
        periodoInicio: '',
        periodoFim: '',
        condicaoPagamentoNome: '',
        observacoes: '',
        status: '',
      })
      setItens([])
      setFornecedores([])
    }
    setError('')
    setFieldErrors({})
    setFeedbackOpen(false)
  }

  useEffect(() => {
    if (isOpen && cotacao) {
      resetToCotacao()
    }
  }, [cotacao, isOpen])

  const handleClose = () => {
    resetToCotacao()
    setDeleteConfirmOpen(false)
    setFornecedorToDelete(null)
    onClose()
  }

  if (!isOpen || !cotacao) return null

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

  const handleSubmit = async (overrideStatus?: string | React.MouseEvent) => {
    const targetStatus = typeof overrideStatus === 'string' ? overrideStatus : form.status
    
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
      
      await onSave(cotacao.id, {
        periodo: `${form.periodoInicio} a ${form.periodoFim}`,
        data_abertura: form.periodoInicio,
        data_encerramento: form.periodoFim,
        fornecedores: fornecedores.map(f => Number(f.id)),
        convidados: String(fornecedores.length),
        status: targetStatus as any,
        observacao: form.observacoes,
      })
      setFeedbackOpen(true)
    } catch (err: any) {
      setError(err.message || 'Erro ao editar')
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
        title={`Editar Cotação - ${cotacao.codigo}`}
        onHistory={onHistory}
        onPrimary={handleSubmit}
        primaryLabel="Salvar Alterações"
        secondaryLabel="Cancelar"
        onSecondary={handleClose}
        isLoading={loading}
        className="solicitacao-modal"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <AccordionSection title="1. Dados Gerais da Cotação" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Código" value={cotacao.codigo} onChange={() => {}} disabled />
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
              <FormField
                label="Status"
                value={form.status}
                disabled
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
                        style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', padding: '4px' }}
                        title="Remover fornecedor"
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

        {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px', background: '#fef2f2', padding: '10px 14px', borderRadius: '6px' }}>{error}</div>}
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
        title="Cotação Atualizada!"
        message={`As alterações na cotação ${cotacao.codigo} foram salvas com sucesso.`}
        onClose={handleClose}
      />
    </>
  )
}

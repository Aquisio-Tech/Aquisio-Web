import { useState, useEffect } from 'react'
import IconeOrdensCompra from '../../../../../assets/iconeOrdensCompra.svg'
import Modal from '../../../../../components/Modal'
import FormField from '../../../../../components/FormField'
import AccordionSection from '../../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../../components/FeedbackModal'
import OrdemCompraItensTabelaModal from './OrdemCompraItensTabelaModal'
import type { OrdemCompraView as OrdemCompra } from '../../../../../services/viewMappers'
import '../../../../Solicitacoes/Listagem/components/style.css'

interface OCItem {
  id: string
  produtoNome: string
  quantidade: string
  valorUnitario: string
  unidade?: string
  precoUnitario?: string
  valorImpostos?: string
  complemento?: string
  [key: string]: any
}

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  ordem: OrdemCompra | null
  onSave: (id: string, data: Record<string, unknown>) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onHistory?: () => void
}

export default function EdicaoModal({ isOpen, onClose, ordem, onSave, onOpenLookup, onHistory }: EdicaoModalProps) {
  const [form, setForm] = useState({
    fornecedorNome: '',
    condicaoPagamentoNome: '30 Dias',
    status: '',
  })

  const [itens, setItens] = useState<OCItem[]>([])
  const [itensModalOpen, setItensModalOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  useEffect(() => {
    if (ordem && isOpen) {
      setItens((ordem.itens ?? []).map((item, index) => ({
        id: String(item.id ?? index),
        produtoNome: String(item.produto_nome ?? (item as any).produtoNome ?? (item as any).nome ?? '—'),
        quantidade: String(item.quantidade ?? 1),
        valorUnitario: String(item.valor_unitario ?? item.preco_unitario ?? (item as any).precoUnitario ?? 0),
        precoUnitario: String(item.preco_unitario ?? (item as any).precoUnitario ?? item.valor_unitario ?? 0),
        valorImpostos: String((item as any).valorImpostos ?? (item as any).impostos ?? 0),
        unidade: String((item as any).unidade ?? 'UN'),
        complemento: String((item as any).complemento ?? ''),
      })))
      setForm({
        fornecedorNome: ordem.fornecedor,
        condicaoPagamentoNome: '',
        status: ordem.status,
      })
      setError('')
      setFieldErrors({})
      setFeedbackOpen(false)
      setItensModalOpen(false)
    }
  }, [ordem, isOpen])

  if (!isOpen || !ordem) return null

  const handleClose = () => {
    if (ordem) {
      setItens((ordem.itens ?? []).map((item, index) => ({
        id: String(item.id ?? index),
        produtoNome: String(item.produto_nome ?? (item as any).produtoNome ?? (item as any).nome ?? '—'),
        quantidade: String(item.quantidade ?? 1),
        valorUnitario: String(item.valor_unitario ?? item.preco_unitario ?? (item as any).precoUnitario ?? 0),
        precoUnitario: String(item.preco_unitario ?? (item as any).precoUnitario ?? item.valor_unitario ?? 0),
        valorImpostos: String((item as any).valorImpostos ?? (item as any).impostos ?? 0),
        unidade: String((item as any).unidade ?? 'UN'),
        complemento: String((item as any).complemento ?? ''),
      })))
      setForm({
        fornecedorNome: ordem.fornecedor,
        condicaoPagamentoNome: '',
        status: ordem.status,
      })
    }
    setError('')
    setFieldErrors({})
    setFeedbackOpen(false)
    setItensModalOpen(false)
    onClose()
  }

  const calcularTotal = () => {
    return itens.reduce((acc, item) => {
      const q = parseFloat(String(item.quantidade)) || 0
      const v = parseFloat(String(item.precoUnitario || item.valorUnitario)) || 0
      return acc + (q * v)
    }, 0)
  }

  const handleSubmit = async () => {
    const errors: Record<string, string> = {}
    if (!form.fornecedorNome) errors.fornecedorNome = 'Campo obrigatório'
    if (!form.condicaoPagamentoNome) errors.condicaoPagamentoNome = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setLoading(true)
      setError('')
      setFieldErrors({})

      const totalFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(calcularTotal())

      await onSave(ordem.id, {
        fornecedor: form.fornecedorNome,
        condicaoPagamento: form.condicaoPagamentoNome,
        valor: totalFormatado,
        itens,
      })
      setFeedbackOpen(true)
    } catch (err: any) {
      setError(err.message || 'Erro ao editar ordem de compra')
    } finally {
      setLoading(false)
    }
  }

  const total = calcularTotal()
  const totalFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total)

  return (
    <>
      <Modal
        isOpen={isOpen && !feedbackOpen}
        onClose={handleClose}
        icon={IconeOrdensCompra}
        title={`Editar Ordem de Compra - ${ordem.codigo}`}
        onHistory={onHistory}
        onPrimary={handleSubmit}
        primaryLabel="Salvar Alterações"
        secondaryLabel="Cancelar"
        onSecondary={handleClose}
        isLoading={loading}
        className="solicitacao-modal"
        width="680px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <AccordionSection title="1. Identificação Geral da Capa" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Código" value={ordem.codigo} onChange={() => { }} disabled />
              <FormField label="Data" value={ordem.data} onChange={() => { }} disabled />
              <FormField
                label="Status"
                value={form.status}
                disabled
              />
            </div>
          </AccordionSection>

          <AccordionSection title="2. Fornecedor & Condições Comerciais" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="Fornecedor"
                required
                error={fieldErrors.fornecedorNome}
                type="lookup"
                value={form.fornecedorNome}
                onChange={(v) => setForm({ ...form, fornecedorNome: v })}
                placeholder="Buscar fornecedor..."
                lookupEntity="fornecedores"
                onLookup={() => {
                  onOpenLookup('fornecedores', (_id, display) => {
                    setForm({ ...form, fornecedorNome: display })
                  })
                }}
                onLookupMatch={(_id, display) => setForm(prev => ({ ...prev, fornecedorNome: display || prev.fornecedorNome }))}
              />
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
            </div>
          </AccordionSection>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '14px 16px',
            background: '#f8fafc',
            borderRadius: 'var(--radius-control, 4px)',
            border: '1px solid #e2e8f0',
          }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>
                Itens do Pedido ({itens.length})
              </div>
              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                Total da OC: <strong style={{ color: '#16a34a' }}>{totalFormatado}</strong>
              </div>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setItensModalOpen(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 14px',
                fontSize: '13px',
                fontWeight: 600,
                color: '#1e40af',
                borderColor: '#bfdbfe',
                background: '#eff6ff',
                cursor: 'pointer'
              }}
            >
              <img src={IconeOrdensCompra} alt="" style={{ width: '15px', height: '15px' }} />
              Gerenciar Itens do Pedido
            </button>
          </div>
        </div>
        {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
      </Modal>

      {/* Dedicated Items Management Modal */}
      <OrdemCompraItensTabelaModal
        isOpen={itensModalOpen}
        onClose={() => setItensModalOpen(false)}
        itens={itens}
        onSaveItem={(updated) => {
          setItens(updated)
        }}
        onOpenLookup={onOpenLookup}
        onHistory={onHistory}
      />

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={handleClose}
        title="Ordem de Compra Atualizada!"
        message={`A Ordem de Compra "${ordem.codigo}" foi atualizada com sucesso.`}
        durationSeconds={3}
      />
    </>
  )
}


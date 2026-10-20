import { useState, useEffect } from 'react'
import IconeOrdensCompra from '../../../../../assets/iconeOrdensCompra.svg'
import Modal from '../../../../../components/Modal'
import FormField from '../../../../../components/FormField'
import AccordionSection from '../../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../../components/FeedbackModal'
import '../../../../Solicitacoes/Listagem/components/style.css'

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
}

const INITIAL_FORM = {
  fornecedorNome: '',
  condicaoPagamentoNome: '',
  data: new Date().toLocaleDateString('pt-BR'),
  status: 'Emitida',
}

export default function CadastroModal({ isOpen, onClose, onSave, onOpenLookup }: CadastroModalProps) {
  const [form, setForm] = useState(INITIAL_FORM)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setForm(INITIAL_FORM)
      setError('')
      setFieldErrors({})
      setFeedbackOpen(false)
    }
  }, [isOpen])

  if (!isOpen) return null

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

      await onSave({
        codigo: '',
        fornecedor: form.fornecedorNome,
        condicaoPagamento: form.condicaoPagamentoNome,
        data: form.data,
        valor: 'R$ 0,00',
        status: 'Emitida',
      })
      setFeedbackOpen(true)
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar ordem de compra')
    } finally {
      setLoading(false)
    }
  }

  const handleFeedbackClose = () => {
    setFeedbackOpen(false)
    onClose()
  }

  const handleClose = () => {
    setForm(INITIAL_FORM)
    setError('')
    setFieldErrors({})
    setFeedbackOpen(false)
    onClose()
  }

  return (
    <>
      <Modal
        isOpen={isOpen && !feedbackOpen}
        onClose={handleClose}
        icon={IconeOrdensCompra}
        title="Nova Ordem de Compra"
        onPrimary={handleSubmit}
        primaryLabel="Salvar"
        secondaryLabel="Cancelar"
        onSecondary={handleClose}
        isLoading={loading}
        className="solicitacao-modal"
        width="680px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <AccordionSection title="1. Identificação Geral da Capa" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Código (Gerado)" value="" onChange={() => {}} disabled />
              <FormField label="Data de Emissão" value={form.data} onChange={() => {}} disabled />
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
        </div>

        {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
      </Modal>

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={handleFeedbackClose}
        title="Ordem de Compra Criada com Sucesso!"
        message={`A Capa da Ordem de Compra para o fornecedor "${form.fornecedorNome}" foi cadastrada com sucesso. Acesse a lista de itens da ordem para inserir produtos.`}
        durationSeconds={4}
      />
    </>
  )
}


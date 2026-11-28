import { useState, useEffect } from 'react'
import IconeCondPagamento from '../../../../assets/iconeCondPagamento.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import type { CondicaoPagamentoView as CondicaoPagamento } from '../../../../services/viewMappers'
import { extractFormErrors, FormAlert } from '../../../../utils/formErrors'

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  condicao: CondicaoPagamento | null
  onSave: (id: string, data: Partial<CondicaoPagamento>) => Promise<void>
  onHistory?: () => void
}

export default function EdicaoModal({ isOpen, onClose, condicao, onSave, onHistory }: EdicaoModalProps) {
  const [form, setForm] = useState({
    descricao: '',
    qtdParcelas: '',
    diasParcelas: '',
    status: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [justActivated, setJustActivated] = useState(false)

  useEffect(() => {
    if (isOpen && condicao) {
      setForm({
        descricao: condicao.descricao,
        qtdParcelas: condicao.qtdParcelas?.toString() || '',
        diasParcelas: condicao.diasParcelas?.toString() || '',
        status: (condicao.status as string) || 'Ativo',
      })
      setError('')
      setFieldErrors({})
      setFeedbackOpen(false)
      setJustActivated(false)
    }
  }, [isOpen, condicao])

  if (!isOpen || !condicao) return null

  const handleClose = () => {
    if (condicao) {
      setForm({
        descricao: condicao.descricao,
        qtdParcelas: condicao.qtdParcelas?.toString() || '',
        diasParcelas: condicao.diasParcelas?.toString() || '',
        status: (condicao.status as string) || 'Ativo',
      })
    }
    setError('')
    setFieldErrors({})
    setFeedbackOpen(false)
    setConfirmOpen(false)
    onClose()
  }

  const handleSubmit = async (overrideStatus?: string | React.MouseEvent) => {
    const targetStatus = typeof overrideStatus === 'string' ? overrideStatus : form.status
    
    const errors: Record<string, string> = {}
    if (!form.descricao) errors.descricao = 'Campo obrigatório'
    if (!form.qtdParcelas) errors.qtdParcelas = 'Campo obrigatório'
    if (!form.diasParcelas) errors.diasParcelas = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setConfirmOpen(false)
      return
    }

    try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.descricao || !form.qtdParcelas || !form.diasParcelas) {
        throw new Error('Preencha os campos obrigatórios')
      }
      
      await onSave(condicao.id, {
        descricao: form.descricao,
        qtdParcelas: Number(form.qtdParcelas),
        diasParcelas: form.diasParcelas,
        status: targetStatus as any,
      })

      setConfirmOpen(false)
      if (targetStatus === 'Inativo' && form.status !== 'Inativo') {
        setJustActivated(false)
        setFeedbackMessage(`A condição de pagamento "${form.descricao}" foi inativada.`)
      } else if (targetStatus === 'Ativo' && form.status !== 'Ativo') {
        setForm((prev) => ({ ...prev, status: 'Ativo' }))
        setJustActivated(true)
        setFeedbackMessage(`A condição de pagamento "${form.descricao}" foi reativada com sucesso. Agora você pode editar os dados caso deseje.`)
      } else {
        setJustActivated(false)
        setFeedbackMessage(`Os dados da condição de pagamento "${form.descricao}" foram atualizados com sucesso.`)
      }
      setFeedbackOpen(true)
    } catch (err: any) {
      setConfirmOpen(false)
      const { fieldErrors: parsedFields, generalError } = extractFormErrors(err)
      setFieldErrors(parsedFields)
      setError(generalError || '')
    } finally {
      setLoading(false)
    }
  }

  const isInactive = form.status === 'Inativo'

  return (
    <>
      <Modal
        isOpen={isOpen && !feedbackOpen}
        onClose={handleClose}
        icon={IconeCondPagamento}
        title={`Edição de Condição de Pagamento - ${condicao.codigo}`}
        isLoading={loading}
        onHistory={onHistory}
        width="680px"
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
            <button
              type="button"
              className={`ui-modal__btn ${form.status === 'Ativo' ? 'ui-modal__btn--danger' : 'ui-modal__btn--primary'}`}
              onClick={() => setConfirmOpen(true)}
            >
              {form.status === 'Ativo' ? 'Inativar' : 'Ativar'}
            </button>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={handleClose} disabled={loading}>Fechar</button>
              {!isInactive && (
                <button type="button" className="ui-modal__btn ui-modal__btn--primary" onClick={handleSubmit} disabled={loading}>
                  <span className="ui-modal__btn-plus">{loading ? '' : '+'}</span>
                  {loading ? 'Aguarde...' : 'Salvar'}
                </button>
              )}
            </div>
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Dados da Condição de Pagamento" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Código" value={condicao.codigo} disabled />
              <FormField label="Status" value={form.status} disabled />
              <FormField
                label="Descrição"
                required
                disabled={isInactive}
                error={fieldErrors.descricao}
                value={form.descricao}
                onChange={(v) => {
                  setForm({ ...form, descricao: v })
                  if (fieldErrors.descricao) setFieldErrors(prev => ({ ...prev, descricao: '' }))
                }}
              />
              <FormField
                label="Quantidade de Parcelas"
                required
                disabled={isInactive}
                error={fieldErrors.qtdParcelas}
                type="number"
                value={form.qtdParcelas}
                onChange={(v) => {
                  setForm({ ...form, qtdParcelas: v })
                  if (fieldErrors.qtdParcelas) setFieldErrors(prev => ({ ...prev, qtdParcelas: '' }))
                }}
              />
              <FormField
                label="Dias das Parcelas"
                required
                disabled={isInactive}
                error={fieldErrors.diasParcelas}
                value={form.diasParcelas}
                onChange={(v) => {
                  setForm({ ...form, diasParcelas: v })
                  if (fieldErrors.diasParcelas) setFieldErrors(prev => ({ ...prev, diasParcelas: '' }))
                }}
              />
            </div>
          </AccordionSection>
        </div>
        <FormAlert message={error} />
      </Modal>

      <ConfirmDialog
        isOpen={confirmOpen}
        title={`${form.status === 'Ativo' ? 'Inativar' : 'Ativar'} Cadastro`}
        message={`Tem certeza que deseja ${form.status === 'Ativo' ? 'inativar' : 'ativar'} este item? ${form.status === 'Ativo' ? 'Ele não aparecerá em novas buscas.' : ''}`}
        confirmLabel={form.status === 'Ativo' ? 'Inativar' : 'Ativar'}
        isDestructive={form.status === 'Ativo'}
        isLoading={loading}
        onConfirm={() => handleSubmit(form.status === 'Ativo' ? 'Inativo' : 'Ativo')}
        onCancel={() => setConfirmOpen(false)}
      />

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={() => {
          setFeedbackOpen(false)
          if (justActivated) {
            setJustActivated(false)
            return
          }
          handleClose()
        }}
        title={justActivated ? 'Condição de Pagamento Reativada!' : 'Condição de Pagamento Atualizada!'}
        message={feedbackMessage}
        durationSeconds={3}
      />
    </>
  )
}

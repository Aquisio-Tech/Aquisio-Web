import { useState, useEffect } from 'react'
import IconeCondPagamento from '../../../../assets/iconeCondPagamento.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import { extractFormErrors, FormAlert } from '../../../../utils/formErrors'

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
}

export default function CadastroModal({ isOpen, onClose, onSave }: CadastroModalProps) {
  const [form, setForm] = useState({
    codigo: '',
    descricao: '',
    qtdParcelas: '',
    diasParcelas: '',
    status: 'Ativo',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setForm({
        codigo: '',
        descricao: '',
        qtdParcelas: '',
        diasParcelas: '',
        status: 'Ativo',
      })
      setError('')
      setFieldErrors({})
      setFeedbackOpen(false)
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = async () => {
    const errors: Record<string, string> = {}
    if (!form.descricao) errors.descricao = 'Campo obrigatório'
    if (!form.qtdParcelas) errors.qtdParcelas = 'Campo obrigatório'
    if (!form.diasParcelas) errors.diasParcelas = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.descricao || !form.qtdParcelas || !form.diasParcelas) {
        throw new Error('Preencha os campos obrigatórios')
      }
      await onSave({
        codigo: form.codigo,
        descricao: form.descricao,
        qtdParcelas: Number(form.qtdParcelas),
        diasParcelas: form.diasParcelas,
        status: form.status,
      })
      setFeedbackOpen(true)
    } catch (err: any) {
      const { fieldErrors: parsedFields, generalError } = extractFormErrors(err)
      setFieldErrors(parsedFields)
      setError(generalError || '')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setForm({
      codigo: '',
      descricao: '',
      qtdParcelas: '',
      diasParcelas: '',
      status: 'Ativo',
    })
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
        icon={IconeCondPagamento}
        title="Cadastro de Condição de Pagamento"
        onPrimary={handleSubmit}
        primaryLabel="Cadastrar"
        secondaryLabel="Fechar"
        onSecondary={handleClose}
        isLoading={loading}
        width="680px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Dados da Condição de Pagamento" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="Código"
                error={fieldErrors.codigo}
                value={form.codigo}
                onChange={(v) => {
                  setForm({ ...form, codigo: v.replace(/-/g, '').toUpperCase() })
                  if (fieldErrors.codigo) setFieldErrors(prev => ({ ...prev, codigo: '' }))
                }}
                placeholder="Opcional (ex: 30D ou CP001)"
              />
              <FormField label="Status" value="Ativo" disabled />
              <FormField
                label="Descrição"
                required
                error={fieldErrors.descricao}
                value={form.descricao}
                onChange={(v) => {
                  setForm({ ...form, descricao: v })
                  if (fieldErrors.descricao) setFieldErrors(prev => ({ ...prev, descricao: '' }))
                }}
                placeholder="Ex: 30/60/90 Dias"
              />
              <FormField
                label="Quantidade de Parcelas"
                required
                error={fieldErrors.qtdParcelas}
                type="number"
                value={form.qtdParcelas}
                onChange={(v) => {
                  setForm({ ...form, qtdParcelas: v })
                  if (fieldErrors.qtdParcelas) setFieldErrors(prev => ({ ...prev, qtdParcelas: '' }))
                }}
                placeholder="Ex: 3"
              />
              <FormField
                label="Dias das Parcelas"
                required
                error={fieldErrors.diasParcelas}
                value={form.diasParcelas}
                onChange={(v) => {
                  setForm({ ...form, diasParcelas: v })
                  if (fieldErrors.diasParcelas) setFieldErrors(prev => ({ ...prev, diasParcelas: '' }))
                }}
                placeholder="Ex: 30/60/90"
              />
            </div>
          </AccordionSection>
        </div>
        <FormAlert message={error} />
      </Modal>

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={handleClose}
        title="Cadastro Concluído com Sucesso!"
        message={`A Condição de Pagamento "${form.descricao}" foi cadastrada no sistema.`}
        durationSeconds={4}
      />
    </>
  )
}

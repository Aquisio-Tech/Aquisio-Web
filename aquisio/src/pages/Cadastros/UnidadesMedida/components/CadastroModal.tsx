import { useState, useEffect } from 'react'
import IconeUnidade from '../../../../assets/iconeUniMedida.svg'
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
    sigla: '',
    descricao: '',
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
        sigla: '',
        descricao: '',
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
    if (!form.sigla) errors.sigla = 'Campo obrigatório'
    if (!form.descricao) errors.descricao = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.sigla || !form.descricao) {
        throw new Error('Preencha os campos obrigatórios')
      }
      await onSave({
        codigo: form.codigo,
        sigla: form.sigla,
        descricao: form.descricao,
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
      sigla: '',
      descricao: '',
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
        icon={IconeUnidade}
        title="Cadastro de Unidade de Medida"
        onPrimary={handleSubmit}
        primaryLabel="Cadastrar"
        secondaryLabel="Fechar"
        onSecondary={handleClose}
        isLoading={loading}
        width="680px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Dados da Unidade de Medida" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="Código"
                value={form.codigo}
                onChange={(v) => setForm({ ...form, codigo: v })}
                placeholder="Gerado automaticamente"
                disabled
              />
              <FormField label="Status" value="Ativo" disabled />
              <FormField
                label="Sigla"
                required
                error={fieldErrors.sigla}
                value={form.sigla}
                onChange={(v) => {
                  setForm({ ...form, sigla: v })
                  if (fieldErrors.sigla) setFieldErrors(prev => ({ ...prev, sigla: '' }))
                }}
                placeholder="Ex: UN, KG, CX"
              />
              <FormField
                label="Descrição"
                required
                error={fieldErrors.descricao}
                value={form.descricao}
                onChange={(v) => {
                  setForm({ ...form, descricao: v })
                  if (fieldErrors.descricao) setFieldErrors(prev => ({ ...prev, descricao: '' }))
                }}
                placeholder="Ex: Unidade"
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
        message={`A Unidade de Medida "${form.sigla} - ${form.descricao}" foi cadastrada no sistema.`}
        durationSeconds={4}
      />
    </>
  )
}

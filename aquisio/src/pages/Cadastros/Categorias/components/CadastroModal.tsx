import { useState, useEffect } from 'react'
import IconeCategorias from '../../../../assets/iconeCategorias.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import { extractFormErrors, FormAlert } from '../../../../utils/formErrors'

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
}

export default function CadastroModal({ isOpen, onClose, onSave, onOpenLookup }: CadastroModalProps) {
  const [form, setForm] = useState({
    codigo: '',
    nome: '',
    status: 'Ativo',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setForm({ codigo: '', nome: '', status: 'Ativo' })
      setError('')
      setFieldErrors({})
      setFeedbackOpen(false)
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = async () => {
    const errors: Record<string, string> = {}
    if (!form.nome) errors.nome = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.nome) {
        throw new Error('Preencha os campos obrigatórios')
      }
      await onSave({
        codigo: form.codigo,
        nome: form.nome,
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
    setForm({ codigo: '', nome: '', status: 'Ativo' })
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
        icon={IconeCategorias}
        title="Cadastro de Categoria"
        onPrimary={handleSubmit}
        primaryLabel="Cadastrar"
        secondaryLabel="Fechar"
        onSecondary={handleClose}
        isLoading={loading}
        width="680px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Dados da Categoria" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="Código"
                value={form.codigo}
                onChange={(v) => setForm({ ...form, codigo: v })}
                placeholder="Gerado automaticamente"
                disabled
              />
              <FormField
                label="Status"
                value="Ativo"
                disabled
              />
              <FormField
                label="Nome"
                required
                error={fieldErrors.nome}
                value={form.nome}
                onChange={(v) => {
                  setForm({ ...form, nome: v })
                  if (fieldErrors.nome) setFieldErrors(prev => ({ ...prev, nome: '' }))
                }}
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
        message={`A Categoria "${form.nome}" foi cadastrada no sistema.`}
        durationSeconds={4}
      />
    </>
  )
}

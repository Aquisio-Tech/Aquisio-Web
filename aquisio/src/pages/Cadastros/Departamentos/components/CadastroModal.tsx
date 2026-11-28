import { useState, useEffect } from 'react'
import IconeDepartamentos from '../../../../assets/iconeDepartamentos.svg'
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
    gerenteResponsavel: '',
    gerenteNome: '',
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
        nome: '',
        gerenteResponsavel: '',
        gerenteNome: '',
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
        gerenteResponsavelId: form.gerenteResponsavel || undefined,
        gerenteResponsavel: form.gerenteNome || '—',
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
      nome: '',
      gerenteResponsavel: '',
      gerenteNome: '',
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
        icon={IconeDepartamentos}
        title="Cadastro de Departamento"
        onPrimary={handleSubmit}
        primaryLabel="Cadastrar"
        secondaryLabel="Fechar"
        onSecondary={handleClose}
        isLoading={loading}
        width="680px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Dados do Departamento" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="Código"
                error={fieldErrors.codigo}
                value={form.codigo}
                onChange={(v) => {
                  setForm({ ...form, codigo: v.replace(/-/g, '').toUpperCase() })
                  if (fieldErrors.codigo) setFieldErrors(prev => ({ ...prev, codigo: '' }))
                }}
                placeholder="Opcional (ex: TI ou DEP001)"
              />
              <FormField label="Status" value="Ativo" disabled />
              <FormField
                label="Nome do Departamento"
                required
                error={fieldErrors.nome}
                value={form.nome}
                onChange={(v) => {
                  setForm({ ...form, nome: v })
                  if (fieldErrors.nome) setFieldErrors(prev => ({ ...prev, nome: '' }))
                }}
                placeholder="Ex: Financeiro"
              />
              <FormField
                label="Gerente Responsável"
                type="lookup"
                value={form.gerenteNome}
                onChange={(v) => setForm({ ...form, gerenteNome: v })}
                placeholder="Buscar gerente (opcional)..."
                lookupEntity="usuarios"
                onLookup={() => {
                  onOpenLookup('usuarios', (id, display) => {
                    setForm({ ...form, gerenteResponsavel: id, gerenteNome: display })
                  })
                }}
                onLookupMatch={(id) => setForm(prev => ({ ...prev, gerenteResponsavel: id }))}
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
        message={`O Departamento "${form.nome}" foi cadastrado no sistema.`}
        durationSeconds={4}
      />
    </>
  )
}

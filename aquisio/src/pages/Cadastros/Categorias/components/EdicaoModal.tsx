import { useState, useEffect } from 'react'
import IconeCategorias from '../../../../assets/iconeCategorias.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import type { CategoriaView as Categoria } from '../../../../services/viewMappers'
import { extractFormErrors, FormAlert } from '../../../../utils/formErrors'

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  categoria: Categoria | null
  onSave: (id: string, data: Partial<Categoria>) => Promise<void>
  onHistory?: () => void
}

export default function EdicaoModal({ isOpen, onClose, categoria, onSave, onHistory }: EdicaoModalProps) {
  const [form, setForm] = useState({
    nome: '',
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
    if (isOpen && categoria) {
      setForm({
        nome: categoria.nome,
        status: categoria.status,
      })
      setError('')
      setFieldErrors({})
      setFeedbackOpen(false)
      setJustActivated(false)
    }
  }, [isOpen, categoria])

  if (!isOpen || !categoria) return null

  const handleClose = () => {
    if (categoria) {
      setForm({
        nome: categoria.nome,
        status: categoria.status,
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
    if (!form.nome) errors.nome = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setConfirmOpen(false)
      return
    }

    try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.nome) {
        throw new Error('Preencha os campos obrigatórios')
      }
      
      await onSave(categoria.id, {
        nome: form.nome,
        status: targetStatus as any,
      })

      setConfirmOpen(false)
      if (targetStatus === 'Inativo' && form.status !== 'Inativo') {
        setJustActivated(false)
        setFeedbackMessage(`A categoria "${form.nome}" foi inativada.`)
      } else if (targetStatus === 'Ativo' && form.status !== 'Ativo') {
        setForm((prev) => ({ ...prev, status: 'Ativo' }))
        setJustActivated(true)
        setFeedbackMessage(`A categoria "${form.nome}" foi reativada com sucesso. Agora você pode editar os dados caso deseje.`)
      } else {
        setJustActivated(false)
        setFeedbackMessage(`Os dados da categoria "${form.nome}" foram atualizados com sucesso.`)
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
        icon={IconeCategorias}
        title={`Edição de Categoria - ${categoria.codigo}`}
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
          <AccordionSection title="1. Dados da Categoria" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Código" value={categoria.codigo} disabled />
              <FormField label="Status" value={form.status} disabled />
              <FormField
                label="Nome"
                required
                disabled={isInactive}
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
        title={justActivated ? 'Categoria Reativada!' : 'Categoria Atualizada!'}
        message={feedbackMessage}
        durationSeconds={3}
      />
    </>
  )
}

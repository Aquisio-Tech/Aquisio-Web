import { useState, useEffect } from 'react'
import IconeUnidade from '../../../../assets/iconeUniMedida.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import type { UnidadeMedidaView as UnidadeMedida } from '../../../../services/viewMappers'
import { extractFormErrors, FormAlert } from '../../../../utils/formErrors'

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  unidade: UnidadeMedida | null
  onSave: (id: string, data: Partial<UnidadeMedida>) => Promise<void>
  onHistory?: () => void
}

export default function EdicaoModal({ isOpen, onClose, unidade, onSave, onHistory }: EdicaoModalProps) {
  const [form, setForm] = useState({
    descricao: '',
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
    if (isOpen && unidade) {
      setForm({
        descricao: unidade.descricao || '',
        status: (unidade.status as string) || 'Ativo',
      })
      setError('')
      setFieldErrors({})
      setFeedbackOpen(false)
      setJustActivated(false)
    }
  }, [isOpen, unidade])

  if (!isOpen || !unidade) return null

  const handleClose = () => {
    if (unidade) {
      setForm({
        descricao: unidade.descricao || '',
        status: (unidade.status as string) || 'Ativo',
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
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setConfirmOpen(false)
      return
    }

    try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.descricao) {
        throw new Error('Preencha os campos obrigatórios')
      }
      
      await onSave(unidade.id, {
        descricao: form.descricao,
        status: targetStatus as any,
      })

      setConfirmOpen(false)
      if (targetStatus === 'Inativo' && form.status !== 'Inativo') {
        setJustActivated(false)
        setFeedbackMessage(`A unidade de medida "${unidade.sigla}" foi inativada.`)
      } else if (targetStatus === 'Ativo' && form.status !== 'Ativo') {
        setForm((prev) => ({ ...prev, status: 'Ativo' }))
        setJustActivated(true)
        setFeedbackMessage(`A unidade de medida "${unidade.sigla}" foi reativada com sucesso. Agora você pode editar os dados caso deseje.`)
      } else {
        setJustActivated(false)
        setFeedbackMessage(`Os dados da unidade de medida "${unidade.sigla}" foram atualizados com sucesso.`)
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
        icon={IconeUnidade}
        title={`Edição de Unidade de Medida - ${unidade.codigo}`}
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
          <AccordionSection title="1. Dados da Unidade de Medida" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Código" value={unidade.codigo} disabled />
              <FormField label="Status" value={form.status} disabled />
              <FormField label="Sigla" value={unidade.sigla} disabled />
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
        title={justActivated ? 'Unidade de Medida Reativada!' : 'Unidade de Medida Atualizada!'}
        message={feedbackMessage}
        durationSeconds={3}
      />
    </>
  )
}

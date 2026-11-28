import { useState, useEffect } from 'react'
import IconeDepartamentos from '../../../../assets/iconeDepartamentos.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import type { DepartamentoView as Departamento } from '../../../../services/viewMappers'
import { extractFormErrors, FormAlert } from '../../../../utils/formErrors'

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  departamento: Departamento | null
  onSave: (id: string, data: Record<string, unknown>) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onHistory?: () => void
}

export default function EdicaoModal({ isOpen, onClose, departamento, onSave, onOpenLookup, onHistory }: EdicaoModalProps) {
  const [form, setForm] = useState({
    nome: '',
    gerenteResponsavel: '',
    gerenteNome: '',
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
    if (isOpen && departamento) {
      setForm({
        nome: departamento.nome,
        gerenteResponsavel: departamento.gerenteResponsavelId || '',
        gerenteNome: departamento.gerenteResponsavel === '—' ? '' : departamento.gerenteResponsavel,
        status: departamento.status || 'Ativo',
      })
      setError('')
      setFieldErrors({})
      setFeedbackOpen(false)
      setJustActivated(false)
    }
  }, [isOpen, departamento])

  if (!isOpen || !departamento) return null

  const handleClose = () => {
    if (departamento) {
      setForm({
        nome: departamento.nome,
        gerenteResponsavel: departamento.gerenteResponsavelId || '',
        gerenteNome: departamento.gerenteResponsavel === '—' ? '' : departamento.gerenteResponsavel,
        status: departamento.status || 'Ativo',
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
      
      await onSave(departamento.id, {
        nome: form.nome,
        gerenteResponsavelId: form.gerenteResponsavel || undefined,
        gerenteResponsavel: form.gerenteNome || '—',
        status: targetStatus as any,
      })

      setConfirmOpen(false)
      if (targetStatus === 'Inativo' && form.status !== 'Inativo') {
        setJustActivated(false)
        setFeedbackMessage(`O Departamento "${form.nome}" foi inativado.`)
      } else if (targetStatus === 'Ativo' && form.status !== 'Ativo') {
        setForm((prev) => ({ ...prev, status: 'Ativo' }))
        setJustActivated(true)
        setFeedbackMessage(`O Departamento "${form.nome}" foi reativado com sucesso. Agora você pode editar os dados caso deseje.`)
      } else {
        setJustActivated(false)
        setFeedbackMessage(`Os dados do Departamento "${form.nome}" foram atualizados com sucesso.`)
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
        icon={IconeDepartamentos}
        title={`Edição de Departamento - ${departamento.codigo}`}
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
          <AccordionSection title="1. Dados do Departamento" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Código" value={departamento.codigo} disabled />
              <FormField label="Status" value={form.status} disabled />
              <FormField
                label="Nome do Departamento"
                required
                disabled={isInactive}
                error={fieldErrors.nome}
                value={form.nome}
                onChange={(v) => {
                  setForm({ ...form, nome: v })
                  if (fieldErrors.nome) setFieldErrors(prev => ({ ...prev, nome: '' }))
                }}
              />
              <FormField
                label="Gerente Responsável"
                type="lookup"
                disabled={isInactive}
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
        title={justActivated ? 'Departamento Reativado!' : 'Departamento Atualizado!'}
        message={feedbackMessage}
        durationSeconds={3}
      />
    </>
  )
}

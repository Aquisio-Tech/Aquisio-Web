import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeUsuario from '../../../../assets/iconeCadastroUsuario.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import { UsuariosService, DepartamentosService } from '../../../../services/apiServices'
import type { UsuarioView as Usuario } from '../../../../services/viewMappers'
import { extractFormErrors, FormAlert } from '../../../../utils/formErrors'

interface DepartamentoOptionItem {
  id: string | number
  codigo: string
  nome: string
}

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  usuario: Usuario | null
  departamentoNomeStr: string
  onSave: (id: string, data: Record<string, unknown>) => Promise<void>
  onHistory?: () => void
  perfilOptions: { value: string; label: string }[]
  departamentos?: DepartamentoOptionItem[]
  onOpenLookup?: (entity: string, cb: (id: string, display: string) => void) => void
}

export default function EdicaoModal({
  isOpen,
  onClose,
  usuario,
  departamentoNomeStr,
  onSave,
  onHistory,
  perfilOptions,
  departamentos,
  onOpenLookup,
}: EdicaoModalProps) {
  const [form, setForm] = useState({
    nome: '',
    email: '',
    departamentoId: '',
    departamentoNome: '',
    perfil: '',
    status: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [saveFeedbackOpen, setSaveFeedbackOpen] = useState(false)
  const [saveFeedbackMsg, setSaveFeedbackMsg] = useState('')
  const [justActivated, setJustActivated] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [departamentosList, setDepartamentosList] = useState<DepartamentoOptionItem[]>(departamentos || [])

  useEffect(() => {
    if (departamentos && departamentos.length > 0) {
      setDepartamentosList(departamentos)
    } else if (isOpen) {
      DepartamentosService.list()
        .then((items) => {
          setDepartamentosList(items.map((d) => ({ id: d.id, codigo: d.codigo, nome: d.nome })))
        })
        .catch(() => {})
    }
  }, [departamentos, isOpen])

  const resetToUsuario = () => {
    if (usuario) {
      const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
      const normUserPerfil = normalize(usuario.rawPerfil || usuario.perfil || '')
      const perfilMatch = perfilOptions.find(
        (o) => normalize(String(o.value)) === normUserPerfil || normalize(o.label) === normUserPerfil
      )
      const selectedPerfil = perfilMatch ? perfilMatch.value : (normUserPerfil || 'usuario')

      setForm({
        nome: usuario.nome,
        email: usuario.email,
        departamentoId: String(usuario.departamentoId || ''),
        departamentoNome: departamentoNomeStr,
        perfil: selectedPerfil,
        status: usuario.status || 'Ativo',
      })
    } else {
      setForm({
        nome: '',
        email: '',
        departamentoId: '',
        departamentoNome: '',
        perfil: '',
        status: '',
      })
    }
    setError('')
    setFieldErrors({})
    setConfirmOpen(false)
    setResetConfirmOpen(false)
    setFeedbackOpen(false)
    setSaveFeedbackOpen(false)
    setJustActivated(false)
  }

  const handleClose = () => {
    resetToUsuario()
    onClose()
  }

  useEffect(() => {
    if (isOpen && usuario) {
      resetToUsuario()
    }
  }, [isOpen, usuario, departamentoNomeStr])

  if (!isOpen || !usuario) return null

  const handleSubmit = async (overrideStatus?: string | React.MouseEvent) => {
    const targetStatus = typeof overrideStatus === 'string' ? overrideStatus : form.status

    const errors: Record<string, string> = {}
    if (!form.nome) errors.nome = 'Campo obrigatório'
    if (!form.email) errors.email = 'Campo obrigatório'
    if (!form.departamentoId) errors.departamentoId = 'Campo obrigatório'
    if (!form.perfil) errors.perfil = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setConfirmOpen(false)
      return
    }

    try {
      setLoading(true)
      setError('')
      setFieldErrors({})

      const depId = Number(form.departamentoId)
      if (!Number.isInteger(depId) || depId <= 0) {
        throw new Error('Selecione um departamento válido.')
      }

      await onSave(usuario.id, {
        nome: form.nome,
        email: form.email,
        departamentoId: String(depId),
        departamento_id: depId,
        perfil: form.perfil,
        status: targetStatus,
      })
      setConfirmOpen(false)
      if (targetStatus === 'Inativo' && form.status !== 'Inativo') {
        setJustActivated(false)
        setSaveFeedbackMsg(`O usuário "${form.nome}" foi inativado com sucesso.`)
      } else if (targetStatus === 'Ativo' && form.status !== 'Ativo') {
        setForm((prev) => ({ ...prev, status: 'Ativo' }))
        setJustActivated(true)
        setSaveFeedbackMsg(`O usuário "${form.nome}" foi reativado com sucesso. Agora você pode editar os dados caso deseje.`)
      } else {
        setJustActivated(false)
        setSaveFeedbackMsg(`Os dados do usuário "${form.nome}" foram atualizados com sucesso.`)
      }
      setSaveFeedbackOpen(true)
    } catch (err: any) {
      setConfirmOpen(false)
      const { fieldErrors: parsedFields, generalError } = extractFormErrors(err)
      setFieldErrors(parsedFields)
      setError(generalError || '')
    } finally {
      setLoading(false)
    }
  }

  const departamentoOptions = [
    { value: '', label: 'Selecione um departamento...' },
    ...departamentosList.map((d) => ({
      value: String(d.id),
      label: `${d.codigo} - ${d.nome}`,
    })),
  ]

  const isInactive = form.status === 'Inativo'

  return (
    <>
      <Modal
        isOpen={isOpen && !saveFeedbackOpen && !feedbackOpen}
        onClose={handleClose}
        icon={IconeUsuario}
        title={`Edição de Usuário - ${usuario.matricula}`}
        onHistory={onHistory}
        isLoading={loading}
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
              <button
                type="button"
                className="ui-modal__btn ui-modal__btn--secondary"
                onClick={handleClose}
                disabled={loading}
              >
                Fechar
              </button>
              {!isInactive && (
                <button
                  type="button"
                  className="ui-modal__btn ui-modal__btn--primary"
                  onClick={handleSubmit}
                  disabled={loading}
                >
                  <span className="ui-modal__btn-plus">{loading ? '' : '+'}</span>
                  {loading ? 'Aguarde...' : 'Salvar'}
                </button>
              )}
            </div>
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Dados de Identificação" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', paddingTop: '6px' }}>
              <FormField label="Matrícula" value={usuario.matricula} disabled />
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
              <FormField
                label="E-mail"
                required
                disabled={isInactive}
                error={fieldErrors.email}
                value={form.email}
                onChange={(v) => {
                  setForm({ ...form, email: v })
                  if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: '' }))
                }}
              />
            </div>
          </AccordionSection>

          <AccordionSection title="2. Lotação e Perfil de Acesso" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', paddingTop: '6px' }}>
              <FormField
                label="Departamento"
                required
                disabled={isInactive}
                error={fieldErrors.departamentoId || fieldErrors.departamento}
                type="lookup"
                value={form.departamentoNome}
                onChange={(v) => {
                  setForm((prev) => ({ ...prev, departamentoNome: v, departamentoId: '' }))
                  if (fieldErrors.departamentoId || fieldErrors.departamento) {
                    setFieldErrors(prev => ({ ...prev, departamentoId: '', departamento: '' }))
                  }
                }}
                placeholder="Buscar departamento..."
                lookupEntity="departamentos"
                onLookup={() => {
                  onOpenLookup?.('departamentos', (id, display) => {
                    setForm((prev) => ({ ...prev, departamentoId: id, departamentoNome: display }))
                    setFieldErrors(prev => ({ ...prev, departamentoId: '', departamento: '' }))
                  })
                }}
                onLookupMatch={(id) => {
                  if (id) {
                    setForm((prev) => ({ ...prev, departamentoId: id }))
                    setFieldErrors(prev => ({ ...prev, departamentoId: '', departamento: '' }))
                  }
                }}
              />
              <FormField
                label="Perfil" required disabled={isInactive} error={fieldErrors.perfil}
                type="select" value={form.perfil}
                onChange={(v) => {
                  setForm({ ...form, perfil: v })
                  if (fieldErrors.perfil) setFieldErrors(prev => ({ ...prev, perfil: '' }))
                }} options={perfilOptions}
              />
              {!isInactive && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', gridColumn: '1 / -1' }}>
                  <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={() => setResetConfirmOpen(true)} style={{ width: 'fit-content' }}>
                    Gerar Nova Senha Aleatória
                  </button>
                </div>
              )}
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

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        title="Redefinir Senha do Usuário"
        message="Tem certeza que deseja gerar uma nova senha aleatória para este usuário? Uma nova senha segura será gerada e o usuário deverá alterá-la no próximo acesso."
        confirmLabel="Gerar Nova Senha"
        isDestructive={true}
        isLoading={loading}
        onConfirm={async () => {
          if (!usuario) return
          try {
            setLoading(true)
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
            let newPass = 'Aq#9'
            for (let i = 0; i < 9; i++) {
              newPass += chars.charAt(Math.floor(Math.random() * chars.length))
            }
            await UsuariosService.update(usuario.id, { senha: newPass })
            setResetConfirmOpen(false)
            setFeedbackOpen(true)
          } catch {
            toast.error('Erro ao redefinir senha.')
          } finally {
            setLoading(false)
          }
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        title="Senha Redefinida com Sucesso!"
        message={`A senha do usuário "${form.nome}" foi redefinida com segurança. As novas credenciais de acesso foram enviadas diretamente para o e-mail cadastrado (${form.email}).`}
        durationSeconds={4}
      />

      <SuccessFeedbackModal
        isOpen={saveFeedbackOpen}
        onClose={() => {
          setSaveFeedbackOpen(false)
          if (justActivated) {
            setJustActivated(false)
            return
          }
          handleClose()
        }}
        title={justActivated ? 'Usuário Reativado!' : 'Usuário Atualizado!'}
        message={saveFeedbackMsg}
      />
    </>
  )
}

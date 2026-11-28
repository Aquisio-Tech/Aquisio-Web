import { useState, useEffect } from 'react'
import IconeUsuario from '../../../../assets/iconeCadastroUsuario.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import { DepartamentosService } from '../../../../services/apiServices'
import { extractFormErrors, FormAlert } from '../../../../utils/formErrors'

interface DepartamentoOptionItem {
  id: string | number
  codigo: string
  nome: string
}

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
  perfilOptions: { value: string; label: string }[]
  departamentos?: DepartamentoOptionItem[]
  onOpenLookup?: (entity: string, cb: (id: string, display: string) => void) => void
}

function generateRandomPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  let res = 'Aq#9z'
  for (let i = 0; i < 9; i++) {
    res += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return res
}

export default function CadastroModal({ isOpen, onClose, onSave, perfilOptions, departamentos, onOpenLookup }: CadastroModalProps) {
  const [form, setForm] = useState({
    matricula: '',
    nome: '',
    email: '',
    departamentoId: '',
    departamentoNome: '',
    perfil: 'usuario',
    status: 'Ativo',
    senha: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [departamentosList, setDepartamentosList] = useState<DepartamentoOptionItem[]>(departamentos || [])
  const [feedbackOpen, setFeedbackOpen] = useState(false)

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

  useEffect(() => {
    if (isOpen) {
      setForm({
        matricula: '',
        nome: '',
        email: '',
        departamentoId: '',
        departamentoNome: '',
        perfil: 'usuario',
        status: 'Ativo',
        senha: generateRandomPassword(),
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
    if (!form.email) errors.email = 'Campo obrigatório'
    if (!form.departamentoId) errors.departamentoId = 'Campo obrigatório'
    if (!form.perfil) errors.perfil = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setLoading(true)
      setError('')
      setFieldErrors({})

      const depId = Number(form.departamentoId)
      if (!Number.isInteger(depId) || depId <= 0) {
        throw new Error('Selecione um departamento válido.')
      }

      await onSave({
        matricula: form.matricula,
        nome: form.nome,
        email: form.email,
        departamentoId: String(depId),
        departamento_id: depId,
        perfil: form.perfil,
        status: form.status,
        senha: form.senha || generateRandomPassword(),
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
      matricula: '',
      nome: '',
      email: '',
      departamentoId: '',
      departamentoNome: '',
      perfil: 'usuario',
      status: 'Ativo',
      senha: generateRandomPassword(),
    })
    setError('')
    setFieldErrors({})
    setFeedbackOpen(false)
    onClose()
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        icon={IconeUsuario}
        title="Cadastro de Usuário"
        onPrimary={handleSubmit}
        primaryLabel="Cadastrar"
        secondaryLabel="Fechar"
        onSecondary={handleClose}
        isLoading={loading}
        width="680px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Dados de Identificação" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', paddingTop: '6px' }}>
              <FormField
                label="Matrícula"
                error={fieldErrors.matricula}
                value={form.matricula}
                onChange={(v) => {
                  setForm({ ...form, matricula: v.replace(/-/g, '').toUpperCase() })
                  if (fieldErrors.matricula) setFieldErrors(prev => ({ ...prev, matricula: '' }))
                }}
                placeholder="Opcional (ex: US001)"
              />
              <FormField label="Status" value="Ativo" disabled />
              <FormField
                label="Nome"
                required
                error={fieldErrors.nome}
                value={form.nome}
                onChange={(v) => {
                  setForm({ ...form, nome: v })
                  if (fieldErrors.nome) setFieldErrors(prev => ({ ...prev, nome: '' }))
                }}
                placeholder="Ex: João da Silva"
              />
              <FormField
                label="E-mail"
                required
                error={fieldErrors.email}
                value={form.email}
                onChange={(v) => {
                  setForm({ ...form, email: v })
                  if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: '' }))
                }}
                placeholder="joao@empresa.com"
              />
            </div>
          </AccordionSection>

          <AccordionSection title="2. Lotação e Perfil de Acesso" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', paddingTop: '6px' }}>
              <FormField
                label="Departamento"
                required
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
                  setForm((prev) => ({ ...prev, departamentoId: id }))
                  setFieldErrors(prev => ({ ...prev, departamentoId: '', departamento: '' }))
                }}
              />
              <FormField
                label="Perfil"
                required
                error={fieldErrors.perfil}
                type="select"
                value={form.perfil}
                onChange={(v) => {
                  setForm({ ...form, perfil: v })
                  if (fieldErrors.perfil) setFieldErrors(prev => ({ ...prev, perfil: '' }))
                }}
                options={perfilOptions}
              />
            </div>
          </AccordionSection>
        </div>

        <FormAlert message={error} />
      </Modal>

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={handleClose}
        title="Usuário Cadastrado com Sucesso!"
        message={`O usuário "${form.nome}" foi cadastrado com sucesso. As instruções de acesso foram enviadas para o e-mail corporativo.`}
        durationSeconds={4}
      />
    </>
  )
}

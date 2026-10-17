import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeUsuario from '../../../../assets/iconeCadastroUsuario.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import { DepartamentosService } from '../../../../services/apiServices'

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
        senha: '',
      })
      setError('')
      setFieldErrors({})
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
        senha: 'aquisio123',
      })
      toast.success('Cadastro efetuado com sucesso!')
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar')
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeUsuario}
      title="Cadastro de Usuário"
      onPrimary={handleSubmit}
      primaryLabel="Salvar"
      secondaryLabel="Fechar"
      onSecondary={onClose}
      isLoading={loading}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <FormField
          label="Matrícula"
          value={form.matricula}
          onChange={(v) => setForm({ ...form, matricula: v })}
          placeholder="Gerada automaticamente"
        />
        <FormField label="Status" value="Ativo" disabled />
        <FormField
          label="Nome"
          required
          error={fieldErrors.nome}
          value={form.nome}
          onChange={(v) => setForm({ ...form, nome: v })}
          placeholder="Ex: João da Silva"
        />
        <FormField
          label="E-mail"
          required
          error={fieldErrors.email || (error.includes('E-mail') ? error : undefined)}
          value={form.email}
          onChange={(v) => setForm({ ...form, email: v })}
          placeholder="joao@empresa.com"
        />
        <FormField
          label="Departamento"
          required
          error={fieldErrors.departamentoId}
          type="lookup"
          value={form.departamentoNome}
          onChange={(v) => setForm((prev) => ({ ...prev, departamentoNome: v, departamentoId: '' }))}
          placeholder="Buscar departamento..."
          lookupEntity="departamentos"
          onLookup={() => {
            onOpenLookup?.('departamentos', (id, display) => {
              setForm((prev) => ({ ...prev, departamentoId: id, departamentoNome: display }))
            })
          }}
          onLookupMatch={(id, display) => {
            setForm((prev) => ({ ...prev, departamentoId: id, departamentoNome: display || prev.departamentoNome }))
          }}
        />
        <FormField
          label="Perfil"
          required
          error={fieldErrors.perfil}
          type="select"
          value={form.perfil}
          onChange={(v) => setForm({ ...form, perfil: v })}
          options={perfilOptions}
        />
        <FormField
          label="Senha Inicial"
          value="aquisio123"
          onChange={() => {}}
          disabled
          type="text"
          autoComplete="off"
        />
      </div>
      {error && !error.includes('E-mail') && (
        <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>
      )}
    </Modal>
  )
}

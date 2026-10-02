import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeUsuario from '../../../../assets/iconeCadastroUsuario.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
}

export default function CadastroModal({ isOpen, onClose, onSave, onOpenLookup }: CadastroModalProps) {
  const [form, setForm] = useState({
    matricula: '',
    nome: '',
    email: '',
    departamentoId: '',
    departamentoNome: '',
    perfil: 'Usuário',
    status: 'Ativo',
    senha: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (isOpen) {
      setForm({
        matricula: '',
        nome: '',
        email: '',
        departamentoId: '',
        departamentoNome: '',
        perfil: 'Usuário',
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
    if (!form.departamentoNome) errors.departamentoNome = 'Campo obrigatório'
    if (!form.perfil) errors.perfil = 'Campo obrigatório'
    if (!form.senha || form.senha.length < 12) errors.senha = 'Mínimo de 12 caracteres (A-z, 0-9, símbolo)'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return
try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      // Validate
      if (!form.nome || !form.email || !form.departamentoId || !form.perfil || !form.senha) {
        throw new Error('Preencha os campos obrigatórios')
      }

      // Somente após o backend confirmar é que o sucesso é exibido
      // (a página faz reload da lista; o modal apenas fecha).
      await onSave({
        matricula: form.matricula,
        nome: form.nome,
        email: form.email,
        departamentoId: form.departamentoId,
        perfil: form.perfil,
        status: form.status,
        senha: form.senha,
      })
      toast.success('Cadastro efetuado com sucesso!')
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeUsuario} title="Cadastro de Usuário"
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
          label="Nome" required error={fieldErrors.nome}
          value={form.nome}
          onChange={(v) => setForm({ ...form, nome: v })}
          placeholder="Ex: João da Silva"
        />
        <FormField
          label="E-mail" required
          error={fieldErrors.email || (error.includes('E-mail') ? error : undefined)}
          value={form.email}
          onChange={(v) => setForm({ ...form, email: v })}
          placeholder="joao@empresa.com"
        />
        <FormField
          label="Departamento" required error={fieldErrors.departamentoNome}
          type="lookup"
          value={form.departamentoNome}
          onChange={(v) => setForm({ ...form, departamentoNome: v })}
          placeholder="Buscar departamento..."
          lookupEntity="departamentos"
              onLookup={() => {
            onOpenLookup('departamentos', (id, display) => {
              setForm({ ...form, departamentoId: id, departamentoNome: display })
            })
          }}
        />
        <FormField
          label="Perfil" required error={fieldErrors.perfil}
          type="select"
          value={form.perfil}
          onChange={(v) => setForm({ ...form, perfil: v })}
          options={[
            { value: 'Administrador', label: 'Administrador' },
            { value: 'Cadastrador', label: 'Cadastrador' },
            { value: 'Comprador', label: 'Comprador' },
            { value: 'Gerente', label: 'Gerente' },
            { value: 'Contabilidade', label: 'Contabilidade' },
            { value: 'Usuário', label: 'Usuário' },
          ]}
        />
        <FormField
          label="Senha Inicial"
          required
          error={fieldErrors.senha}
          value={form.senha}
          onChange={(v) => setForm({ ...form, senha: v })}
          placeholder="Mín. 12 caracteres (A-z, 0-9, símbolo)"
          type="password"
        />

      </div>
      {error && !error.includes('E-mail') && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
    </Modal>
  )
}

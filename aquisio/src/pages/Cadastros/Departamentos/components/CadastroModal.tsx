import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeDepartamentos from '../../../../assets/iconeDepartamentos.svg'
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
    codigo: '',
    nome: '',
    gerenteResponsavel: '',
    gerenteNome: '',
    status: 'Ativo',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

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
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = async () => {
    
    const errors: Record<string, string> = {}
    if (!form.nome) errors.nome = 'Campo obrigatório'

    if (!form.gerenteNome) errors.gerenteNome = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return
try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.nome || !form.gerenteResponsavel) {
        throw new Error('Preencha os campos obrigatórios')
      }
await onSave({
        codigo: form.codigo,
        nome: form.nome,
        gerenteResponsavel: form.gerenteNome,
        status: form.status,
      })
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
      icon={IconeDepartamentos} title="Cadastro de Departamento"
      onPrimary={handleSubmit}
      primaryLabel="Salvar"
      secondaryLabel="Fechar"
      onSecondary={onClose}
      isLoading={loading}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <FormField
          label="Código"
          value={form.codigo}
          onChange={(v) => setForm({ ...form, codigo: v })}
          placeholder="Gerado automaticamente"
        disabled />
        <FormField label="Status" value="Ativo" disabled />
                <FormField
          label="Nome" required error={fieldErrors.nome}
          value={form.nome}
          onChange={(v) => setForm({ ...form, nome: v })}
          placeholder="Ex: Financeiro"
        />
        <FormField
          label="Gerente Responsável" required error={fieldErrors.gerenteNome}
          type="lookup"
          value={form.gerenteNome}
          onChange={(v) => setForm({ ...form, gerenteNome: v })}
          placeholder="Buscar gerente..."
          lookupEntity="usuarios"
              onLookup={() => {
            onOpenLookup('usuarios', (id, display) => {
              setForm({ ...form, gerenteResponsavel: id, gerenteNome: display })
            })
          }}
              onLookupMatch={(id, display) => setForm(prev => ({ ...prev, gerenteResponsavel: id, gerenteNome: display || prev.gerenteNome }))}
        />
      </div>
      {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
    </Modal>
  )
}

import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeUnidade from '../../../../assets/iconeUniMedida.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
}

export default function CadastroModal({ isOpen, onClose, onSave }: CadastroModalProps) {
  const [form, setForm] = useState({
    codigo: '',
    sigla: '',
    descricao: '',
    status: 'Ativo',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (isOpen) {
      setForm({
        codigo: '',
        sigla: '',
        descricao: '',
        status: 'Ativo',
      })
      setError('')
      setFieldErrors({})
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = async () => {
    
    const errors: Record<string, string> = {}
    if (!form.sigla) errors.sigla = 'Campo obrigatório'
    if (!form.descricao) errors.descricao = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return
try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.sigla || !form.descricao) {
        throw new Error('Preencha os campos obrigatórios')
      }
      
      await new Promise(r => setTimeout(r, 300))
      
      toast.success('Cadastro efetuado com sucesso!')
      await onSave({
        codigo: form.codigo,
        sigla: form.sigla,
        descricao: form.descricao,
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
      icon={IconeUnidade} title="Cadastro de Unidade de Medida"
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
          label="Sigla" required error={fieldErrors.sigla}
          value={form.sigla}
          onChange={(v) => setForm({ ...form, sigla: v })}
          placeholder="Ex: UN, KG, CX"
        />
                <FormField
          label="Descrição" required error={fieldErrors.descricao}
          value={form.descricao}
          onChange={(v) => setForm({ ...form, descricao: v })}
          placeholder="Ex: Unidade"
        />
      </div>
      {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
    </Modal>
  )
}

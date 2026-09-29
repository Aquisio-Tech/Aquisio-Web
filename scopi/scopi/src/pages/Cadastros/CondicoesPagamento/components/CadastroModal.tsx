import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeCondPagamento from '../../../../assets/iconeCondPagamento.svg'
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
    descricao: '',
    qtdParcelas: '',
    diasParcelas: '',
    status: 'Ativo',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (isOpen) {
      setForm({
        codigo: '',
        descricao: '',
        qtdParcelas: '',
        diasParcelas: '',
        status: 'Ativo',
      })
      setError('')
      setFieldErrors({})
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = async () => {
    
    const errors: Record<string, string> = {}
    if (!form.descricao) errors.descricao = 'Campo obrigatório'
    if (!form.qtdParcelas) errors.qtdParcelas = 'Campo obrigatório'
    if (!form.diasParcelas) errors.diasParcelas = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return
try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.descricao || !form.qtdParcelas || !form.diasParcelas) {
        throw new Error('Preencha os campos obrigatórios')
      }
      
      await new Promise(r => setTimeout(r, 300))
      
      await onSave({
        codigo: form.codigo,
        descricao: form.descricao,
        qtdParcelas: Number(form.qtdParcelas),
        diasParcelas: form.diasParcelas,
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
      icon={IconeCondPagamento} title="Cadastro de Condição de Pagamento"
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
          label="Descrição" required error={fieldErrors.descricao}
          value={form.descricao}
          onChange={(v) => setForm({ ...form, descricao: v })}
          placeholder="Ex: 30/60/90 Dias"
        />
        <FormField
          label="Quantidade de Parcelas" required error={fieldErrors.qtdParcelas}
          type="number"
          value={form.qtdParcelas}
          onChange={(v) => setForm({ ...form, qtdParcelas: v })}
          placeholder="Ex: 3"
        />
        <FormField
          label="Dias das Parcelas" required error={fieldErrors.diasParcelas}
          value={form.diasParcelas}
          onChange={(v) => setForm({ ...form, diasParcelas: v })}
          placeholder="Ex: 30/60/90"
        />
      </div>
      {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
    </Modal>
  )
}

import { useState } from 'react'
import toast from 'react-hot-toast'
import IconeSolicitacoes from '../../../../assets/iconeSolicitacoes.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import './style.css'
import SolicitacaoItensTabelaModal from './SolicitacaoItensTabelaModal'


interface SolicitacaoItem {
  id: string
  produtoNome: string
  quantidade: string
  centroCusto: string
}

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
}

export default function CadastroModal({ isOpen, onClose, onSave, onOpenLookup }: CadastroModalProps) {
  const [form, setForm] = useState({
    departamentoId: '',
    departamentoNome: '',
    solicitanteId: '',
    solicitanteNome: '',
    data: new Date().toLocaleDateString('pt-BR'),
    justificativa: '',
    status: 'Aberto',
  })
  const [itens, setItens] = useState<SolicitacaoItem[]>([])
  
  const [itensTabelaOpen, setItensTabelaOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  if (!isOpen) return null

  const handleSubmit = async () => {
    
    const errors: Record<string, string> = {}
    if (!form.departamentoNome) errors.departamentoNome = 'Campo obrigatório'
    if (!form.solicitanteNome) errors.solicitanteNome = 'Campo obrigatório'
    if (!form.justificativa) errors.justificativa = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return
try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.departamentoNome || !form.solicitanteNome || !form.justificativa) {
        throw new Error('Preencha os campos obrigatórios da capa')
      }
      if (itens.length === 0) {
        throw new Error('Adicione pelo menos um item à solicitação')
      }
await onSave({
        codigo: '', // Mock generates
        departamento: form.departamentoNome,
        solicitante: form.solicitanteNome,
        data: form.data,
        status: form.status,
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
      icon={IconeSolicitacoes} title="Nova Solicitação de Compra"
      onPrimary={handleSubmit}
      primaryLabel="Salvar"
      secondaryLabel="Cancelar"
      onSecondary={onClose}
      isLoading={loading}
      width="950px"
    >
      <div className="form-section">
        <h3 className="section-title">Dados da Solicitação</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField
            label="Código (Gerado)"
            value=""
            onChange={() => {}}
            disabled
          />
          <FormField
            label="Data"
            value={form.data}
            onChange={() => {}}
            disabled
          />
          <FormField
            label="Departamento" required error={fieldErrors.departamentoNome}
            type="lookup"
            value={form.departamentoNome}
          onChange={(v) => setForm({ ...form, departamentoNome: v })}
            placeholder="Buscar depto..."
            onLookup={() => {
              onOpenLookup('departamentos', (id, display) => {
                setForm({ ...form, departamentoId: id, departamentoNome: display })
              })
            }}
              onLookupMatch={(id, display) => setForm(prev => ({ ...prev, departamentoId: id, departamentoNome: display || prev.departamentoNome }))}
          />
          <FormField
            label="Solicitante" required error={fieldErrors.solicitanteNome}
            type="lookup"
            value={form.solicitanteNome}
          onChange={(v) => setForm({ ...form, solicitanteNome: v })}
            placeholder="Buscar usuário..."
            onLookup={() => {
              onOpenLookup('usuarios', (id, display) => {
                setForm({ ...form, solicitanteId: id, solicitanteNome: display })
              })
            }}
              onLookupMatch={(id, display) => setForm(prev => ({ ...prev, solicitanteId: id, solicitanteNome: display || prev.solicitanteNome }))}
          />
        </div>
        <div style={{ marginTop: '16px' }}>
          <FormField
            label="Justificativa" required error={fieldErrors.justificativa}
            value={form.justificativa}
            onChange={(v) => setForm({ ...form, justificativa: v })}
            placeholder="Motivo da compra..."
          />
        </div>
      </div>

      <div className="form-section" style={{ marginTop: '24px' }}>
        {/* Itens managed via modal */}
      </div>

      {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
    </Modal>
  )
}

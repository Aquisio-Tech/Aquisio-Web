import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeSolicitacoes from '../../../../assets/iconeSolicitacoes.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import type { SolicitacaoView as Solicitacao } from '../../../../services/viewMappers'
import './style.css'
import SolicitacaoItensTabelaModal from './SolicitacaoItensTabelaModal'


interface SolicitacaoItem {
  id: string
  produtoNome: string
  quantidade: string
  centroCusto: string
}

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  solicitacao: Solicitacao | null
  onSave: (id: string, data: Partial<Solicitacao>) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
}

export default function EdicaoModal({ isOpen, onClose, solicitacao, onSave, onOpenLookup }: EdicaoModalProps) {
  const [form, setForm] = useState({
    departamentoNome: '',
    solicitanteNome: '',
    justificativa: 'Reposição de estoque.',
    status: '',
  })
  
  // Mock items
  const [itens, setItens] = useState<SolicitacaoItem[]>([
    { id: '1', produtoNome: 'Notebook Dell', quantidade: '2', centroCusto: 'TI-01' }
  ])
  
  const [itensTabelaOpen, setItensTabelaOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (solicitacao) {
      setForm({
        departamentoNome: solicitacao.departamento,
        solicitanteNome: solicitacao.solicitante,
        justificativa: 'Reposição de estoque', 
        status: solicitacao.status,
      })
      // Just a static mock item for visual purposes when editing
      setItens([{ id: '1', produtoNome: 'Produto de Exemplo', quantidade: '1', centroCusto: 'CC-01' }])
    }
  }, [solicitacao])

  if (!isOpen || !solicitacao) return null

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
      if (!form.departamentoNome || !form.solicitanteNome) {
        throw new Error('Preencha os campos obrigatórios da capa')
      }
      if (itens.length === 0) {
        throw new Error('Adicione pelo menos um item à solicitação')
      }
      
      await new Promise(r => setTimeout(r, 400))
      
      toast.success(form.status === 'Inativo' ? 'Cadastro inativado com sucesso!' : 'Cadastro editado com sucesso!')
      await onSave(solicitacao.id, {
        departamento: form.departamentoNome,
        solicitante: form.solicitanteNome,
        status: form.status as any,
      })
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao editar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeSolicitacoes} title={`Editar Solicitação - ${solicitacao.codigo}`}
      onPrimary={handleSubmit}
      primaryLabel="Salvar Alterações"
      secondaryLabel="Cancelar"
      onSecondary={onClose}
      isLoading={loading}
      width="950px"
    >
      <div className="form-section">
        <h3 className="section-title">Dados da Solicitação</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código" value={solicitacao.codigo} onChange={() => {}} disabled />
          <FormField label="Data" value={solicitacao.data} onChange={() => {}} disabled />
          <FormField
            label="Departamento" required error={fieldErrors.departamentoNome}
            type="lookup"
            value={form.departamentoNome}
          onChange={(v) => setForm({ ...form, departamentoNome: v })}
            placeholder="Buscar depto..."
            onLookup={() => {
              onOpenLookup('departamentos', (_id, display) => {
                setForm({ ...form, departamentoNome: display })
              })
            }}
              onLookupMatch={(_id, display) => setForm(prev => ({ ...prev, departamentoNome: display || prev.departamentoNome }))}
          />
          <FormField
            label="Solicitante" required error={fieldErrors.solicitanteNome}
            type="lookup"
            value={form.solicitanteNome}
          onChange={(v) => setForm({ ...form, solicitanteNome: v })}
            placeholder="Buscar usuário..."
            onLookup={() => {
              onOpenLookup('usuarios', (_id, display) => {
                setForm({ ...form, solicitanteNome: display })
              })
            }}
              onLookupMatch={(_id, display) => setForm(prev => ({ ...prev, solicitanteNome: display || prev.solicitanteNome }))}
          />
          <FormField
            label="Status"
            type="select"
            value={form.status}
            onChange={(v) => setForm({ ...form, status: v })}
            options={[
              { value: 'Aberto', label: 'Aberto' },
              { value: 'Autorizado', label: 'Autorizado' },
              { value: 'Em Cotação', label: 'Em Cotação' },
              { value: 'Concluído', label: 'Concluído' },
              { value: 'Cancelado', label: 'Cancelado' },
            ]}
          />
        </div>
        <div style={{ marginTop: '16px' }}>
          <FormField
            label="Justificativa" required error={fieldErrors.justificativa}
            value={form.justificativa}
            onChange={(v) => setForm({ ...form, justificativa: v })}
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

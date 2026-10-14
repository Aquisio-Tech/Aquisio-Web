import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeCotacoes from '../../../../assets/iconeCotacoes.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import type { CotacaoView as Cotacao } from '../../../../services/viewMappers'
import '../../../Solicitacoes/Listagem/components/style.css'

interface FornecedorConvidado { id: string, nome: string }
interface CotacaoItem { id: string, produtoNome: string, quantidade: string }
interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  cotacao: Cotacao | null
  onSave: (id: string, data: Partial<Cotacao>) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onOpenLookupMulti?: (entity: string, selectedItems: {id: string, display: string}[], multiCb: (items: any[]) => void) => void
}

export default function EdicaoModal({ isOpen, onClose, cotacao, onSave, onOpenLookup, onOpenLookupMulti }: EdicaoModalProps) {
  const [form, setForm] = useState({
    periodoInicio: '2026-09-01',
    periodoFim: '2026-09-15',
    condicaoPagamentoNome: '30 Dias',
    observacoes: '',
    status: '',
  })
  
  const [itens, setItens] = useState<CotacaoItem[]>([])
  const [fornecedores, setFornecedores] = useState<FornecedorConvidado[]>([])
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (cotacao) {
      const [periodoInicio = '', periodoFim = ''] = cotacao.periodo.split(' – ')
      setForm({
        periodoInicio,
        periodoFim,
        condicaoPagamentoNome: '',
        observacoes: '',
        status: cotacao.status,
      })
      setItens((cotacao.itens ?? []).map((item, index) => ({
        id: String(item.id ?? index),
        produtoNome: String(item.produto_nome ?? '—'),
        quantidade: String(item.quantidade_solicitada ?? 0),
      })))
      setFornecedores((cotacao.fornecedores ?? []).map((item, index) => ({
        id: String(item.fornecedor_id ?? item.id ?? index),
        nome: String(item.razao_social ?? item.nome_fantasia ?? '—'),
      })))
    }
  }, [cotacao])

  if (!isOpen || !cotacao) return null

  const handleAddItem = () => setItens([...itens, { id: Date.now().toString(), produtoNome: '', quantidade: '1' }])
  const handleRemoveItem = (id: string) => setItens(itens.filter(i => i.id !== id))
  const handleItemChange = (id: string, field: string, value: string) => {
    setItens(itens.map(i => i.id === id ? { ...i, [field]: value } : i))
  }

  const handleAddFornecedor = () => {
    if (onOpenLookupMulti) {
      onOpenLookupMulti('fornecedores', fornecedores.map(f => ({ id: f.id, display: f.nome })), (items) => {
        setFornecedores(items.map(i => ({ id: i.id, nome: i.display })))
      })
    } else {
      onOpenLookup('fornecedores', (id, display) => {
        if (!fornecedores.find(f => f.id === id)) {
          setFornecedores([...fornecedores, { id, nome: display }])
        }
      })
    }
  }
  const handleRemoveFornecedor = (id: string) => setFornecedores(fornecedores.filter(f => f.id !== id))

  const handleSubmit = async (overrideStatus?: string | React.MouseEvent) => {
    const targetStatus = typeof overrideStatus === 'string' ? overrideStatus : form.status;
    
    const errors: Record<string, string> = {}
    if (!form.condicaoPagamentoNome) errors.condicaoPagamentoNome = 'Campo obrigatório'
    if (!form.periodoInicio) errors.periodoInicio = 'Campo obrigatório'
    if (!form.periodoFim) errors.periodoFim = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return
try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.periodoInicio || !form.periodoFim || !form.condicaoPagamentoNome) {
        throw new Error('Preencha os campos obrigatórios da capa')
      }
      
      await onSave(cotacao.id, {
        periodo: `${form.periodoInicio} a ${form.periodoFim}`,
        convidados: String(fornecedores.length),
        status: targetStatus as any,
      })
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao editar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeCotacoes} title={`Editar Cotação - ${cotacao.codigo}`}
      onPrimary={handleSubmit}
      primaryLabel="Salvar Alterações"
      secondaryLabel="Cancelar"
      onSecondary={onClose}
      isLoading={loading}
      className="solicitacao-modal"
    >
      <div className="form-section">
        <h3 className="section-title">Dados da Cotação</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código" value={cotacao.codigo} onChange={() => {}} disabled />
          <FormField
            label="Condição de Pagamento" required error={fieldErrors.condicaoPagamentoNome}
            type="lookup"
            value={form.condicaoPagamentoNome}
          onChange={(v) => setForm({ ...form, condicaoPagamentoNome: v })}
            placeholder="Buscar..."
            onLookup={() => {
              onOpenLookup('condicoesPagamento', (_id, display) => {
                setForm({ ...form, condicaoPagamentoNome: display })
              })
            }}
              onLookupMatch={(_id, display) => setForm(prev => ({ ...prev, condicaoPagamentoNome: display || prev.condicaoPagamentoNome }))}
          />
          <FormField label="Período Início" required error={fieldErrors.periodoInicio} type="date" value={form.periodoInicio} onChange={v => setForm({ ...form, periodoInicio: v })} />
          <FormField label="Período Fim" required error={fieldErrors.periodoFim} type="date" value={form.periodoFim} onChange={v => setForm({ ...form, periodoFim: v })} />
          <FormField
            label="Status"
            type="select"
            value={form.status}
            onChange={(v) => setForm({ ...form, status: v })}
            options={[
              { value: 'Aberta', label: 'Aberta' },
              { value: 'Fechada', label: 'Fechada' },
              { value: 'Concluída', label: 'Concluída' },
              { value: 'Cancelada', label: 'Cancelada' },
            ]}
          />
        </div>
        <div style={{ marginTop: '16px' }}>
          <FormField label="Observações" value={form.observacoes} onChange={v => setForm({ ...form, observacoes: v })} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px', marginTop: '24px' }}>
        <div className="form-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 className="section-title" style={{ margin: 0 }}>Fornecedores Convidados</h3>
            <button className="btn-secondary" onClick={handleAddFornecedor} style={{ padding: '6px 12px', fontSize: '14px' }}>+ Fornecedor</button>
          </div>
          <div className="items-grid">
            {fornecedores.map((f) => (
              <div className="item-row" key={f.id} style={{ gridTemplateColumns: '1fr 40px', gap: '8px', padding: '8px' }}>
                <div className="item-readonly">{f.nome}</div>
                <button className="btn-remove-item" onClick={() => handleRemoveFornecedor(f.id)}>✕</button>
              </div>
            ))}
          </div>
        </div>
      </div>
      {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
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
    </>
  )
}

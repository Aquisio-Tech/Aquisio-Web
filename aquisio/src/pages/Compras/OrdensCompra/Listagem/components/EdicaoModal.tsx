import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeOrdensCompra from '../../../../../assets/iconeOrdensCompra.svg'
import Modal from '../../../../../components/Modal'
import ConfirmDialog from '../../../../../components/ConfirmDialog'
import FormField from '../../../../../components/FormField'
import type { OrdemCompraView as OrdemCompra } from '../../../../../services/viewMappers'
import '../../../../Solicitacoes/Listagem/components/style.css'

interface OCItem {
  id: string
  produtoNome: string
  quantidade: string
  valorUnitario: string
}

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  ordem: OrdemCompra | null
  onSave: (id: string, data: Record<string, unknown>) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
}

export default function EdicaoModal({ isOpen, onClose, ordem, onSave, onOpenLookup }: EdicaoModalProps) {
  const [form, setForm] = useState({
    fornecedorNome: '',
    condicaoPagamentoNome: '30 Dias',
    status: '',
  })
  
  const [itens, setItens] = useState<OCItem[]>([])
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (ordem) {
      setItens((ordem.itens ?? []).map((item, index) => ({
        id: String(item.id ?? index),
        produtoNome: String(item.produto_nome ?? '—'),
        quantidade: String(item.quantidade ?? 0),
        valorUnitario: String(item.valor_unitario ?? item.preco_unitario ?? 0),
      })))
      setForm({
        fornecedorNome: ordem.fornecedor,
        condicaoPagamentoNome: '',
        status: ordem.status,
      })
    }
  }, [ordem])

  if (!isOpen || !ordem) return null

  const handleAddItem = () => setItens([...itens, { id: Date.now().toString(), produtoNome: '', quantidade: '1', valorUnitario: '0.00' }])
  const handleRemoveItem = (id: string) => setItens(itens.filter(i => i.id !== id))
  const handleItemChange = (id: string, field: string, value: string) => {
    setItens(itens.map(i => i.id === id ? { ...i, [field]: value } : i))
  }

  const calcularTotal = () => {
    return itens.reduce((acc, item) => {
      const q = parseFloat(item.quantidade) || 0
      const v = parseFloat(item.valorUnitario) || 0
      return acc + (q * v)
    }, 0)
  }

  const handleSubmit = async (overrideStatus?: string | React.MouseEvent) => {
    const targetStatus = typeof overrideStatus === 'string' ? overrideStatus : form.status;
    
    const errors: Record<string, string> = {}
    if (!form.fornecedorNome) errors.fornecedorNome = 'Campo obrigatório'
    if (!form.condicaoPagamentoNome) errors.condicaoPagamentoNome = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return
try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.fornecedorNome) {
        throw new Error('Preencha os campos obrigatórios da capa')
      }
      
      const totalFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(calcularTotal())
      
      
      // Detect if status changed
      if (form.status && form.status !== 'Ativo' && (!arguments[0] || arguments[0].status === 'Ativo')) {
        toast.success('Cadastro inativado com sucesso!')
      } else if (form.status && form.status === 'Ativo' && (!arguments[0] || arguments[0].status !== 'Ativo')) {
        toast.success('Cadastro reativado com sucesso!')
      } else {
        toast.success('Cadastro editado com sucesso!')
      }
      toast.success(form.status === 'Inativo' ? 'Cadastro inativado com sucesso!' : 'Cadastro editado com sucesso!')
      await onSave(ordem.id, {
        fornecedor: form.fornecedorNome,
        valor: totalFormatado,
        status: targetStatus as any,
      })
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao editar')
    } finally {
      setLoading(false)
    }
  }

  const total = calcularTotal()
  const totalFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total)

  return (
    <>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeOrdensCompra} title={`Editar Ordem de Compra - ${ordem.codigo}`}
      onPrimary={handleSubmit}
      primaryLabel="Salvar Alterações"
      secondaryLabel="Cancelar"
      onSecondary={onClose}
      isLoading={loading}
      className="solicitacao-modal"
    >
      <div className="form-section">
        <h3 className="section-title">Dados da OC</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código" value={ordem.codigo} onChange={() => {}} disabled />
          <FormField label="Data" value={ordem.data} onChange={() => {}} disabled />
          <FormField
            label="Fornecedor" required error={fieldErrors.fornecedorNome}
            type="lookup"
            value={form.fornecedorNome}
          onChange={(v) => setForm({ ...form, fornecedorNome: v })}
            placeholder="Buscar..."
            onLookup={() => {
              onOpenLookup('fornecedores', (_id, display) => {
                setForm({ ...form, fornecedorNome: display })
              })
            }}
              onLookupMatch={(_id, display) => setForm(prev => ({ ...prev, fornecedorNome: display || prev.fornecedorNome }))}
          />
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
          <FormField
            label="Status"
            type="select"
            value={form.status}
            onChange={(v) => setForm({ ...form, status: v })}
            options={[
              { value: 'Emitida', label: 'Emitida' },
              { value: 'Aprovada', label: 'Aprovada' },
              { value: 'Enviada', label: 'Enviada' },
              { value: 'Entregue', label: 'Entregue' },
              { value: 'Cancelada', label: 'Cancelada' },
            ]}
          />
        </div>
      </div>

      <div className="form-section" style={{ marginTop: '24px' }}>
        {/* Itens managed via modal */}
        <div style={{ marginTop: '16px', textAlign: 'right', fontSize: '18px', fontWeight: 'bold' }}>
          Total da OC: {totalFormatado}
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

import { useState } from 'react'
import toast from 'react-hot-toast'
import IconeOrdensCompra from '../../../../../assets/iconeOrdensCompra.svg'
import Modal from '../../../../../components/Modal'
import FormField from '../../../../../components/FormField'
import '../../../../Solicitacoes/Listagem/components/style.css'

interface OCItem {
  id: string
  produtoNome: string
  quantidade: string
  valorUnitario: string
}

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
}

export default function CadastroModal({ isOpen, onClose, onSave, onOpenLookup }: CadastroModalProps) {
  const [form, setForm] = useState({
    fornecedorNome: '',
    condicaoPagamentoNome: '',
    data: new Date().toLocaleDateString('pt-BR'),
    status: 'Emitida',
  })
  
  const [itens, setItens] = useState<OCItem[]>([])
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  if (!isOpen) return null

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

  const handleSubmit = async () => {
    
    const errors: Record<string, string> = {}
    if (!form.fornecedorNome) errors.fornecedorNome = 'Campo obrigatório'
    if (!form.condicaoPagamentoNome) errors.condicaoPagamentoNome = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return
try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.fornecedorNome || !form.condicaoPagamentoNome) {
        throw new Error('Preencha os campos obrigatórios da capa')
      }
      if (itens.length === 0) throw new Error('Adicione pelo menos um item.')
const totalFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(calcularTotal())
      
      await onSave({
        codigo: '',
        fornecedor: form.fornecedorNome,
        data: form.data,
        valor: totalFormatado,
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

  const total = calcularTotal()
  const totalFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeOrdensCompra} title="Nova Ordem de Compra"
      onPrimary={handleSubmit}
      primaryLabel="Salvar"
      secondaryLabel="Cancelar"
      onSecondary={onClose}
      isLoading={loading}
      className="solicitacao-modal"
    >
      <div className="form-section">
        <h3 className="section-title">Dados da OC</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código (Gerado)" value="" onChange={() => {}} disabled />
          <FormField label="Data" value={form.data} onChange={() => {}} disabled />
          <FormField
            label="Fornecedor" required error={fieldErrors.fornecedorNome}
            type="lookup"
            value={form.fornecedorNome}
            onChange={(v) => setForm({ ...form, fornecedorNome: v })}
            placeholder="Buscar fornecedor..."
            lookupEntity="fornecedores"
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
            placeholder="Buscar condição..."
            lookupEntity="condicoesPagamento"
            onLookup={() => {
              onOpenLookup('condicoesPagamento', (_id, display) => {
                setForm({ ...form, condicaoPagamentoNome: display })
              })
            }}
            onLookupMatch={(_id, display) => setForm(prev => ({ ...prev, condicaoPagamentoNome: display || prev.condicaoPagamentoNome }))}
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
  )
}

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import IconeCotacoes from '../../../../assets/iconeCotacoes.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import { authService } from '../../../../services/authService'
import '../../../Solicitacoes/Listagem/components/style.css'
import './cadastro-modal.css'

interface SelectedEntity { id: string; display: string }

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: Record<string, unknown>) => Promise<any>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onOpenLookupMulti?: (entity: string, selectedItems: SelectedEntity[], multiCb: (items: SelectedEntity[]) => void) => void
  buyerSelectorEnabled?: boolean
}

export default function CadastroModal({
  isOpen,
  onClose,
  onSave,
  onOpenLookup,
  onOpenLookupMulti,
  buyerSelectorEnabled = false,
}: CadastroModalProps) {
  const [form, setForm] = useState({ dataAbertura: '', dataEncerramento: '', observacao: '' })
  const [comprador, setComprador] = useState<SelectedEntity | null>(null)
  const [transportadora, setTransportadora] = useState<SelectedEntity | null>(null)
  const [fornecedores, setFornecedores] = useState<SelectedEntity[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const defaultDates = () => {
    const today = new Date()
    const closing = new Date(today)
    closing.setDate(closing.getDate() + 10)
    const formatDate = (date: Date) => {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    }
    return { dataAbertura: formatDate(today), dataEncerramento: formatDate(closing) }
  }

  useEffect(() => {
    if (!isOpen) return
    const usuario = authService.getUsuario()
    setForm({ ...defaultDates(), observacao: '' })
    setFornecedores([])
    setTransportadora(null)
    setComprador(
      buyerSelectorEnabled && usuario
        ? { id: String(usuario.id), display: usuario.nome }
        : null,
    )
    setError('')
    setFieldErrors({})
  }, [buyerSelectorEnabled, isOpen])

  const handleAddFornecedores = () => {
    onOpenLookupMulti?.('fornecedores', fornecedores, setFornecedores)
  }

  const handleSubmit = async () => {
    const errors: Record<string, string> = {}
    if (!form.dataAbertura) errors.dataAbertura = 'Campo obrigatório'
    if (!form.dataEncerramento) errors.dataEncerramento = 'Campo obrigatório'
    if (fornecedores.length === 0) errors.fornecedores = 'Convide pelo menos um fornecedor.'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setLoading(true)
      setError('')
      await onSave({
        fornecedores: fornecedores.map((item) => Number(item.id)),
        data_abertura: form.dataAbertura,
        data_encerramento: form.dataEncerramento,
        ...(comprador ? { comprador_responsavel_id: Number(comprador.id) } : {}),
        ...(transportadora ? { transportadora_id: Number(transportadora.id) } : {}),
        observacao: form.observacao || null,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar a cotação.')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeCotacoes}
      title="Nova Cotação - Capa"
      onPrimary={handleSubmit}
      primaryLabel="Criar cotação"
      secondaryLabel="Cancelar"
      onSecondary={onClose}
      isLoading={loading}
      className="solicitacao-modal cotacao-cadastro-modal"
      width="780px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <AccordionSection title="1. Dados Gerais da Cotação" defaultOpen={true}>
          <div className="cotacao-form-grid" style={{ paddingTop: '4px' }}>
            <FormField
              label="Data de abertura"
              required
              error={fieldErrors.dataAbertura}
              type="date"
              value={form.dataAbertura}
              onChange={(value) => setForm({ ...form, dataAbertura: value })}
            />
            <FormField
              label="Data de encerramento"
              required
              error={fieldErrors.dataEncerramento}
              type="date"
              value={form.dataEncerramento}
              onChange={(value) => setForm({ ...form, dataEncerramento: value })}
            />
            {buyerSelectorEnabled && (
              <FormField
                label="Comprador responsável (opcional)"
                error={fieldErrors.comprador}
                type="lookup"
                value={comprador?.display ?? ''}
                onChange={(value) => setComprador(value ? { id: comprador?.id ?? '', display: value } : null)}
                placeholder="Buscar comprador..."
                onLookup={() => onOpenLookup('compradores', (id, display) => setComprador({ id, display }))}
              />
            )}
            <FormField
              label="Transportadora Recomendada (opcional)"
              type="lookup"
              value={transportadora?.display ?? ''}
              onChange={(value) => setTransportadora(value ? { id: transportadora?.id ?? '', display: value } : null)}
              placeholder="Buscar transportadora recomendada..."
              onLookup={() => onOpenLookup('fornecedores', (id, display) => setTransportadora({ id, display }))}
            />
          </div>
          <div className="cotacao-observation" style={{ marginTop: '14px' }}>
            <FormField
              label="Observação"
              value={form.observacao}
              onChange={(value) => setForm({ ...form, observacao: value })}
              placeholder="Observações adicionais para a cotação..."
            />
          </div>
        </AccordionSection>

        <AccordionSection title="2. Fornecedores Convidados" defaultOpen={true} badge={`${fornecedores.length} convidado(s)`}>
          <div style={{ paddingTop: '4px' }}>
            <div className="section-heading-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <p className="field-help" style={{ margin: 0 }}>Convide fornecedores para submeterem suas propostas para esta cotação.</p>
              <button type="button" className="btn-secondary" onClick={handleAddFornecedores}>
                + Adicionar fornecedores
              </button>
            </div>
            {fieldErrors.fornecedores && <p className="field-error" role="alert">{fieldErrors.fornecedores}</p>}
            {fornecedores.length === 0 ? (
              <div className="empty-items" style={{ padding: '16px', textAlign: 'center', background: '#f8fafc', borderRadius: '6px', color: '#64748b', fontSize: '13px' }}>
                Nenhum fornecedor selecionado.
              </div>
            ) : (
              <ul className="supplier-list">
                {fornecedores.map((item) => (
                  <li key={item.id}>
                    <span>{item.display}</span>
                    <button type="button" aria-label={`Remover ${item.display}`} onClick={() => setFornecedores(fornecedores.filter((supplier) => supplier.id !== item.id))}>×</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </AccordionSection>
      </div>

      {error && <div className="cotacao-form-error" role="alert">{error}</div>}
    </Modal>
  )
}

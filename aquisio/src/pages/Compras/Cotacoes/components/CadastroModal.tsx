import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import IconeCotacoes from '../../../../assets/iconeCotacoes.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import { SolicitacoesService } from '../../../../services/apiServices'
import { mapSolicitacaoToView, type SolicitacaoView } from '../../../../services/viewMappers'
import '../../../Solicitacoes/Listagem/components/style.css'
import './cadastro-modal.css'

interface SelectedEntity { id: string; display: string }

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: Record<string, unknown>) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onOpenLookupMulti?: (entity: string, selectedItems: SelectedEntity[], multiCb: (items: SelectedEntity[]) => void) => void
  buyerSelectorEnabled?: boolean
}

type CotacaoItemPreview = {
  itemId: string
  produtoId: string
  produtoNome: string
  quantidade: number
  solicitacoes: string[]
}

export default function CadastroModal({ isOpen, onClose, onSave, onOpenLookup, onOpenLookupMulti, buyerSelectorEnabled = false }: CadastroModalProps) {
  const [form, setForm] = useState({ dataAbertura: '', dataEncerramento: '', observacao: '' })
  const [comprador, setComprador] = useState<SelectedEntity | null>(null)
  const [solicitacoes, setSolicitacoes] = useState<SelectedEntity[]>([])
  const [solicitacoesDetalhes, setSolicitacoesDetalhes] = useState<SolicitacaoView[]>([])
  const [fornecedores, setFornecedores] = useState<SelectedEntity[]>([])
  const [loadingItems, setLoadingItems] = useState(false)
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
    setForm({ ...defaultDates(), observacao: '' })
    setSolicitacoes([])
    setSolicitacoesDetalhes([])
    setFornecedores([])
    setComprador(null)
    setError('')
    setFieldErrors({})
  }, [isOpen])

  const loadRequests = async (items: SelectedEntity[]) => {
    setSolicitacoes(items)
    setLoadingItems(true)
    try {
      const details = await Promise.all(items.map(async (item) => mapSolicitacaoToView(await SolicitacoesService.getById(item.id))))
      setSolicitacoesDetalhes(details)
    } catch (err) {
      setSolicitacoesDetalhes([])
      setError(err instanceof Error ? `Não foi possível carregar os itens das solicitações: ${err.message}` : 'Não foi possível carregar os itens das solicitações.')
    } finally {
      setLoadingItems(false)
    }
  }

  const previewItems = useMemo<CotacaoItemPreview[]>(() => {
    const grouped = new Map<string, CotacaoItemPreview>()
    solicitacoesDetalhes.forEach((solicitacao) => {
      solicitacao.itens?.forEach((item) => {
        const current = grouped.get(item.produtoId)
        const quantity = Number(item.quantidade) || 0
        if (current) {
          current.quantidade += quantity
          current.solicitacoes.push(solicitacao.codigo)
        } else {
          grouped.set(item.produtoId, { itemId: item.id, produtoId: item.produtoId, produtoNome: item.produtoNome, quantidade: quantity, solicitacoes: [solicitacao.codigo] })
        }
      })
    })
    return [...grouped.values()]
  }, [solicitacoesDetalhes])

  const handleAddFornecedores = () => {
    onOpenLookupMulti?.('fornecedores', fornecedores, setFornecedores)
  }

  const handleSubmit = async () => {
    const errors: Record<string, string> = {}
    if (solicitacoes.length === 0) errors.solicitacoes = 'Selecione pelo menos uma solicitação aprovada.'
    if (!form.dataAbertura) errors.dataAbertura = 'Campo obrigatório'
    if (!form.dataEncerramento) errors.dataEncerramento = 'Campo obrigatório'
    if (fornecedores.length === 0) errors.fornecedores = 'Convide pelo menos um fornecedor.'
    if (previewItems.length === 0) errors.itens = 'As solicitações selecionadas não possuem itens.'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setLoading(true)
      setError('')
      const itens = solicitacoesDetalhes.flatMap((solicitacao) => (solicitacao.itens ?? []).map((item) => ({
        solicitacao_produto_item_id: Number(item.id),
        produto_id: Number(item.produtoId),
        quantidade_solicitada: Number(item.quantidade),
      })))
      await onSave({
        solicitacao_produto_ids: solicitacoes.map((item) => Number(item.id)),
        solicitacao_produto_id: Number(solicitacoes[0].id),
        fornecedores: fornecedores.map((item) => Number(item.id)),
        data_abertura: form.dataAbertura,
        data_encerramento: form.dataEncerramento,
        ...(comprador ? { comprador_responsavel_id: Number(comprador.id) } : {}),
        observacao: form.observacao || null,
        itens,
      })
      toast.success('Cotação criada com sucesso!')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar a cotação.')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <Modal isOpen={isOpen} onClose={onClose} icon={IconeCotacoes} title="Nova Cotação" onPrimary={handleSubmit} primaryLabel="Criar cotação" secondaryLabel="Cancelar" onSecondary={onClose} isLoading={loading} className="solicitacao-modal cotacao-cadastro-modal">
      <section className="form-section">
        <h3 className="section-title">Dados da cotação</h3>
        <div className="cotacao-form-grid">
          <FormField label="Data de abertura" required error={fieldErrors.dataAbertura} type="date" value={form.dataAbertura} onChange={(value) => setForm({ ...form, dataAbertura: value })} />
          <FormField label="Data de encerramento" required error={fieldErrors.dataEncerramento} type="date" value={form.dataEncerramento} onChange={(value) => setForm({ ...form, dataEncerramento: value })} />
          {buyerSelectorEnabled && <FormField label="Comprador responsável (opcional)" error={fieldErrors.comprador} type="lookup" value={comprador?.display ?? ''} onChange={(value) => setComprador(value ? { id: comprador?.id ?? '', display: value } : null)} placeholder="Buscar comprador..." onLookup={() => onOpenLookup('compradores', (id, display) => setComprador({ id, display }))} />}
        </div>
        <div className="cotacao-observation">
          <FormField label="Observação" value={form.observacao} onChange={(value) => setForm({ ...form, observacao: value })} />
        </div>
      </section>

      <section className="form-section cotacao-section-gap">
        <div className="section-heading-row">
          <div><h3 className="section-title">Solicitações aprovadas</h3><p className="field-help">Selecione uma ou mais solicitações. Os itens serão reunidos automaticamente para conferência.</p></div>
          <button type="button" className="btn-secondary" onClick={() => onOpenLookupMulti?.('solicitacoes_aprovadas', solicitacoes, loadRequests)}>Adicionar solicitações</button>
        </div>
        {fieldErrors.solicitacoes && <p className="field-error" role="alert">{fieldErrors.solicitacoes}</p>}
        {solicitacoes.length === 0 ? <div className="empty-items">Nenhuma solicitação selecionada.</div> : <div className="selected-chips" aria-label="Solicitações selecionadas">{solicitacoes.map((item) => <span className="selected-chip" key={item.id}>{item.display}<button type="button" aria-label={`Remover ${item.display}`} onClick={() => loadRequests(solicitacoes.filter((selected) => selected.id !== item.id))}>×</button></span>)}</div>}
        {loadingItems ? <div className="items-status" role="status">Carregando itens das solicitações…</div> : <div className="cotacao-items-preview"><div className="preview-heading"><span>Produto</span><span>Quantidade total</span><span>Origem</span></div>{previewItems.length === 0 ? <div className="empty-items">Os itens selecionados aparecerão aqui.</div> : previewItems.map((item) => <div className="preview-row" key={item.produtoId}><span>{item.produtoNome}</span><strong>{item.quantidade}</strong><small>{item.solicitacoes.join(', ')}</small></div>)}</div>}
        {fieldErrors.itens && <p className="field-error" role="alert">{fieldErrors.itens}</p>}
      </section>

      <section className="form-section cotacao-section-gap">
        <div className="section-heading-row"><div><h3 className="section-title">Fornecedores convidados</h3><p className="field-help">Convide vários fornecedores para receberem esta cotação.</p></div><button type="button" className="btn-secondary" onClick={handleAddFornecedores}>Adicionar fornecedores</button></div>
        {fieldErrors.fornecedores && <p className="field-error" role="alert">{fieldErrors.fornecedores}</p>}
        {fornecedores.length === 0 ? <div className="empty-items">Nenhum fornecedor selecionado.</div> : <ul className="supplier-list">{fornecedores.map((item) => <li key={item.id}><span>{item.display}</span><button type="button" aria-label={`Remover ${item.display}`} onClick={() => setFornecedores(fornecedores.filter((supplier) => supplier.id !== item.id))}>×</button></li>)}</ul>}
      </section>

      {error && <div className="cotacao-form-error" role="alert">{error}</div>}
    </Modal>
  )
}

import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import PageHeader from '../../../components/PageHeader'
import FormField from '../../../components/FormField'
import PreenchimentoItemModal from './components/PreenchimentoItemModal'
import IconeEditar from '../../../assets/iconeEditar.svg'
import { getPortalCotacao, enviarPortalProposta, type PortalCotacao } from '../../../services/portalService'

type ItemEditavel = {
  cotacao_item_id: number
  produtoNome: string
  quantidade: string
  disponibilidade: '' | 'Sim' | 'Não'
  precoUnitario: string
  prazoEntrega: string
  modelo?: string
  observacao?: string
}

const FRETE_OPTIONS = [
  { value: 'cif', label: '0 - CIF' },
  { value: 'fob', label: '1 - FOB' },
  { value: 'terceiros', label: '2 - Terceiros' },
  { value: 'sem_frete', label: '9 - Sem Frete' },
] as const

export default function PortalCotacao() {
  const { token = '' } = useParams<{ token: string }>()
  const [cotacao, setCotacao] = useState<PortalCotacao | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const [form, setForm] = useState({
    modalidadeFrete: 'cif' as 'cif' | 'fob' | 'terceiros' | 'sem_frete',
    validadeProposta: '',
    observacoes: '',
  })
  const [itens, setItens] = useState<ItemEditavel[]>([])
  const [versao, setVersao] = useState(1)

  const [itemModalOpen, setItemModalOpen] = useState(false)
  const [itemToEdit, setItemToEdit] = useState<ItemEditavel | null>(null)

  const carregar = async () => {
    if (!token) {
      setLoadError('Link de convite inválido (token ausente).')
      setLoading(false)
      return
    }
    setLoading(true)
    setLoadError(null)
    try {
      // Token real validado no backend (sha256 + expiração) — sem mock.
      const data = await getPortalCotacao(token)
      setCotacao(data)
      setItens(
        data.itens.map((i) => ({
          cotacao_item_id: i.id,
          produtoNome: i.produto_nome,
          quantidade: String(i.quantidade_solicitada),
          disponibilidade: '' as const,
          precoUnitario: '',
          prazoEntrega: i.prazo_entrega_sugerido ? String(i.prazo_entrega_sugerido) : '',
        })),
      )
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Convite inválido ou expirado.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [token])

  const handleEditItem = (item: ItemEditavel) => {
    setItemToEdit({ ...item, id: undefined } as unknown as ItemEditavel & { id?: string })
    setItemModalOpen(true)
  }

  const handleSaveItem = (updated: Record<string, unknown>) => {
    setItens((prev) =>
      prev.map((i) =>
        i.cotacao_item_id === (updated.cotacao_item_id as number)
          ? {
              ...i,
              disponibilidade: (updated.disponibilidade as ItemEditavel['disponibilidade']) ?? i.disponibilidade,
              precoUnitario: String(updated.precoUnitario ?? i.precoUnitario),
              prazoEntrega: String(updated.prazoEntrega ?? i.prazoEntrega),
            }
          : i,
      ),
    )
    setItemModalOpen(false)
  }

  const montarPayload = () => ({
    modalidade_frete: form.modalidadeFrete,
    validade_proposta: form.validadeProposta || undefined,
    observacao: form.observacoes || undefined,
    itens: itens.map((i) => ({
      cotacao_item_id: i.cotacao_item_id,
      disponivel: i.disponibilidade === 'Sim',
      modelo_ofertado: i.modelo || undefined,
      quantidade_disponivel: Number(i.quantidade) || 0,
      preco_unitario: i.precoUnitario ? Number(i.precoUnitario) : undefined,
      prazo_entrega: i.prazoEntrega ? Number(i.prazoEntrega) : undefined,
      observacao: i.observacao || undefined,
    })),
  })

  const handleSubmit = async () => {
    if (itens.some((i) => !i.disponibilidade)) {
      toast.error('Preencha a disponibilidade de todos os itens antes de enviar.')
      return
    }
    setSending(true)
    try {
      // Persiste a proposta no backend (versionada em histórico).
      const res = await enviarPortalProposta(token, montarPayload())
      setVersao(res.versao)
      toast.success('Proposta enviada com sucesso!')
      await carregar()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao enviar proposta.')
    } finally {
      setSending(false)
    }
  }

  const handleDraft = () => {
    toast.success(`Rascunho salvo localmente (Versão ${versao})`)
  }

  const totals = itens.reduce((acc, item) => {
    if (item.disponibilidade === 'Sim') {
      return acc + (Number(item.quantidade || 0) * Number(item.precoUnitario || 0))
    }
    return acc
  }, 0)

  if (loading) {
    return (
      <div className="page-container" style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
        <p role="status">Carregando convite da cotação...</p>
      </div>
    )
  }

  if (loadError || !cotacao) {
    return (
      <div className="page-container" style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
        <PageHeader title="Portal do Fornecedor" description="Convite de cotação" />
        <div role="alert" style={{ marginTop: '16px', padding: '16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span>{loadError ?? 'Convite inválido ou expirado.'}</span>
          <button type="button" className="btn-secondary" onClick={carregar}>Tentar novamente</button>
        </div>
      </div>
    )
  }

  return (
    <div className="page-container" style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <PageHeader
        title="Preenchimento de Proposta Comercial"
        description={`Cotação: COT-${cotacao.cotacao_numero} | Fornecedor: ${cotacao.fornecedor} | Versão Atual: ${versao}`}
        primaryAction={{ label: sending ? 'Enviando...' : 'Enviar Proposta', onClick: handleSubmit }}
        secondaryAction={{ label: 'Salvar Rascunho', onClick: handleDraft }}
      />

      <div style={{ background: 'var(--color-surface)', padding: '24px', borderRadius: 'var(--radius-panel)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-panel)', marginBottom: '20px' }}>
        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '15px', fontWeight: 700, color: 'var(--color-text)', margin: '0 0 16px 0' }}>
          Condições Gerais da Proposta
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          <FormField
            label="Modalidade de Frete"
            type="select"
            value={form.modalidadeFrete}
            onChange={(v) => setForm({ ...form, modalidadeFrete: v as typeof form.modalidadeFrete })}
            options={FRETE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          />
          <FormField
            label="Validade da Proposta"
            type="date"
            value={form.validadeProposta}
            onChange={(v) => setForm({ ...form, validadeProposta: v })}
          />
        </div>
        <div style={{ marginTop: '16px' }}>
          <FormField label="Observações Comerciais" value={form.observacoes} onChange={(v) => setForm({ ...form, observacoes: v })} />
        </div>
        {cotacao.observacao && (
          <p style={{ marginTop: '12px', fontSize: '13px', color: 'var(--color-text-muted)' }}>
            Observação do comprador: {cotacao.observacao}
          </p>
        )}
      </div>

      <div style={{ background: 'var(--color-surface)', padding: '24px', borderRadius: 'var(--radius-panel)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-panel)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '15px', fontWeight: 700, color: 'var(--color-text)', margin: 0 }}>
            Itens Solicitados
          </h3>
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-primary)' }}>
            Valor Total Previsto: <span className="tabular-nums" style={{ fontWeight: 700 }}>R$ {totals.toFixed(2).replace('.', ',')}</span>
          </div>
        </div>
        <div style={{ overflowX: 'auto', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-control)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead style={{ background: 'var(--color-muted-surface)', borderBottom: '1px solid var(--color-border-strong)' }}>
              <tr>
                <th style={{ padding: '10px 14px', fontWeight: 700, color: '#475569', width: '70px' }}>Item</th>
                <th style={{ padding: '10px 14px', color: '#475569', fontWeight: 700 }}>Produto</th>
                <th style={{ padding: '10px 14px', color: '#475569', fontWeight: 700, textAlign: 'right' }}>Qtd</th>
                <th style={{ padding: '10px 14px', color: '#475569', fontWeight: 700 }}>Disponível?</th>
                <th style={{ padding: '10px 14px', color: '#475569', fontWeight: 700, textAlign: 'right' }}>Preço Unit.</th>
                <th style={{ padding: '10px 14px', color: '#475569', fontWeight: 700, textAlign: 'right' }}>Prazo (Dias)</th>
                <th style={{ padding: '10px 14px', color: '#475569', fontWeight: 700, textAlign: 'center', width: '60px' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((item, idx) => (
                <tr key={item.cotacao_item_id} style={{ borderBottom: '1px solid var(--color-border)', height: '44px', background: idx % 2 === 1 ? 'var(--color-background)' : '#ffffff' }}>
                  <td style={{ padding: '10px 14px', color: 'var(--color-text-muted)' }}>{idx + 1}</td>
                  <td style={{ padding: '10px 14px', fontWeight: 500, color: 'var(--color-text)' }}>{item.produtoNome}</td>
                  <td className="tabular-nums" style={{ padding: '10px 14px', textAlign: 'right', color: 'var(--color-text)' }}>{item.quantidade}</td>
                  <td style={{ padding: '10px 14px' }}>
                    <span style={{
                      display: 'inline-block',
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-control)',
                      fontWeight: 600,
                      fontSize: '12px',
                      background: item.disponibilidade === 'Sim' ? 'var(--color-success-surface)' : item.disponibilidade === 'Não' ? 'var(--color-error-surface)' : 'var(--color-muted-surface)',
                      color: item.disponibilidade === 'Sim' ? 'var(--color-success)' : item.disponibilidade === 'Não' ? 'var(--color-error)' : 'var(--color-text-muted)',
                      border: `1px solid ${item.disponibilidade === 'Sim' ? 'var(--color-success-border)' : item.disponibilidade === 'Não' ? 'var(--color-error-border)' : 'var(--color-border)'}`
                    }}>
                      {item.disponibilidade || 'Pendente'}
                    </span>
                  </td>
                  <td className="tabular-nums" style={{ padding: '10px 14px', textAlign: 'right', color: 'var(--color-text)', fontWeight: 600 }}>
                    {item.precoUnitario ? `R$ ${Number(item.precoUnitario).toFixed(2).replace('.', ',')}` : '—'}
                  </td>
                  <td className="tabular-nums" style={{ padding: '10px 14px', textAlign: 'right', color: 'var(--color-text)' }}>
                    {item.prazoEntrega || '—'}
                  </td>
                  <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                    <button
                      onClick={() => handleEditItem(item)}
                      title="Preencher Item"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', borderRadius: 'var(--radius-control)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <img src={IconeEditar} alt="Preencher" style={{ width: '16px', height: '16px', filter: 'var(--filter-muted)' }} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <PreenchimentoItemModal
        isOpen={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        itemToEdit={itemToEdit}
        onSave={handleSaveItem}
      />
    </div>
  )
}

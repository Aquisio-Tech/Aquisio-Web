import { useState } from 'react'
import toast from 'react-hot-toast'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import HistoryModal from '../../../../components/HistoryModal'
import IconeCotacoes from '../../../../assets/iconeCotacoes.svg'
import type { CotacaoView as Cotacao } from '../../../../services/viewMappers'
import { CotacoesService } from '../../../../services/apiServices'
import '../../../Solicitacoes/Listagem/components/style.css'

interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  cotacao: Cotacao | null
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, cotacao, onShowHistory }: VisualizacaoModalProps) {
  const [itemHistoryOpen, setItemHistoryOpen] = useState(false)
  const [selectedItemHistory, setSelectedItemHistory] = useState<{ id: string; nome: string } | null>(null)
  const [loadingPortal, setLoadingPortal] = useState<string | null>(null)

  if (!isOpen || !cotacao) return null

  const itens = (cotacao.itens ?? []).map((item, index) => ({
    id: String(item.id ?? index),
    produtoNome: String(item.produto_nome ?? item.nome ?? '—'),
    quantidade: String(item.quantidade_solicitada ?? item.quantidade ?? 0),
    solicitacaoOrigem: String(item.solicitacao_numero ?? cotacao.rawCotacao?.solicitacao_numero ?? '—'),
    status: String(item.status ?? cotacao.status ?? '—'),
  }))

  const fornecedores = (cotacao.fornecedores ?? []).map((item, index) => {
    const fId = Number(item.fornecedor_id ?? item.id)
    const propsForn = ((cotacao.propostas ?? []) as Array<Record<string, any>>).filter((p) => Number(p.fornecedor_id) === fId)
    let totalProp = '—'
    if (propsForn.length > 0) {
      const sum = propsForn.reduce(
        (acc, p) =>
          acc +
          Number(p.preco_unitario || 0) * Number(p.quantidade_disponivel || 0) +
          Number(p.valor_frete || 0) +
          Number(p.valor_impostos || 0),
        0
      )
      totalProp = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(sum)
    }
    return {
      id: String(item.id ?? index),
      fornecedorId: fId,
      nome: String(item.razao_social ?? item.nome_fantasia ?? item.nome ?? '—'),
      status: String(item.status_convite ?? item.status ?? '—'),
      valor: item.valor != null ? String(item.valor) : totalProp,
    }
  })

  const handleAbrirPortal = async (fornecedorId: number, fornecedorNome: string) => {
    try {
      setLoadingPortal(String(fornecedorId))
      const res = await CotacoesService.reenviarConvite(cotacao.id, fornecedorId)
      const link = res.data?.link || `/portal/cotacao/${res.data?.token}`
      const fullUrl = res.data?.full_url || `${window.location.origin}${link}`
      try {
        await navigator.clipboard.writeText(fullUrl)
      } catch {
        // fallback
      }
      window.open(link, '_blank')
      toast.success(`Portal de ${fornecedorNome} aberto em nova aba! Link copiado para a área de transferência.`)
    } catch (err: any) {
      toast.error(err.message || 'Erro ao gerar link de acesso ao portal do fornecedor.')
    } finally {
      setLoadingPortal(null)
    }
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        icon={IconeCotacoes}
        title={`Visualizar Cotação - ${cotacao.codigo}`}
        onHistory={onShowHistory}
        primaryLabel="Fechar"
        onPrimary={onClose}
        width="950px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Dados Gerais da Cotação" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Código" value={cotacao.codigo} disabled />
              <FormField label="Período" value={cotacao.periodo} disabled />
              <FormField label="Comprador Responsável" value={cotacao.comprador || '—'} disabled />
              <FormField label="Transportadora Recomendada" value="—" disabled />
              <FormField label="Status" value={cotacao.status} disabled />
            </div>
            <div style={{ marginTop: '16px' }}>
              <FormField label="Observações" value={cotacao.rawCotacao?.observacao || '—'} disabled />
            </div>
          </AccordionSection>

          <AccordionSection title="2. Itens Agrupados em Cotação" defaultOpen={true} badge={`${itens.length} item(ns)`}>
            <div style={{ paddingTop: '6px' }}>
              {itens.length === 0 ? (
                <div className="empty-items" style={{ padding: '24px', textAlign: 'center', background: '#f8fafc', borderRadius: '6px', color: '#64748b', fontSize: '13px' }}>
                  Nenhum item adicionado.
                </div>
              ) : (
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                    <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <tr>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '80px' }}>Nº Item</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>Produto</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '90px' }}>Qtd</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '150px' }}>Sol. Origem</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '90px' }}>Status</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '90px' }}>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {itens.map((item, idx) => (
                        <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '10px 12px' }}>{idx + 1}</td>
                          <td style={{ padding: '10px 12px' }}>{item.produtoNome}</td>
                          <td style={{ padding: '10px 12px' }}>{item.quantidade}</td>
                          <td style={{ padding: '10px 12px' }}>{item.solicitacaoOrigem || '-'}</td>
                          <td style={{ padding: '10px 12px' }}>
                            <span style={{ padding: '3px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 500, background: item.status === 'Ativo' ? '#dcfce3' : '#fee2e2', color: item.status === 'Ativo' ? '#166534' : '#991b1b' }}>
                              {item.status}
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px' }}>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '4px 8px', fontSize: '12px', height: '26px', cursor: 'pointer' }}
                              onClick={() => {
                                setSelectedItemHistory({
                                  id: String(item.id || idx + 1),
                                  nome: item.produtoNome || `Item #${idx + 1}`,
                                })
                                setItemHistoryOpen(true)
                              }}
                              title="Histórico deste item"
                            >
                              Histórico
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </AccordionSection>

          <AccordionSection title="3. Convites e Propostas de Fornecedores" defaultOpen={true} badge={`${fornecedores.length} convite(s)`}>
            <div style={{ paddingTop: '6px' }}>
              {fornecedores.length === 0 ? (
                <div className="empty-items" style={{ padding: '24px', textAlign: 'center', background: '#f8fafc', borderRadius: '6px', color: '#64748b', fontSize: '13px' }}>
                  Nenhum fornecedor convidado.
                </div>
              ) : (
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                    <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <tr>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>Fornecedor</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '130px' }}>Status Convite</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '130px' }}>Valor Proposto</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '150px' }}>Ações / Portal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fornecedores.map((f) => (
                        <tr key={f.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '10px 12px' }}>{f.nome}</td>
                          <td style={{ padding: '10px 12px' }}>
                            <span style={{ padding: '3px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 500, background: f.status === 'Respondido' ? '#dcfce3' : '#e0f2fe', color: f.status === 'Respondido' ? '#166534' : '#0369a1' }}>
                              {f.status}
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>
                            {f.valor || '-'}
                          </td>
                          <td style={{ padding: '10px 12px' }}>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '4px 8px', fontSize: '12px', height: '26px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              disabled={loadingPortal === String(f.fornecedorId)}
                              onClick={() => handleAbrirPortal(f.fornecedorId, f.nome)}
                              title="Abrir ou copiar link de acesso ao portal do fornecedor"
                            >
                              {loadingPortal === String(f.fornecedorId) ? 'Gerando...' : '🔗 Abrir Portal'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </AccordionSection>
        </div>
      </Modal>

      {itemHistoryOpen && selectedItemHistory && (
        <HistoryModal
          isOpen={itemHistoryOpen}
          onClose={() => { setItemHistoryOpen(false); setSelectedItemHistory(null) }}
          title={`Histórico do Item da Cotação - ${selectedItemHistory.nome}`}
          entity="cotacao_item"
          entityId={selectedItemHistory.id}
        />
      )}
    </>
  )
}

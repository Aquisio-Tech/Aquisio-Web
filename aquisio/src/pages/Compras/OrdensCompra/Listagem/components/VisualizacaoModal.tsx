import { useState } from 'react'
import Modal from '../../../../../components/Modal'
import FormField from '../../../../../components/FormField'
import AccordionSection from '../../../../../components/AccordionSection'
import HistoryModal from '../../../../../components/HistoryModal'
import IconeOrdensCompra from '../../../../../assets/iconeOrdensCompra.svg'
import type { OrdemCompraView as OrdemCompra } from '../../../../../services/viewMappers'
import '../../../../Solicitacoes/Listagem/components/style.css'

interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  ordem: OrdemCompra | null
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, ordem, onShowHistory }: VisualizacaoModalProps) {
  const [itemHistoryOpen, setItemHistoryOpen] = useState(false)
  const [selectedItemHistory, setSelectedItemHistory] = useState<{ id: string; nome: string } | null>(null)

  if (!isOpen || !ordem) return null

  const itens = (ordem.itens ?? []).map((item, index) => ({
    id: String(item.id ?? index),
    produtoNome: String(item.produto_nome ?? item.nome ?? '—'),
    quantidade: String(item.quantidade ?? 0),
    precoUnitario: String(item.preco_unitario ?? item.valor_unitario ?? 0),
    status: String(item.status ?? '—'),
  }))

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        icon={IconeOrdensCompra}
        title={`Visualizar Ordem - ${ordem.codigo}`}
        onHistory={onShowHistory}
        primaryLabel="Fechar"
        onPrimary={onClose}
        width="950px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Dados da Ordem de Compra" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Código" value={ordem.codigo} disabled />
              <FormField label="Data" value={ordem.data} disabled />
              <FormField label="Fornecedor" value={ordem.fornecedorCodigo && ordem.fornecedorCodigo !== '—' ? ordem.fornecedorCodigo : ordem.fornecedor} description={ordem.fornecedorCodigo && ordem.fornecedorCodigo !== '—' ? ordem.fornecedor : undefined} disabled />
              <FormField label="Cotação de Origem" value="—" disabled />
              <FormField label="Comprador Responsável" value={ordem.comprador || '—'} disabled />
              <FormField label="Modalidade Frete" value="—" disabled />
              <FormField label="Transportadora" value="—" disabled />
              <FormField label="Status" value={ordem.status} disabled />
              <FormField label="Aceite do Fornecedor" value={ordem.aceiteFornecedor || 'Pendente'} disabled />
              {ordem.aceiteFornecedor === 'Recusada' && (
                <FormField label="Motivo da Recusa" value={ordem.motivoRecusa || 'Sem justificativa'} disabled />
              )}
            </div>
            <div style={{ marginTop: '16px' }}>
              <FormField label="Observações" value="—" disabled />
            </div>
          </AccordionSection>

          <AccordionSection title="2. Itens da Ordem de Compra" defaultOpen={true} badge={`${itens.length} item(ns)`}>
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
                        <th style={{ padding: "10px 12px", fontWeight: 600, color: "#334155", width: "80px" }}>Nº Item</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>Produto</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '80px' }}>Qtd</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '120px' }}>Preço Unit.</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '120px' }}>Subtotal</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '90px' }}>Status</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '90px' }}>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {itens.map((item, idx) => {
                        const sub = (Number(item.quantidade || 0) * Number(item.precoUnitario || 0)).toFixed(2)
                        return (
                          <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                            <td style={{ padding: "10px 12px" }}>{idx + 1}</td>
                            <td style={{ padding: '10px 12px' }}>{item.produtoNome}</td>
                            <td style={{ padding: '10px 12px' }}>{item.quantidade}</td>
                            <td style={{ padding: '10px 12px' }}>R$ {Number(item.precoUnitario || 0).toFixed(2)}</td>
                            <td style={{ padding: '10px 12px' }}>R$ {sub}</td>
                            <td style={{ padding: '10px 12px' }}>
                              <span style={{ padding: '3px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 500, background: item.status === 'Atendido' ? '#dcfce3' : (item.status === 'Cancelado' ? '#fee2e2' : '#e0f2fe'), color: item.status === 'Atendido' ? '#166534' : (item.status === 'Cancelado' ? '#991b1b' : '#0369a1') }}>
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
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </AccordionSection>

          <AccordionSection title="3. Notas Fiscais Vinculadas" defaultOpen={true} badge="0 nota(s)">
            <div style={{ paddingTop: '6px' }}>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                  <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <tr>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>NFe</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>Série</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>Emissão</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>Valor Total</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>Status Conciliação</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td colSpan={5} style={{ padding: '12px', textAlign: 'center', color: '#64748b' }}>Nenhuma nota fiscal vinculada.</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </AccordionSection>
        </div>
      </Modal>

      {itemHistoryOpen && selectedItemHistory && (
        <HistoryModal
          isOpen={itemHistoryOpen}
          onClose={() => { setItemHistoryOpen(false); setSelectedItemHistory(null) }}
          title={`Histórico do Item da Ordem de Compra - ${selectedItemHistory.nome}`}
          entity="ordem_compra_item"
          entityId={selectedItemHistory.id}
        />
      )}
    </>
  )
}


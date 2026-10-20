import { useState } from 'react'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import HistoryModal from '../../../../components/HistoryModal'
import IconeNotas from '../../../../assets/iconeNotas.svg'
import type { NotaEntradaView as NotaEntrada } from '../../../../services/viewMappers'
import '../../../Solicitacoes/Listagem/components/style.css'

interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  nota: NotaEntrada | null
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, nota, onShowHistory }: VisualizacaoModalProps) {
  const [itemHistoryOpen, setItemHistoryOpen] = useState(false)
  const [selectedItemHistory, setSelectedItemHistory] = useState<{ id: string; nome: string } | null>(null)

  if (!isOpen || !nota) return null

  const itens = (nota.itens ?? []).map((item: any, index: number) => ({
    id: String(item.id ?? index),
    numeroItemXml: item.numeroItemXml ?? (index + 1),
    produtoXml: String(item.produtoXml ?? item.descricao ?? item.produto?.nome ?? item.produto_nome ?? '—'),
    quantidadeXml: item.quantidadeXml ?? item.quantidade ?? 0,
    valorUnitarioXml: item.valorUnitarioXml ?? item.precoUnitario ?? item.preco_unitario ?? 0,
    subtotal: item.subtotal ?? (Number(item.quantidade ?? 0) * Number(item.preco_unitario ?? 0)),
    itemOcVinculado: String(item.itemOcVinculado ?? item.ocVinculada ?? '—'),
    status: item.status ?? (item.ordem_compra_item_id ? 'Lançado' : 'Não Lançado'),
  }))

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        icon={IconeNotas}
        title={`Visualizar NFe - ${nota.nfe}`}
        onHistory={onShowHistory}
        primaryLabel="Fechar"
        onPrimary={onClose}
        className="solicitacao-modal"
        width="920px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Capa e Identificação da NF-e" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Chave de Acesso" value={nota.chaveAcesso || '—'} disabled />
              <FormField label="Número NFe" value={nota.nfe} disabled />
              <FormField label="Série" value={nota.serie} disabled />
              <FormField label="Data de Emissão" value={nota.dataEmissao} disabled />
              <FormField label="Data de Entrada" value={nota.dataEntrada || '—'} disabled />
              <FormField label="Natureza da Operação" value={nota.naturezaOperacao || '—'} disabled />
              <FormField label="Modalidade Frete" value={nota.modalidadeFrete || '—'} disabled />
              <FormField label="Transportadora" value={nota.transportadora || '—'} disabled />
              <FormField label="Fornecedor" value={nota.cnpjFornecedor || nota.fornecedor} description={nota.cnpjFornecedor ? nota.fornecedor : undefined} disabled />
              <FormField label="Ordem de Compra Vinculada" value={nota.ordemCompra || '-'} disabled />
              <FormField label="Status" value={nota.status} disabled />
              <FormField label="Valor Total" value={nota.valor} disabled />
            </div>
          </AccordionSection>

          <AccordionSection title="2. Totais da Nota" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Total Produtos" value={`R$ ${nota.totais?.produtos || '0,00'}`} disabled />
              <FormField label="Total Frete" value={`R$ ${nota.totais?.frete || '0,00'}`} disabled />
              <FormField label="Total Impostos" value={`R$ ${nota.totais?.impostos || '0,00'}`} disabled />
              <FormField label="Valor Total da Nota" value={`R$ ${nota.totais?.total || '0,00'}`} disabled />
            </div>
          </AccordionSection>

          <AccordionSection title="3. Itens Importados" defaultOpen={true} badge={`${itens.length} item(ns)`}>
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
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>Produto (XML)</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '80px' }}>Qtd</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '120px' }}>Preço Unit.</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '150px' }}>Vínculo OC</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '90px' }}>Status</th>
                        <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '90px' }}>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {itens.map((item) => (
                        <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '10px 12px' }}>{item.produtoXml}</td>
                          <td style={{ padding: '10px 12px' }}>{item.quantidadeXml}</td>
                          <td style={{ padding: '10px 12px' }}>R$ {Number(item.valorUnitarioXml || 0).toFixed(2)}</td>
                          <td style={{ padding: '10px 12px' }}>{item.itemOcVinculado || '-'}</td>
                          <td style={{ padding: '10px 12px' }}>
                            <span style={{ padding: '3px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 500, background: item.status === 'Conciliado' || item.status === 'Lançado' ? '#dcfce3' : '#fee2e2', color: item.status === 'Conciliado' || item.status === 'Lançado' ? '#166534' : '#991b1b' }}>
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
                                  id: String(item.id),
                                  nome: item.produtoXml,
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
        </div>
      </Modal>

      {itemHistoryOpen && selectedItemHistory && (
        <HistoryModal
          isOpen={itemHistoryOpen}
          onClose={() => { setItemHistoryOpen(false); setSelectedItemHistory(null) }}
          title={`Histórico do Item da Nota de Entrada - ${selectedItemHistory.nome}`}
          entity="nota_fiscal_item"
          entityId={selectedItemHistory.id}
        />
      )}
    </>
  )
}


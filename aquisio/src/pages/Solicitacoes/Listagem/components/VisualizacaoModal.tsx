import { useState } from 'react'
import Modal from '../../../../components/Modal'
import IconeSolicitacoes from '../../../../assets/iconeSolicitacoes.svg'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import HistoryModal from '../../../../components/HistoryModal'
import type { SolicitacaoView as Solicitacao } from '../../../../services/viewMappers'
import './style.css'

interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  solicitacao: Solicitacao | null
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, solicitacao, onShowHistory }: VisualizacaoModalProps) {
  const [itemHistoryOpen, setItemHistoryOpen] = useState(false)
  const [selectedItemHistory, setSelectedItemHistory] = useState<{ id: string; nome: string } | null>(null)

  if (!isOpen || !solicitacao) return null

  const itens = solicitacao.itens || []

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        icon={IconeSolicitacoes}
        title={`Visualização de Solicitação - ${solicitacao.codigo}`}
        onHistory={onShowHistory}
        primaryLabel="Fechar"
        onPrimary={onClose}
        width="980px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <AccordionSection title="1. Dados Gerais da Solicitação" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Código" value={solicitacao.codigo} onChange={() => {}} disabled />
              <FormField label="Data" value={solicitacao.data} onChange={() => {}} disabled />
              <FormField label="Departamento" value={solicitacao.departamentoId ? `DEP-${String(solicitacao.departamentoId).padStart(3, '0')}` : solicitacao.departamento} description={solicitacao.departamentoId ? solicitacao.departamento : undefined} disabled />
              <FormField label="Solicitante" value={solicitacao.solicitanteId ? `US-${String(solicitacao.solicitanteId).padStart(3, '0')}` : solicitacao.solicitante} description={solicitacao.solicitanteId ? solicitacao.solicitante : undefined} disabled />
              <FormField label="Status" value={solicitacao.status} onChange={() => {}} disabled />
            </div>
            <div style={{ marginTop: '16px' }}>
              <FormField label="Justificativa" value={solicitacao.justificativa || '—'} onChange={() => {}} disabled />
            </div>
          </AccordionSection>

          <AccordionSection title="2. Itens Solicitados" defaultOpen={true} badge={`${itens.length} item(ns)`}>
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
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '120px' }}>Qtd</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '200px' }}>Observação</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '120px' }}>Status</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '90px' }}>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itens.map((item: any, idx: number) => (
                      <tr key={item.id || idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '10px 12px' }}>{idx + 1}</td>
                        <td style={{ padding: '10px 12px' }}>{item.produtoNome}</td>
                        <td style={{ padding: '10px 12px' }}>{item.quantidade}</td>
                        <td style={{ padding: '10px 12px' }}>{item.observacao || '—'}</td>
                        <td style={{ padding: '10px 12px' }}>
                          <span style={{
                            padding: '3px 8px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            fontWeight: 500,
                            background: item.status === 'Cancelado' ? '#fee2e2' : '#e0f2fe',
                            color: item.status === 'Cancelado' ? '#991b1b' : '#0369a1',
                          }}>
                            {item.status || 'Aberto'}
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
        </div>
      </Modal>

      {itemHistoryOpen && selectedItemHistory && (
        <HistoryModal
          isOpen={itemHistoryOpen}
          onClose={() => { setItemHistoryOpen(false); setSelectedItemHistory(null) }}
          title={`Histórico do Item da Solicitação - ${selectedItemHistory.nome}`}
          entity="solicitacao_produto_item"
          entityId={selectedItemHistory.id}
        />
      )}
    </>
  )
}

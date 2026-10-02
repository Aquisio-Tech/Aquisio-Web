import Modal from '../../../../components/Modal'
import IconeSolicitacoes from '../../../../assets/iconeSolicitacoes.svg'
import FormField from '../../../../components/FormField'
import type { SolicitacaoView as Solicitacao } from '../../../../services/viewMappers'
import './style.css'
import SolicitacaoItensTabelaModal from './SolicitacaoItensTabelaModal'


interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  solicitacao: Solicitacao | null
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, solicitacao, onShowHistory }: VisualizacaoModalProps) {
  if (!isOpen || !solicitacao) return null

  // Mock items since it's mock
  const itens = solicitacao.itens || [
    { id: '1', produtoNome: 'Notebook Dell', quantidade: '2', centroCusto: 'TI-01', status: 'Aberto' }
  ]

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeSolicitacoes} title={`Visualizar Solicitação`}
      primaryLabel="Fechar"
      onPrimary={onClose}
      secondaryLabel="Ver Histórico"
      onSecondary={onShowHistory}
      width="950px"
    >
      <div className="form-section">
        <h3 className="section-title">Dados da Solicitação</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código" value={solicitacao.codigo} onChange={() => {}} disabled />
          <FormField label="Data" value={solicitacao.data} onChange={() => {}} disabled />
          <FormField label="Departamento" value={solicitacao.departamento} onChange={() => {}} disabled />
          <FormField label="Solicitante" value={solicitacao.solicitante} onChange={() => {}} disabled />
          <FormField label="Status" value={solicitacao.status} onChange={() => {}} disabled />
        </div>
        <div style={{ marginTop: '16px' }}>
          <FormField label="Justificativa" value="Reposição de estoque programada" onChange={() => {}} disabled />
        </div>
      </div>

      <div className="form-section" style={{ marginTop: '24px' }}>
        <h3 className="section-title" style={{ marginBottom: '16px' }}>Itens da Solicitação</h3>
        {itens.length === 0 ? (
          <div className="empty-items" style={{ padding: '24px', textAlign: 'center', background: '#f8fafc', borderRadius: '8px', color: '#64748b' }}>
            Nenhum item adicionado.
          </div>
        ) : (
          <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
              <thead style={{ background: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
                <tr>
                  <th style={{ padding: "12px", fontWeight: 600, color: "#334155", width: "80px" }}>Nº Item</th>
                    <th style={{ padding: '12px', fontWeight: 600, color: '#334155' }}>Produto</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '100px' }}>Qtd</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '150px' }}>C.Custo</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '120px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {itens.map((item: any, idx: number) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: "12px" }}>{idx + 1}</td>
                      <td style={{ padding: '12px' }}>{item.produtoNome}</td>
                    <td style={{ padding: '12px' }}>{item.quantidade}</td>
                    <td style={{ padding: '12px' }}>{item.centroCusto || '-'}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '12px', background: item.status === 'Aberto' ? '#e0f2fe' : (item.status === 'Cancelado' ? '#fee2e2' : '#dcfce3'), color: item.status === 'Aberto' ? '#0369a1' : (item.status === 'Cancelado' ? '#991b1b' : '#166534') }}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  )
}

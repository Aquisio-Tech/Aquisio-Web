import Modal from '../../../../../components/Modal'
import FormField from '../../../../../components/FormField'
import IconeOrdensCompra from '../../../../../assets/iconeOrdensCompra.svg'
import type { OrdemCompraView as OrdemCompra } from '../../../../../services/viewMappers'
import '../../../../Solicitacoes/Listagem/components/style.css'
import OrdemCompraItensTabelaModal from './OrdemCompraItensTabelaModal'


interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  ordem: OrdemCompra | null
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, ordem, onShowHistory }: VisualizacaoModalProps) {
  if (!isOpen || !ordem) return null

  const itens = [
    { id: '1', produtoNome: 'Notebook Dell', quantidade: '2', precoUnitario: '4000.00', status: 'Pendente' }
  ]

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeOrdensCompra} title={`Visualizar Ordem - ${ordem.codigo}`}
      primaryLabel="Fechar"
      onPrimary={onClose}
      secondaryLabel="Ver Histórico"
      onSecondary={onShowHistory}
      width="950px"
    >
      <div className="form-section">
        <h3 className="section-title">Dados da Ordem de Compra</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código" value={ordem.codigo} disabled />
          <FormField label="Data" value={ordem.data} disabled />
          
          <FormField label="Fornecedor" value={ordem.fornecedor} disabled />
          <FormField label="Cotação de Origem" value="COT-001" disabled />
          
          <FormField label="Comprador Responsável" value={ordem.comprador || '—'} disabled />
          
          <FormField label="Modalidade Frete" value="CIF" disabled />
          <FormField label="Transportadora" value="Transportadora Rápida" disabled />
          
          <FormField label="Status" value={ordem.status} disabled />
          <FormField label="Aceite do Fornecedor" value={ordem.aceiteFornecedor || 'Pendente'} disabled />
          {ordem.aceiteFornecedor === 'Recusada' && (
            <FormField label="Motivo da Recusa" value={ordem.motivoRecusa || 'Sem justificativa'} disabled />
          )}
        </div>
        <div style={{ marginTop: '16px' }}>
          <FormField label="Observações" value="Entregar no período da tarde" disabled />
        </div>
      </div>

      <div className="form-section" style={{ marginTop: '24px' }}>
        <h3 className="section-title" style={{ marginBottom: '16px' }}>Itens da Ordem</h3>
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
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '80px' }}>Qtd</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '120px' }}>Preço Unit.</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '120px' }}>Subtotal</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '90px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {itens.map((item, idx) => {
                  const sub = (Number(item.quantidade || 0) * Number(item.precoUnitario || 0)).toFixed(2)
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: "12px" }}>{idx + 1}</td>
                      <td style={{ padding: '12px' }}>{item.produtoNome}</td>
                      <td style={{ padding: '12px' }}>{item.quantidade}</td>
                      <td style={{ padding: '12px' }}>R$ {Number(item.precoUnitario || 0).toFixed(2)}</td>
                      <td style={{ padding: '12px' }}>R$ {sub}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '12px', background: item.status === 'Atendido' ? '#dcfce3' : (item.status === 'Cancelado' ? '#fee2e2' : '#e0f2fe'), color: item.status === 'Atendido' ? '#166534' : (item.status === 'Cancelado' ? '#991b1b' : '#0369a1') }}>
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="form-section" style={{ marginTop: '24px' }}>
        <h3 className="section-title" style={{ marginBottom: '16px' }}>Notas Fiscais Vinculadas</h3>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
            <thead style={{ background: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
              <tr>
                <th style={{ padding: '12px', fontWeight: 600, color: '#334155' }}>NFe</th>
                <th style={{ padding: '12px', fontWeight: 600, color: '#334155' }}>Série</th>
                <th style={{ padding: '12px', fontWeight: 600, color: '#334155' }}>Emissão</th>
                <th style={{ padding: '12px', fontWeight: 600, color: '#334155' }}>Valor Total</th>
                <th style={{ padding: '12px', fontWeight: 600, color: '#334155' }}>Status Conciliação</th>
              </tr>
            </thead>
            <tbody>
              {/* Mock de notas vinculadas */}
              <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '12px' }}><a href="#" style={{ color: '#0ea5e9', textDecoration: 'none' }}>000891</a></td>
                <td style={{ padding: '12px' }}>55</td>
                <td style={{ padding: '12px' }}>22/08/2026</td>
                <td style={{ padding: '12px' }}>R$ 4.380,00</td>
                <td style={{ padding: '12px' }}>
                  <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '12px', background: '#dcfce3', color: '#166534' }}>Conciliada</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  )
}

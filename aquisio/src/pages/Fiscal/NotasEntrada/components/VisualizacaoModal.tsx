import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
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
  if (!isOpen || !nota) return null

  const itens = (nota.itens ?? []).map((item, index) => ({
    id: String(item.id ?? index),
    produtoXml: String(item.produto_xml ?? item.produto_nome ?? '—'),
    quantidadeXml: String(item.quantidade ?? 0),
    valorUnitarioXml: String(item.valor_unitario ?? 0),
    itemOcVinculado: String(item.item_oc_nome ?? '—'),
    status: String(item.status ?? '—'),
  }))

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeNotas} title={`Visualizar NFe - ${nota.nfe}`}
      primaryLabel="Fechar"
      onPrimary={onClose}
      secondaryLabel="Ver Histórico"
      onSecondary={onShowHistory}
      className="solicitacao-modal"
    >
      <div className="form-section">
        <h3 className="section-title">Capa da Nota</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Chave de Acesso" value={nota.chaveAcesso || '—'} disabled />
          <FormField label="Número NFe" value={nota.nfe} disabled />
          
          <FormField label="Série" value={nota.serie} disabled />
          <FormField label="Data de Emissão" value={nota.dataEmissao} disabled />
          
          <FormField label="Data de Entrada" value={nota.dataEntrada || '—'} disabled />
          <FormField label="Natureza da Operação" value={nota.naturezaOperacao || '—'} disabled />
          
          <FormField label="Modalidade Frete" value={nota.modalidadeFrete || '—'} disabled />
          <FormField label="Transportadora" value={nota.transportadora || '—'} disabled />
          
          <FormField label="Fornecedor" value={nota.fornecedor} disabled />
          <FormField label="Ordem de Compra Vinculada" value={nota.ordemCompra || '-'} disabled />
          
          <FormField label="Status" value={nota.status} disabled />
          <FormField label="Valor Total" value={nota.valor} disabled />
        </div>
      </div>

      <div className="form-section" style={{ marginTop: '24px' }}>
        <h3 className="section-title">Totais da Nota</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
          <FormField label="Total Produtos" value={`R$ ${nota.totais?.produtos || '0,00'}`} disabled />
          <FormField label="Total Frete" value={`R$ ${nota.totais?.frete || '0,00'}`} disabled />
          <FormField label="Total Impostos" value={`R$ ${nota.totais?.impostos || '0,00'}`} disabled />
          <FormField label="Valor Total da Nota" value={`R$ ${nota.totais?.total || '0,00'}`} disabled />
        </div>
      </div>

      <div className="form-section" style={{ marginTop: '24px' }}>
        <h3 className="section-title" style={{ marginBottom: '16px' }}>Itens Importados</h3>
        {itens.length === 0 ? (
          <div className="empty-items" style={{ padding: '24px', textAlign: 'center', background: '#f8fafc', borderRadius: '8px', color: '#64748b' }}>
            Nenhum item adicionado.
          </div>
        ) : (
          <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
              <thead style={{ background: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
                <tr>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155' }}>Produto (XML)</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '80px' }}>Qtd</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '120px' }}>Preço Unit.</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '150px' }}>Vínculo OC</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '90px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {itens.map((item, idx) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: "12px" }}>{idx + 1}</td>
                      <td style={{ padding: '12px' }}>{item.produtoXml}</td>
                    <td style={{ padding: '12px' }}>{item.quantidadeXml}</td>
                    <td style={{ padding: '12px' }}>R$ {Number(item.valorUnitarioXml || 0).toFixed(2)}</td>
                    <td style={{ padding: '12px' }}>{item.itemOcVinculado || '-'}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '12px', background: item.status === 'Conciliado' ? '#dcfce3' : '#fee2e2', color: item.status === 'Conciliado' ? '#166534' : '#991b1b' }}>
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

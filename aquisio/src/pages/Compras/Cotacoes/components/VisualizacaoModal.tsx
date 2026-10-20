import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import IconeCotacoes from '../../../../assets/iconeCotacoes.svg'
import type { CotacaoView as Cotacao } from '../../../../services/viewMappers'
import '../../../Solicitacoes/Listagem/components/style.css'
import CotacaoItensTabelaModal from './CotacaoItensTabelaModal'


interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  cotacao: Cotacao | null
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, cotacao, onShowHistory }: VisualizacaoModalProps) {
  if (!isOpen || !cotacao) return null

  const itens = (cotacao.itens ?? []).map((item, index) => ({
    id: String(item.id ?? index),
    produtoNome: String(item.produto_nome ?? item.nome ?? '—'),
    codigo: String(item.produto_codigo ?? item.codigo ?? '—'),
    unidade: String(item.unidade_sigla ?? item.unidade ?? '—'),
    quantidade: String(item.quantidade ?? 0),
    solicitacaoOrigem: String(item.solicitacao_numero ?? item.origem ?? '—'),
    status: String(item.status ?? '—'),
  }))
  const fornecedores = (cotacao.fornecedores ?? []).map((item, index) => ({
    id: String(item.id ?? index),
    nome: String(item.razao_social ?? item.nome ?? '—'),
    status: String(item.status ?? '—'),
    valor: item.valor == null ? '—' : String(item.valor),
  }))

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeCotacoes} title={`Visualizar Cotação - ${cotacao.codigo}`}
      primaryLabel="Fechar"
      onPrimary={onClose}
      secondaryLabel="Ver Histórico"
      onSecondary={onShowHistory}
      width="950px"
    >
      <div className="form-section">
        <h3 className="section-title">Dados da Cotação</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código" value={cotacao.codigo} disabled />
          <FormField label="Período" value={cotacao.periodo} disabled />
          
          <FormField label="Comprador Responsável" value={cotacao.comprador || '—'} disabled />
          <FormField label="Empresa" value={cotacao.empresa || '—'} disabled />
          <FormField label="Transportadora Recomendada" value="—" disabled />
          <FormField label="Status" value={cotacao.status} disabled />
        </div>
        <div style={{ marginTop: '16px' }}>
          <FormField label="Observações" value="—" disabled />
        </div>
      </div>

      <div className="form-section" style={{ marginTop: '24px' }}>
        <h3 className="section-title" style={{ marginBottom: '16px' }}>Itens Agrupados</h3>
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
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '110px' }}>Código</th>
                    <th style={{ padding: '12px', fontWeight: 600, color: '#334155' }}>Produto</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '90px' }}>Qtd</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '90px' }}>Unidade</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '150px' }}>Sol. Origem</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '90px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {itens.map((item, idx) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: "12px" }}>{idx + 1}</td>
                    <td style={{ padding: '12px', fontVariantNumeric: 'tabular-nums' }}>{item.codigo}</td>
                      <td style={{ padding: '12px' }}>{item.produtoNome}</td>
                    <td style={{ padding: '12px' }}>{item.quantidade}</td>
                    <td style={{ padding: '12px' }}>{item.unidade}</td>
                    <td style={{ padding: '12px' }}>{item.solicitacaoOrigem || '-'}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '12px', background: item.status === 'Ativo' ? '#dcfce3' : '#fee2e2', color: item.status === 'Ativo' ? '#166534' : '#991b1b' }}>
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

      <div className="form-section" style={{ marginTop: '24px' }}>
        <h3 className="section-title" style={{ marginBottom: '16px' }}>Convites e Propostas</h3>
        {fornecedores.length === 0 ? (
          <div className="empty-items" style={{ padding: '24px', textAlign: 'center', background: '#f8fafc', borderRadius: '8px', color: '#64748b' }}>
            Nenhum fornecedor convidado.
          </div>
        ) : (
          <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
              <thead style={{ background: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
                <tr>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155' }}>Fornecedor</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '150px' }}>Status Convite</th>
                  <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '150px' }}>Valor Proposto</th>
                </tr>
              </thead>
              <tbody>
                {fornecedores.map((f) => (
                  <tr key={f.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '12px' }}>{f.nome}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '12px', background: f.status === 'Respondido' ? '#dcfce3' : '#e0f2fe', color: f.status === 'Respondido' ? '#166534' : '#0369a1' }}>
                        {f.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px', fontWeight: 600, color: '#334155' }}>
                      {f.valor || '-'}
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

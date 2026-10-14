import Modal from '../../../../components/Modal'
import type { CotacaoView as Cotacao } from '../../../../services/viewMappers'
import '../../../Solicitacoes/Listagem/components/style.css'

interface ComparacaoModalProps {
  isOpen: boolean
  onClose: () => void
  cotacao: Cotacao | null
}

export default function ComparacaoModal({ isOpen, onClose, cotacao }: ComparacaoModalProps) {
  if (!isOpen || !cotacao) return null

  const fornecedores = (cotacao.fornecedores ?? []).map((fornecedor) => ({
    nome: String(fornecedor.razao_social ?? fornecedor.nome_fantasia ?? 'Fornecedor sem nome'),
    status: String(fornecedor.status_convite ?? '—'),
  }))
  const itemsComparativos = (cotacao.itens ?? []).map((item, index) => ({
    produto: String(item.produto_nome ?? item.nome ?? 'Produto sem descrição'),
    qtd: String(item.quantidade_solicitada ?? item.quantidade ?? 0),
    id: String(item.id ?? index),
  }))

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Mapa Comparativo - ${cotacao.codigo}`}
       secondaryLabel="Fechar"
      onSecondary={onClose}
      className="solicitacao-modal"
    >
      <div className="form-section">
        <h3 className="section-title" style={{ marginBottom: '16px' }}>Comparação de Totais</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
          {fornecedores.length === 0 ? <div>Nenhum fornecedor convidado.</div> : fornecedores.map((f) => (
            <div key={f.nome} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px', background: '#fff' }}>
              <div style={{ fontWeight: 600, fontSize: '16px', color: '#1e293b' }}>{f.nome}</div>
              <div style={{ fontSize: '14px', color: '#64748b', marginTop: '8px' }}>Status da proposta: {f.status}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="form-section" style={{ marginTop: '24px', overflowX: 'auto' }}>
        <h3 className="section-title" style={{ marginBottom: '16px' }}>Detalhamento por Item</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', fontSize: '14px' }}>
          <thead style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
            <tr>
              <th style={{ padding: '12px', textAlign: 'left', color: '#475569', fontWeight: 600 }}>Produto / Qtd</th>
              {fornecedores.map((f, i) => (
                <th key={i} style={{ padding: '12px', color: '#475569', fontWeight: 600 }}>{f.nome}</th>
              ))}
            </tr>
          </thead>
          <tbody>
             {itemsComparativos.length === 0 ? <tr><td colSpan={fornecedores.length + 1} style={{ padding: '12px' }}>Nenhum item encontrado.</td></tr> : itemsComparativos.map((item) => (
               <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '12px', textAlign: 'left' }}>
                  <div style={{ fontWeight: 600 }}>{item.produto}</div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>Qtd: {item.qtd}</div>
                </td>
                 {fornecedores.map((fornecedor) => (
                   <td key={fornecedor.nome} style={{ padding: '12px', color: '#64748b' }}>Proposta não informada</td>
                 ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}

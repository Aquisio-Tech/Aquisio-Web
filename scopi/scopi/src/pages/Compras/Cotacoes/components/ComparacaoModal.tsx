import Modal from '../../../../components/Modal'
import type { CotacaoView as Cotacao } from '../../../../services/viewMappers'
import '../../../Solicitacoes/Listagem/components/style.css'
import toast from 'react-hot-toast'

interface ComparacaoModalProps {
  isOpen: boolean
  onClose: () => void
  cotacao: Cotacao | null
}

export default function ComparacaoModal({ isOpen, onClose, cotacao }: ComparacaoModalProps) {
  if (!isOpen || !cotacao) return null

  // Mock comparison data
  const produtos = ['Notebook Dell', 'Mouse Sem Fio']
  
  const fornecedores = [
    { nome: 'Fornecedor Alpha', total: 8200.00, prazo: 15, frete: 'CIF' },
    { nome: 'Fornecedor Beta', total: 8100.00, prazo: 20, frete: 'FOB' },
    { nome: 'Fornecedor Gamma', total: 8500.00, prazo: 10, frete: 'CIF' },
  ]

  const itemsComparativos = [
    {
      produto: 'Notebook Dell',
      qtd: 2,
      propostas: [
        { fornecedor: 'Fornecedor Alpha', preco: 4000.00, disp: 'Sim' },
        { fornecedor: 'Fornecedor Beta', preco: 3950.00, disp: 'Sim' },
        { fornecedor: 'Fornecedor Gamma', preco: 4100.00, disp: 'Sim' },
      ]
    },
    {
      produto: 'Mouse Sem Fio',
      qtd: 5,
      propostas: [
        { fornecedor: 'Fornecedor Alpha', preco: 40.00, disp: 'Sim' },
        { fornecedor: 'Fornecedor Beta', preco: 40.00, disp: 'Sim' },
        { fornecedor: 'Fornecedor Gamma', preco: 60.00, disp: 'Sim' },
      ]
    }
  ]

  const handleGerarOC = () => {
    toast.success('Ordem de Compra gerada para o Fornecedor Vencedor!')
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Mapa Comparativo - ${cotacao.codigo}`}
      primaryLabel="Gerar OC p/ Vencedor"
      onPrimary={handleGerarOC}
      secondaryLabel="Fechar"
      onSecondary={onClose}
      className="solicitacao-modal"
    >
      <div className="form-section">
        <h3 className="section-title" style={{ marginBottom: '16px' }}>Comparação de Totais</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
          {fornecedores.map((f, i) => (
            <div key={i} style={{ border: i === 1 ? '2px solid #16a34a' : '1px solid #e2e8f0', borderRadius: '8px', padding: '16px', background: i === 1 ? '#f0fdf4' : '#fff' }}>
              {i === 1 && <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#16a34a', marginBottom: '8px', textTransform: 'uppercase' }}>Vencedor (Menor Preço)</div>}
              <div style={{ fontWeight: 600, fontSize: '16px', color: '#1e293b' }}>{f.nome}</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: i === 1 ? '#166534' : '#0ea5e9', margin: '8px 0' }}>R$ {f.total.toFixed(2).replace('.', ',')}</div>
              <div style={{ fontSize: '14px', color: '#64748b' }}>Frete: {f.frete} | Prazo: {f.prazo} dias</div>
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
            {itemsComparativos.map((item, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '12px', textAlign: 'left' }}>
                  <div style={{ fontWeight: 600 }}>{item.produto}</div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>Qtd: {item.qtd}</div>
                </td>
                {item.propostas.map((prop, i) => (
                  <td key={i} style={{ padding: '12px', background: prop.preco === Math.min(...item.propostas.map(p => p.preco)) ? '#f0fdf4' : 'transparent' }}>
                    <div style={{ fontWeight: 600, color: prop.preco === Math.min(...item.propostas.map(p => p.preco)) ? '#16a34a' : '#1e293b' }}>
                      R$ {prop.preco.toFixed(2).replace('.', ',')}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}

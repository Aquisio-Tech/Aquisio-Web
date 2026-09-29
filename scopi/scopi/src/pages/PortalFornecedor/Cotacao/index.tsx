import { useState } from 'react'
import toast from 'react-hot-toast'
import PageHeader from '../../../components/PageHeader'
import FormField from '../../../components/FormField'
import PreenchimentoItemModal from './components/PreenchimentoItemModal'
import IconeEditar from '../../../assets/iconeEditar.svg'

export default function PortalCotacao() {
  const [form, setForm] = useState({
    condicaoPagamento: '',
    modalidadeFrete: 'CIF',
    transportadoraNome: '',
    observacoes: '',
  })
  const [itens, setItens] = useState([
    { id: '1', produtoNome: 'Notebook Dell', quantidade: '2', disponibilidade: '', precoUnitario: '', prazoEntrega: '' },
    { id: '2', produtoNome: 'Mouse Sem Fio', quantidade: '5', disponibilidade: '', precoUnitario: '', prazoEntrega: '' },
  ])

  const [itemModalOpen, setItemModalOpen] = useState(false)
  const [itemToEdit, setItemToEdit] = useState<any>(null)
  
  const [versao, setVersao] = useState(1)

  const handleEditItem = (item: any) => {
    setItemToEdit(item)
    setItemModalOpen(true)
  }

  const handleSaveItem = (updated: any) => {
    setItens(itens.map(i => i.id === updated.id ? updated : i))
    setItemModalOpen(false)
  }

  const handleSubmit = () => {
    toast.success('Proposta enviada com sucesso!')
    setVersao(v => v + 1)
  }

  const handleDraft = () => {
    toast.success('Rascunho salvo (Versão ' + versao + ')')
  }

  const totals = itens.reduce((acc, item) => {
    if (item.disponibilidade === 'Sim') {
      return acc + (Number(item.quantidade || 0) * Number(item.precoUnitario || 0))
    }
    return acc
  }, 0)

  return (
    <div className="page-container" style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <PageHeader
        title="Preenchimento de Proposta Comercial"
        description={`Cotação: COT-2026-089 | Comprador: Mariana Santos | Versão Atual: ${versao}`}
        primaryAction={{ label: 'Enviar Proposta', onClick: handleSubmit }}
        secondaryAction={{ label: 'Salvar Rascunho', onClick: handleDraft }}
      />
      
      <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '24px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#1e293b', margin: '0 0 16px 0' }}>Condições Gerais da Proposta</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
          <FormField label="Condição de Pagamento" type="select" value={form.condicaoPagamento} onChange={(v) => setForm({ ...form, condicaoPagamento: v })} options={[{ value: '', label: 'Selecione...' }, { value: '30 Dias', label: '30 Dias' }, { value: 'À Vista', label: 'À Vista' }]} />
          <FormField label="Modalidade de Frete">
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center', minHeight: '38px', fontSize: '14px', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input type="radio" value="0-CIF" checked={form.modalidadeFrete === '0-CIF'} onChange={(e) => setForm({ ...form, modalidadeFrete: e.target.value })} />
                0 - CIF
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input type="radio" value="1-FOB" checked={form.modalidadeFrete === '1-FOB'} onChange={(e) => setForm({ ...form, modalidadeFrete: e.target.value })} />
                1 - FOB
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input type="radio" value="2-Terceiros" checked={form.modalidadeFrete === '2-Terceiros'} onChange={(e) => setForm({ ...form, modalidadeFrete: e.target.value })} />
                2 - Terceiros
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input type="radio" value="3-ProprioRemetente" checked={form.modalidadeFrete === '3-ProprioRemetente'} onChange={(e) => setForm({ ...form, modalidadeFrete: e.target.value })} />
                3 - Próprio (Remetente)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input type="radio" value="4-ProprioDestinatario" checked={form.modalidadeFrete === '4-ProprioDestinatario'} onChange={(e) => setForm({ ...form, modalidadeFrete: e.target.value })} />
                4 - Próprio (Destinatário)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input type="radio" value="9-SemFrete" checked={form.modalidadeFrete === '9-SemFrete'} onChange={(e) => setForm({ ...form, modalidadeFrete: e.target.value })} />
                9 - Sem Frete
              </label>
            </div>
          </FormField>
          {form.modalidadeFrete === 'FOB' && (
            <FormField label="Transportadora (Opcional)" value={form.transportadoraNome} onChange={(v) => setForm({ ...form, transportadoraNome: v })} />
          )}
        </div>
        <div style={{ marginTop: '16px' }}>
          <FormField label="Observações Comerciais" value={form.observacoes} onChange={(v) => setForm({ ...form, observacoes: v })} />
        </div>
      </div>

      <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#1e293b', margin: 0 }}>Itens Solicitados</h3>
          <div style={{ fontSize: '16px', fontWeight: 600, color: '#0ea5e9' }}>Valor Total Previsto: R$ {totals.toFixed(2).replace('.', ',')}</div>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
            <tr>
              <th style={{ padding: "12px", fontWeight: 600, color: "#334155", width: "80px" }}>Nº Item</th>
                    <th style={{ padding: '12px', color: '#475569', fontWeight: 600 }}>Produto</th>
              <th style={{ padding: '12px', color: '#475569', fontWeight: 600 }}>Qtd</th>
              <th style={{ padding: '12px', color: '#475569', fontWeight: 600 }}>Disponível?</th>
              <th style={{ padding: '12px', color: '#475569', fontWeight: 600 }}>Preço Unit.</th>
              <th style={{ padding: '12px', color: '#475569', fontWeight: 600 }}>Prazo (Dias)</th>
              <th style={{ padding: '12px', color: '#475569', fontWeight: 600 }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {itens.map((item, idx) => (
              <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: "12px" }}>{idx + 1}</td>
                      <td style={{ padding: '12px' }}>{item.produtoNome}</td>
                <td style={{ padding: '12px' }}>{item.quantidade}</td>
                <td style={{ padding: '12px' }}>
                  <span style={{ color: item.disponibilidade === 'Sim' ? '#16a34a' : (item.disponibilidade === 'Não' ? '#dc2626' : '#94a3b8'), fontWeight: 600 }}>
                    {item.disponibilidade || 'Não Preenchido'}
                  </span>
                </td>
                <td style={{ padding: '12px' }}>{item.precoUnitario ? `R$ ${Number(item.precoUnitario).toFixed(2).replace('.', ',')}` : '—'}</td>
                <td style={{ padding: '12px' }}>{item.prazoEntrega || '—'}</td>
                <td style={{ padding: '12px' }}>
                  <button onClick={() => handleEditItem(item)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
                    <img src={IconeEditar} alt="Preencher" style={{ width: '16px' }} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <PreenchimentoItemModal
        isOpen={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        itemToEdit={itemToEdit}
        onSave={handleSaveItem}
      />
    </div>
  )
}

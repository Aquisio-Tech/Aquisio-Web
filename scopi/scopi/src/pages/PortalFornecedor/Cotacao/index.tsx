import { useState } from 'react'
import toast from 'react-hot-toast'
import PageHeader from '../../../components/PageHeader'
import FormField from '../../../components/FormField'
import PreenchimentoItemModal from './components/PreenchimentoItemModal'
import IconeEditar from '../../../assets/iconeEditar.svg'

export default function PortalCotacao() {
  const [form, setForm] = useState({
    condicaoPagamento: '',
    modalidadeFrete: '0-CIF',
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
      
      <div style={{ background: 'var(--color-surface)', padding: '24px', borderRadius: 'var(--radius-panel)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-panel)', marginBottom: '20px' }}>
        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '15px', fontWeight: 700, color: 'var(--color-text)', margin: '0 0 16px 0' }}>
          Condições Gerais da Proposta
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          <FormField
            label="Condição de Pagamento"
            type="select"
            value={form.condicaoPagamento}
            onChange={(v) => setForm({ ...form, condicaoPagamento: v })}
            options={[{ value: '', label: 'Selecione...' }, { value: '30 Dias', label: '30 Dias' }, { value: 'À Vista', label: 'À Vista' }]}
          />
          <FormField label="Modalidade de Frete">
            <div style={{ display: 'flex', gap: '14px', alignItems: 'center', minHeight: '38px', fontSize: '13px', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: 'var(--color-text)' }}>
                <input type="radio" value="0-CIF" checked={form.modalidadeFrete === '0-CIF'} onChange={(e) => setForm({ ...form, modalidadeFrete: e.target.value })} />
                0 - CIF
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: 'var(--color-text)' }}>
                <input type="radio" value="1-FOB" checked={form.modalidadeFrete === '1-FOB'} onChange={(e) => setForm({ ...form, modalidadeFrete: e.target.value })} />
                1 - FOB
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: 'var(--color-text)' }}>
                <input type="radio" value="2-Terceiros" checked={form.modalidadeFrete === '2-Terceiros'} onChange={(e) => setForm({ ...form, modalidadeFrete: e.target.value })} />
                2 - Terceiros
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: 'var(--color-text)' }}>
                <input type="radio" value="9-SemFrete" checked={form.modalidadeFrete === '9-SemFrete'} onChange={(e) => setForm({ ...form, modalidadeFrete: e.target.value })} />
                9 - Sem Frete
              </label>
            </div>
          </FormField>
          {form.modalidadeFrete === '1-FOB' && (
            <FormField label="Transportadora (Opcional)" value={form.transportadoraNome} onChange={(v) => setForm({ ...form, transportadoraNome: v })} />
          )}
        </div>
        <div style={{ marginTop: '16px' }}>
          <FormField label="Observações Comerciais" value={form.observacoes} onChange={(v) => setForm({ ...form, observacoes: v })} />
        </div>
      </div>

      <div style={{ background: 'var(--color-surface)', padding: '24px', borderRadius: 'var(--radius-panel)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-panel)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '15px', fontWeight: 700, color: 'var(--color-text)', margin: 0 }}>
            Itens Solicitados
          </h3>
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-primary)' }}>
            Valor Total Previsto: <span className="tabular-nums" style={{ fontWeight: 700 }}>R$ {totals.toFixed(2).replace('.', ',')}</span>
          </div>
        </div>
        <div style={{ overflowX: 'auto', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-control)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead style={{ background: 'var(--color-muted-surface)', borderBottom: '1px solid var(--color-border-strong)' }}>
              <tr>
                <th style={{ padding: '10px 14px', fontWeight: 700, color: '#475569', width: '70px' }}>Item</th>
                <th style={{ padding: '10px 14px', color: '#475569', fontWeight: 700 }}>Produto</th>
                <th style={{ padding: '10px 14px', color: '#475569', fontWeight: 700, textAlign: 'right' }}>Qtd</th>
                <th style={{ padding: '10px 14px', color: '#475569', fontWeight: 700 }}>Disponível?</th>
                <th style={{ padding: '10px 14px', color: '#475569', fontWeight: 700, textAlign: 'right' }}>Preço Unit.</th>
                <th style={{ padding: '10px 14px', color: '#475569', fontWeight: 700, textAlign: 'right' }}>Prazo (Dias)</th>
                <th style={{ padding: '10px 14px', color: '#475569', fontWeight: 700, textAlign: 'center', width: '60px' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((item, idx) => (
                <tr key={item.id} style={{ borderBottom: '1px solid var(--color-border)', height: '44px', background: idx % 2 === 1 ? 'var(--color-background)' : '#ffffff' }}>
                  <td style={{ padding: '10px 14px', color: 'var(--color-text-muted)' }}>{idx + 1}</td>
                  <td style={{ padding: '10px 14px', fontWeight: 500, color: 'var(--color-text)' }}>{item.produtoNome}</td>
                  <td className="tabular-nums" style={{ padding: '10px 14px', textAlign: 'right', color: 'var(--color-text)' }}>{item.quantidade}</td>
                  <td style={{ padding: '10px 14px' }}>
                    <span style={{
                      display: 'inline-block',
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-control)',
                      fontWeight: 600,
                      fontSize: '12px',
                      background: item.disponibilidade === 'Sim' ? 'var(--color-success-surface)' : item.disponibilidade === 'Não' ? 'var(--color-error-surface)' : 'var(--color-muted-surface)',
                      color: item.disponibilidade === 'Sim' ? 'var(--color-success)' : item.disponibilidade === 'Não' ? 'var(--color-error)' : 'var(--color-text-muted)',
                      border: `1px solid ${item.disponibilidade === 'Sim' ? 'var(--color-success-border)' : item.disponibilidade === 'Não' ? 'var(--color-error-border)' : 'var(--color-border)'}`
                    }}>
                      {item.disponibilidade || 'Pendente'}
                    </span>
                  </td>
                  <td className="tabular-nums" style={{ padding: '10px 14px', textAlign: 'right', color: 'var(--color-text)', fontWeight: 600 }}>
                    {item.precoUnitario ? `R$ ${Number(item.precoUnitario).toFixed(2).replace('.', ',')}` : '—'}
                  </td>
                  <td className="tabular-nums" style={{ padding: '10px 14px', textAlign: 'right', color: 'var(--color-text)' }}>
                    {item.prazoEntrega || '—'}
                  </td>
                  <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                    <button
                      onClick={() => handleEditItem(item)}
                      title="Preencher Item"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', borderRadius: 'var(--radius-control)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <img src={IconeEditar} alt="Preencher" style={{ width: '16px', height: '16px', filter: 'var(--filter-muted)' }} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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

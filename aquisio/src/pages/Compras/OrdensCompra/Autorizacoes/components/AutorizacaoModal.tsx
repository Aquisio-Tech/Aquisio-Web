import { useState } from 'react'
import toast from 'react-hot-toast'
import IconeAutorizarOC from '../../../../../assets/iconeAutorizarOC.svg'
import Modal from '../../../../../components/Modal'
import FormField from '../../../../../components/FormField'
import type { OrdemCompraView as OrdemCompra } from '../../../../../services/viewMappers'
import '../../../../Solicitacoes/Listagem/components/style.css'

interface AutorizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  ordem: OrdemCompra | null
  onAprovar: (id: string, obs: string) => Promise<void>
  onRejeitar: (id: string, obs: string) => Promise<void>
}

export default function AutorizacaoModal({ isOpen, onClose, ordem, onAprovar, onRejeitar }: AutorizacaoModalProps) {
  const [obs, setObs] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen || !ordem) return null

  const itens = (ordem.itens ?? []).map((item, index) => ({
    id: String(item.id ?? index),
    produtoNome: String(item.produto_nome ?? item.nome ?? '—'),
    quantidade: String(item.quantidade ?? 0),
    valorUnitario: Number(item.valor_unitario ?? item.preco_unitario ?? 0),
  }))
  const total = itens.reduce((acc, i) => acc + (Number(i.quantidade) * i.valorUnitario), 0)
  const totalFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total)

  const handleAction = async (action: 'aprovar' | 'rejeitar') => {
    try {
      setLoading(true)
      setError('')
      if (action === 'rejeitar' && !obs) {
        throw new Error('Justificativa é obrigatória para rejeitar.')
      }

      await new Promise(r => setTimeout(r, 400))
      
      if (action === 'aprovar') {
        await onAprovar(ordem.id, obs)
      } else {
        await onRejeitar(ordem.id, obs)
      }
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao processar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeAutorizarOC} title={`Analisar Ordem de Compra - ${ordem.codigo}`}
      primaryLabel="Aprovar"
      onPrimary={() => handleAction('aprovar')}
      secondaryLabel="Rejeitar"
      onSecondary={() => handleAction('rejeitar')}
      isLoading={loading}
      className="solicitacao-modal"
    >
      <div className="form-section">
        <h3 className="section-title">Dados da OC</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código" value={ordem.codigo} onChange={() => {}} disabled />
          <FormField label="Data" value={ordem.data} onChange={() => {}} disabled />
          <FormField label="Fornecedor" value={ordem.fornecedor} onChange={() => {}} disabled />
          <FormField label="Valor Total" value={ordem.valor} onChange={() => {}} disabled />
        </div>
      </div>

      <div className="form-section" style={{ marginTop: '24px' }}>
        <h3 className="section-title" style={{ marginBottom: '16px' }}>Itens da OC</h3>
        <div className="items-grid read-only">
          <div className="items-header" style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr' }}>
            <div>Produto / Serviço</div>
            <div>Qtd</div>
            <div>Vlr Unit</div>
            <div>Subtotal</div>
          </div>
          {itens.map((item) => {
            const v = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.valorUnitario)
            const sub = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.valorUnitario * parseInt(item.quantidade))
            return (
              <div className="item-row" key={item.id} style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr', padding: '8px' }}>
                <div className="item-readonly">{item.produtoNome}</div>
                <div className="item-readonly">{item.quantidade}</div>
                <div className="item-readonly">{v}</div>
                <div className="item-readonly">{sub}</div>
              </div>
            )
          })}
        </div>
        <div style={{ marginTop: '16px', textAlign: 'right', fontSize: '18px', fontWeight: 'bold' }}>
          Total da OC: {totalFormatado}
        </div>
      </div>

      <div className="form-section" style={{ marginTop: '24px' }}>
        <h3 className="section-title">Parecer (Opcional para aprovar, Obrigatório para rejeitar)</h3>
        <FormField
          label="Observações da Autorização"
          value={obs}
          onChange={setObs}
          placeholder="Motivo da aprovação/rejeição..."
        />
      </div>

      {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
    </Modal>
  )
}

import { useState } from 'react'
import PageHeader from '../../../components/PageHeader'
import StatusPill from '../../../components/StatusPill'
import toast from 'react-hot-toast'

function PortalOrdemCompra() {
  const [status, setStatus] = useState<'Pendente' | 'Aceita' | 'Recusada'>('Pendente')
  const [motivo, setMotivo] = useState('')

  const handleAceitar = () => {
    setStatus('Aceita')
    toast.success('Pedido confirmado com sucesso!')
  }

  const handleRecusar = () => {
    if (!motivo) {
      toast.error('Informe o motivo da recusa')
      return
    }
    setStatus('Recusada')
    toast.success('Pedido recusado.')
  }

  const pillVariant = status === 'Aceita' ? 'success' : status === 'Recusada' ? 'error' : 'warning'

  return (
    <div className="page-container" style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
      <PageHeader
        title="Portal do Fornecedor — Pedido de Compra #OC-2026-085"
        description="Confirme o recebimento deste pedido ou recuse-o justificando o motivo."
      />

      <div style={{ background: 'var(--color-surface)', padding: '24px', borderRadius: 'var(--radius-panel)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-panel)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text)' }}>Status Atual:</span>
          <StatusPill label={status} variant={pillVariant} />
        </div>
        
        {status === 'Pendente' && (
          <div style={{ marginTop: '20px' }}>
            <p style={{ margin: '0 0 16px', color: 'var(--color-text-muted)', fontSize: '13px', lineHeight: 1.5 }}>
              Por favor, valide os termos do pedido abaixo. Caso esteja de acordo com valores, prazos e condições, clique em Confirmar.
            </p>
            <button className="btn-secondary" style={{ marginBottom: '24px' }}>
              Download PDF do Pedido
            </button>
            
            <div style={{ display: 'flex', gap: '16px', borderTop: '1px solid var(--color-border)', paddingTop: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button className="btn-primary" onClick={handleAceitar}>Confirmar Pedido</button>
              
              <div style={{ display: 'flex', gap: '8px', flex: 1, minWidth: '280px' }}>
                <input 
                  type="text" 
                  placeholder="Motivo da recusa..." 
                  value={motivo} 
                  onChange={e => setMotivo(e.target.value)} 
                  style={{
                    flex: 1,
                    height: '36px',
                    padding: '0 12px',
                    border: '1px solid var(--color-border-strong)',
                    borderRadius: 'var(--radius-control)',
                    fontSize: '13px',
                    color: 'var(--color-text)',
                    background: 'var(--color-surface)',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
                <button className="btn-danger" onClick={handleRecusar}>Recusar</button>
              </div>
            </div>
          </div>
        )}
        {status === 'Recusada' && (
          <p style={{ color: 'var(--color-error)', margin: '16px 0 0', fontSize: '13px' }}>
            Você recusou este pedido pelo motivo: <strong>{motivo}</strong>
          </p>
        )}
        {status === 'Aceita' && (
          <p style={{ color: 'var(--color-success)', margin: '16px 0 0', fontSize: '13px', fontWeight: 500 }}>
            Pedido confirmado com sucesso! Você já pode prosseguir com a expedição e o faturamento.
          </p>
        )}
      </div>
    </div>
  )
}

export default PortalOrdemCompra

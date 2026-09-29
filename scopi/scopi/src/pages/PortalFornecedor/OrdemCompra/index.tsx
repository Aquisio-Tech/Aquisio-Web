import { useState } from 'react'
import PageHeader from '../../../components/PageHeader'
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

  return (
    <div className="page-container" style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
      <PageHeader
        title="Portal do Fornecedor — Pedido de Compra #OC-2026-085"
        description="Confirme o recebimento deste pedido ou recuse-o justificando o motivo."
      />

      <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <h3 style={{ marginTop: 0 }}>Status Atual: <span style={{ color: status === 'Aceita' ? 'green' : status === 'Recusada' ? 'red' : 'orange' }}>{status}</span></h3>
        
        {status === 'Pendente' && (
          <div style={{ marginTop: '24px' }}>
            <p>Por favor, valide os termos do pedido abaixo (PDF). Caso esteja de acordo, clique em Confirmar.</p>
            <button className="btn-secondary" style={{ marginBottom: '24px' }}>📄 Download PDF do Pedido</button>
            
            <div style={{ display: 'flex', gap: '16px', borderTop: '1px solid #eee', paddingTop: '24px' }}>
              <button className="btn-primary" onClick={handleAceitar}>Confirmar Pedido</button>
              
              <div style={{ display: 'flex', gap: '8px', flex: 1 }}>
                <input 
                  type="text" 
                  placeholder="Motivo da recusa..." 
                  value={motivo} 
                  onChange={e => setMotivo(e.target.value)} 
                  style={{ flex: 1, padding: '8px', border: '1px solid #ccc', borderRadius: '4px' }}
                />
                <button className="btn-danger" onClick={handleRecusar} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer' }}>Recusar</button>
              </div>
            </div>
          </div>
        )}
        {status === 'Recusada' && (
          <p style={{ color: '#ef4444' }}>Você recusou este pedido pelo motivo: <strong>{motivo}</strong></p>
        )}
        {status === 'Aceita' && (
          <p style={{ color: '#10b981' }}>Pedido confirmado! Você já pode prosseguir com o envio e faturamento.</p>
        )}
      </div>
    </div>
  )
}

export default PortalOrdemCompra

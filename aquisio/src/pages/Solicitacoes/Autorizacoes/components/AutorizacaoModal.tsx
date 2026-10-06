import { useState } from 'react'
import toast from 'react-hot-toast'
import IconeAutorizarSol from '../../../../assets/iconeAutorizarSol.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import type { SolicitacaoView as Solicitacao } from '../../../../services/viewMappers'
import '../../Listagem/components/style.css'

interface AutorizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  solicitacao: Solicitacao | null
  onAprovar: (id: string, obs: string) => Promise<void>
  onRejeitar: (id: string, obs: string) => Promise<void>
}

export default function AutorizacaoModal({ isOpen, onClose, solicitacao, onAprovar, onRejeitar }: AutorizacaoModalProps) {
  const [obs, setObs] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen || !solicitacao) return null

  // Mock
  const itens = [
    { id: '1', produtoNome: 'Produto A', quantidade: '10', centroCusto: 'CC-Vendas' },
    { id: '2', produtoNome: 'Produto B', quantidade: '5', centroCusto: 'CC-Operacoes' },
  ]

  const handleAction = async (action: 'aprovar' | 'rejeitar') => {
    try {
      setLoading(true)
      setError('')
      if (action === 'rejeitar' && !obs) {
        throw new Error('Justificativa é obrigatória para rejeitar.')
      }

      await new Promise(r => setTimeout(r, 400))
      
      if (action === 'aprovar') {
        await onAprovar(solicitacao.id, obs)
      } else {
        await onRejeitar(solicitacao.id, obs)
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
      icon={IconeAutorizarSol} title={`Analisar Solicitação - ${solicitacao.codigo}`}
      primaryLabel="Aprovar"
      onPrimary={() => handleAction('aprovar')}
      secondaryLabel="Rejeitar"
      onSecondary={() => handleAction('rejeitar')}
      isLoading={loading}
      className="solicitacao-modal"
    >
      <div className="form-section">
        <h3 className="section-title">Dados da Solicitação</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Código" value={solicitacao.codigo} onChange={() => {}} disabled />
          <FormField label="Data" value={solicitacao.data} onChange={() => {}} disabled />
          <FormField label="Departamento" value={solicitacao.departamento} onChange={() => {}} disabled />
          <FormField label="Solicitante" value={solicitacao.solicitante} onChange={() => {}} disabled />
        </div>
      </div>

      <div className="form-section" style={{ marginTop: '24px' }}>
        <h3 className="section-title" style={{ marginBottom: '16px' }}>Itens Solicitados</h3>
        <div className="items-grid read-only">
          <div className="items-header">
            <div>Produto / Serviço</div>
            <div>Quantidade</div>
            <div>Centro de Custo</div>
          </div>
          {itens.map((item, idx) => (
            <div className="item-row" key={item.id} style={{ gridTemplateColumns: '2fr 1fr 1fr' }}>
              <div className="item-readonly">{item.produtoNome}</div>
              <div className="item-readonly">{item.quantidade}</div>
              <div className="item-readonly">{item.centroCusto}</div>
            </div>
          ))}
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

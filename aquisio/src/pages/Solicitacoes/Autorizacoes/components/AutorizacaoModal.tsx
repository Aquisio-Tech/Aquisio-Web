import { useState, useEffect } from 'react'
import IconeAutorizarSol from '../../../../assets/iconeAutorizarSol.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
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

  const handleClose = () => {
    setObs('')
    setError('')
    onClose()
  }

  useEffect(() => {
    if (isOpen) {
      setObs('')
      setError('')
    }
  }, [isOpen])

  if (!isOpen || !solicitacao) return null

  const itens = solicitacao.itens || []

  const handleAction = async (action: 'aprovar' | 'rejeitar') => {
    try {
      setLoading(true)
      setError('')
      if (action === 'rejeitar' && !obs.trim()) {
        throw new Error('Justificativa/Parecer é obrigatório para rejeitar.')
      }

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
      width="950px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection title="1. Dados da Solicitação" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
            <FormField label="Código" value={solicitacao.codigo} onChange={() => {}} disabled />
            <FormField label="Data" value={solicitacao.data} onChange={() => {}} disabled />
            <FormField label="Departamento" value={solicitacao.departamento} onChange={() => {}} disabled />
            <FormField label="Solicitante" value={solicitacao.solicitante} onChange={() => {}} disabled />
          </div>
          <div style={{ marginTop: '16px' }}>
            <FormField label="Justificativa do Solicitante" value={solicitacao.justificativa || '—'} onChange={() => {}} disabled />
          </div>
        </AccordionSection>

        <AccordionSection title="2. Itens Solicitados" defaultOpen={true} badge={`${itens.length} item(ns)`}>
          <div style={{ paddingTop: '6px' }}>
            {itens.length === 0 ? (
              <div style={{ padding: '24px', textAlign: 'center', background: '#f8fafc', borderRadius: '8px', color: '#64748b' }}>
                Nenhum item cadastrado nesta solicitação.
              </div>
            ) : (
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
                  <thead style={{ background: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
                    <tr>
                      <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '80px' }}>Nº Item</th>
                      <th style={{ padding: '12px', fontWeight: 600, color: '#334155' }}>Produto</th>
                      <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '120px' }}>Qtd</th>
                      <th style={{ padding: '12px', fontWeight: 600, color: '#334155', width: '200px' }}>Observação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itens.map((item: any, idx: number) => (
                      <tr key={item.id || idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '12px' }}>{idx + 1}</td>
                        <td style={{ padding: '12px' }}>{item.produtoNome}</td>
                        <td style={{ padding: '12px' }}>{item.quantidade}</td>
                        <td style={{ padding: '12px' }}>{item.observacao || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </AccordionSection>

        <AccordionSection title="3. Parecer da Autorização" defaultOpen={true}>
          <div style={{ paddingTop: '6px' }}>
            <FormField
              label="Observações da Autorização"
              value={obs}
              onChange={setObs}
              placeholder="Motivo da aprovação/rejeição (obrigatório para rejeitar)..."
            />
          </div>
        </AccordionSection>
      </div>

      {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
    </Modal>
  )
}

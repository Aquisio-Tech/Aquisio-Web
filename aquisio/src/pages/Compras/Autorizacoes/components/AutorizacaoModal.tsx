import { useState, useEffect } from 'react'
import IconeAutorizarOC from '../../../../assets/iconeAutorizarOC.svg'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import type { OrdemCompraView as OrdemCompra } from '../../../../services/viewMappers'
import '../../../Solicitacoes/Listagem/components/style.css'

interface AutorizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  ordemCompra: OrdemCompra | null
  onAprovar: (id: string, obs: string) => Promise<void>
  onRejeitar: (id: string, obs: string) => Promise<void>
}

export default function AutorizacaoModal({ isOpen, onClose, ordemCompra, onAprovar, onRejeitar }: AutorizacaoModalProps) {
  const [obs, setObs] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmarAcao, setConfirmarAcao] = useState<null | 'aprovar' | 'rejeitar'>(null)

  const handleClose = () => {
    setObs('')
    setError('')
    setConfirmarAcao(null)
    onClose()
  }

  useEffect(() => {
    if (isOpen) {
      setObs('')
      setError('')
      setConfirmarAcao(null)
    }
  }, [isOpen])

  if (!isOpen || !ordemCompra) return null

  const itens = (ordemCompra.rawOrdem?.itens || ordemCompra.itens || []) as Array<Record<string, any>>

  const solicitarAcao = (action: 'aprovar' | 'rejeitar') => {
    setError('')
    if (action === 'rejeitar' && !obs.trim()) {
      setError('Justificativa/Parecer é obrigatório para rejeitar ou cancelar a ordem de compra.')
      return
    }
    setConfirmarAcao(action)
  }

  const handleAction = async (action: 'aprovar' | 'rejeitar') => {
    try {
      setLoading(true)
      setError('')
      if (action === 'aprovar') {
        await onAprovar(ordemCompra.id, obs)
      } else {
        await onRejeitar(ordemCompra.id, obs)
      }
      setConfirmarAcao(null)
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao processar autorização')
      setConfirmarAcao(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      icon={IconeAutorizarOC}
      title={`Analisar e Autorizar Ordem de Compra — ${ordemCompra.codigo}`}
      primaryLabel="Autorizar Ordem"
      onPrimary={() => solicitarAcao('aprovar')}
      secondaryLabel="Rejeitar / Cancelar"
      onSecondary={() => solicitarAcao('rejeitar')}
      isLoading={loading}
      className="solicitacao-modal"
      width="950px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection title="1. Dados Gerais da Ordem de Compra" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
            <FormField label="Número / Código" value={ordemCompra.codigo} disabled />
            <FormField label="Data de Emissão" value={ordemCompra.data} disabled />
            <FormField label="Fornecedor" value={ordemCompra.fornecedor || '—'} disabled />
            <FormField label="Condição de Pagamento" value={ordemCompra.condicaoPagamento || '—'} disabled />
            <FormField label="Valor Total" value={ordemCompra.valor} disabled />
            <FormField label="Status Atual" value={ordemCompra.status} disabled />
          </div>
          {ordemCompra.observacao && (
            <div style={{ marginTop: '16px' }}>
              <FormField label="Observação da Capa" value={ordemCompra.observacao} disabled />
            </div>
          )}
        </AccordionSection>

        <AccordionSection title="2. Itens da Ordem de Compra" defaultOpen={true} badge={`${itens.length} item(ns)`}>
          <div style={{ paddingTop: '6px' }}>
            {itens.length === 0 ? (
              <div style={{ padding: '24px', textAlign: 'center', background: '#f8fafc', borderRadius: '8px', color: '#64748b' }}>
                Nenhum item vinculado a esta ordem de compra.
              </div>
            ) : (
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                  <thead style={{ background: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
                    <tr>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '70px' }}>Nº Item</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>Produto</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '90px' }}>Qtd</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '120px' }}>Preço Unit.</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '120px' }}>Subtotal</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '100px' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itens.map((item: any, idx: number) => {
                      const qtd = Number(item.quantidade ?? 1)
                      const preco = Number(item.preco_unitario ?? 0)
                      const sub = qtd * preco
                      const prodNome = item.produto?.nome ?? item.produtoNome ?? item.produto_nome ?? `Item #${idx + 1}`
                      return (
                        <tr key={item.id || idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '10px 12px' }}>{idx + 1}</td>
                          <td style={{ padding: '10px 12px', fontWeight: 500 }}>{prodNome}</td>
                          <td style={{ padding: '10px 12px' }}>{qtd}</td>
                          <td style={{ padding: '10px 12px' }}>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(preco)}</td>
                          <td style={{ padding: '10px 12px', fontWeight: 600 }}>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(sub)}</td>
                          <td style={{ padding: '10px 12px' }}>
                            <span style={{ padding: '2px 8px', borderRadius: '4px', fontSize: '12px', background: '#e0f2fe', color: '#0369a1' }}>
                              {item.status || 'Pendente'}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </AccordionSection>

        <AccordionSection title="3. Parecer da Autorização" defaultOpen={true}>
          <div style={{ paddingTop: '6px' }}>
            <FormField
              label="Observações do Gerente / Parecer"
              value={obs}
              onChange={setObs}
              placeholder="Descreva o parecer de autorização (obrigatório se rejeitar/cancelar)..."
            />
          </div>
        </AccordionSection>
      </div>

      {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
    </Modal>
    <ConfirmDialog
      isOpen={confirmarAcao !== null}
      title={
        confirmarAcao === 'rejeitar'
          ? `Rejeitar e cancelar a ${ordemCompra.codigo}?`
          : `Autorizar a ${ordemCompra.codigo}?`
      }
      message={
        confirmarAcao === 'rejeitar'
          ? 'A ordem de compra será cancelada com a justificativa informada e não poderá ser reaberta.'
          : `Ao confirmar a autorização (${ordemCompra.valor}) para ${ordemCompra.fornecedor || 'o fornecedor'}, a ordem ficará liberada para envio e encaminhada por e-mail.`
      }
      confirmLabel={confirmarAcao === 'rejeitar' ? 'Rejeitar ordem' : 'Autorizar ordem'}
      cancelLabel="Voltar"
      isDestructive={confirmarAcao === 'rejeitar'}
      isLoading={loading}
      onConfirm={() => {
        if (confirmarAcao) void handleAction(confirmarAcao)
      }}
      onCancel={() => {
        if (!loading) setConfirmarAcao(null)
      }}
    />
    </>
  )
}

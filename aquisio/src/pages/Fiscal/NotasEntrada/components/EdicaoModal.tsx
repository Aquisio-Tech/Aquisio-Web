import { useState, useEffect } from 'react'
import IconeNotas from '../../../../assets/iconeNotas.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import NotasEntradaItensTabelaModal from './NotasEntradaItensTabelaModal'
import type { NotaEntradaView as NotaEntrada } from '../../../../services/viewMappers'
import '../../../Solicitacoes/Listagem/components/style.css'

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  nota: NotaEntrada | null
  onSave: (id: string, data: Partial<NotaEntrada>) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onHistory?: () => void
}

export default function EdicaoModal({ isOpen, onClose, nota, onSave, onOpenLookup, onHistory }: EdicaoModalProps) {
  const [form, setForm] = useState({
    ordemCompraNome: '',
    fornecedorNome: '',
    numeroNfe: '',
    serie: '',
    dataEmissao: '',
    chaveAcesso: '',
    dataEntrada: '',
    naturezaOperacao: '',
    modalidadeFrete: '',
    transportadora: '',
    status: '',
  })
  
  const [itens, setItens] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [feedbackMessage, setFeedbackMessage] = useState('')

  // Item Modal state
  const [itensTabelaOpen, setItensTabelaOpen] = useState(false)

  const resetToNota = () => {
    if (nota) {
      setForm({
        ordemCompraNome: nota.ordemCompra,
        fornecedorNome: nota.fornecedor,
        numeroNfe: nota.nfe,
        serie: nota.serie,
        dataEmissao: nota.dataEmissao,
        chaveAcesso: nota.chaveAcesso || '',
        dataEntrada: nota.dataEntrada || '',
        naturezaOperacao: nota.naturezaOperacao || '',
        modalidadeFrete: nota.modalidadeFrete || '',
        transportadora: nota.transportadora || '',
        status: nota.status,
      })
      setItens((nota.itens ?? []).map((item, index) => ({
        id: String(item.id ?? index),
        numeroItemXml: String(item.numero_item_xml ?? index + 1),
        produtoXml: String(item.descricao ?? item.produto_nome ?? '—'),
        quantidadeXml: String(item.quantidade ?? 0),
        valorUnitarioXml: String(item.preco_unitario ?? 0),
        ocVinculada: item.ordem_compra_id ? String(item.ordem_compra_id) : '',
        ocVinculadaId: item.ordem_compra_id ? String(item.ordem_compra_id) : '',
        itemOcVinculado: String(item.ordem_compra_item_id ?? ''),
        itemOcVinculadoId: String(item.ordem_compra_item_id ?? ''),
        status: item.ordem_compra_item_id ? 'Lançado' : 'Não Lançado',
      })))
    } else {
      setForm({
        ordemCompraNome: '',
        fornecedorNome: '',
        numeroNfe: '',
        serie: '',
        dataEmissao: '',
        chaveAcesso: '',
        dataEntrada: '',
        naturezaOperacao: '',
        modalidadeFrete: '',
        transportadora: '',
        status: '',
      })
      setItens([])
    }
    setError('')
    setFieldErrors({})
    setConfirmOpen(false)
    setFeedbackOpen(false)
  }

  useEffect(() => {
    if (isOpen && nota) {
      resetToNota()
    }
  }, [nota, isOpen])

  const handleClose = () => {
    resetToNota()
    onClose()
  }

  if (!isOpen || !nota) return null

  const handleSaveItem = (updated: any) => {
    if (Array.isArray(updated)) {
      setItens(updated)
      const allLancados = updated.length > 0 && updated.every((i: any) => i.status === 'Lançado')
      if (allLancados) {
        setForm(prev => ({ ...prev, status: 'Lançada' }))
      }
    } else {
      setItens(prev => prev.map(i => i.id === updated.id ? updated : i))
    }
  }

  const handleSubmit = async (overrideStatus?: string | React.MouseEvent) => {
    const pendentes = itens.filter(i => i.status === 'Não Lançado')
    const allLancados = itens.length > 0 && pendentes.length === 0
    let targetStatus = typeof overrideStatus === 'string' ? overrideStatus : (allLancados ? 'Lançada' : form.status)
    const apiStatus = targetStatus === 'Cancelada' ? 'cancelada' : (allLancados ? 'lancada' : 'nao_lancada')

    try {
      setLoading(true)
      setError('')

      await onSave(nota.id, {
        status: apiStatus as any,
        ordemCompra: form.ordemCompraNome,
        itens: itens.map(i => ({
          id: i.id,
          produto_id: i.produtoId || null,
          descricao: i.produtoXml,
          quantidade: parseFloat(String(i.quantidadeXml)) || 1,
          preco_unitario: parseFloat(String(i.valorUnitarioXml)) || 0,
          ordem_compra_item_id: i.itemOcVinculadoId ? Number(i.itemOcVinculadoId) : (Number(i.itemOcVinculado) || null),
          numero_item_xml: parseInt(String(i.numeroItemXml)) || 1,
        })) as any,
      })

      setFeedbackMessage(targetStatus === 'Cancelada' ? 'Nota fiscal cancelada com sucesso!' : (allLancados ? 'Itens vinculados e nota fiscal lançada com sucesso!' : 'Nota fiscal atualizada com sucesso!'))
      setFeedbackOpen(true)
    } catch (err: any) {
      setError(err.message || 'Erro ao editar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Modal
        isOpen={isOpen && !feedbackOpen}
        onClose={handleClose}
        icon={IconeNotas}
        title={`Capa da NF-e - ${nota.nfe}`}
        onHistory={onHistory}
        isLoading={loading}
        width="950px"
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={() => setItensTabelaOpen(true)}>
                Gerenciar Itens ({itens.length})
              </button>
              <button
                type="button"
                className={`ui-modal__btn ${form.status === 'Cancelada' ? 'ui-modal__btn--primary' : 'ui-modal__btn--danger'}`}
                onClick={() => setConfirmOpen(true)}
                disabled={loading}
              >
                {form.status === 'Cancelada' ? 'Reabrir' : 'Cancelar Capa'}
              </button>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={handleClose} disabled={loading}>
                Cancelar
              </button>
              <button type="button" className="ui-modal__btn ui-modal__btn--primary" onClick={handleSubmit} disabled={loading}>
                <span className="ui-modal__btn-plus">{loading ? '' : '+'}</span>
                {loading ? 'Aguarde...' : 'Salvar'}
              </button>
            </div>
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <AccordionSection title="1. Identificação Geral da NF-e" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Chave de Acesso" value={form.chaveAcesso} disabled />
              <FormField label="Número NFe" value={form.numeroNfe} disabled />
              <FormField label="Série" value={form.serie} disabled />
              <FormField label="Fornecedor (XML)" value={form.fornecedorNome} disabled />
              <FormField label="Status da Nota" value={form.status} disabled />
            </div>
          </AccordionSection>

          <AccordionSection title="2. Emissão, Transporte & Dados Fiscais" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Data de Emissão" value={form.dataEmissao} disabled />
              <FormField label="Data de Entrada" value={form.dataEntrada} disabled />
              <FormField label="Natureza da Operação" value={form.naturezaOperacao} disabled />
              <FormField label="Modalidade Frete" value={form.modalidadeFrete} disabled />
              <FormField label="Transportadora" value={form.transportadora} disabled />
            </div>
          </AccordionSection>
        </div>

        {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px', background: '#fef2f2', padding: '10px 14px', borderRadius: '6px' }}>{error}</div>}
      </Modal>

      <NotasEntradaItensTabelaModal 
        isOpen={itensTabelaOpen} 
        onClose={() => setItensTabelaOpen(false)} 
        itens={itens}
        onSaveItem={handleSaveItem} 
        onOpenLookup={onOpenLookup} 
      />

      <ConfirmDialog
        isOpen={confirmOpen}
        title={`${form.status === 'Cancelada' ? 'Reabrir' : 'Cancelar'} Capa da NF-e`}
        message={`Tem certeza que deseja ${form.status === 'Cancelada' ? 'reabrir' : 'cancelar'} esta capa de nota fiscal?`}
        confirmLabel={form.status === 'Cancelada' ? 'Reabrir' : 'Cancelar Capa'}
        isDestructive={form.status !== 'Cancelada'}
        isLoading={loading}
        onConfirm={() => handleSubmit(form.status === 'Cancelada' ? 'Não Lançada' : 'Cancelada')}
        onCancel={() => setConfirmOpen(false)}
      />

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        title="NF-e Atualizada!"
        message={feedbackMessage || `A nota fiscal ${nota.nfe} foi atualizada com sucesso.`}
        onClose={handleClose}
      />
    </>
  )
}

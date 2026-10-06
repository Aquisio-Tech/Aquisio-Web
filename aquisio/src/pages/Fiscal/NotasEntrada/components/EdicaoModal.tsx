import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeNotas from '../../../../assets/iconeNotas.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import NotasEntradaItensTabelaModal from './NotasEntradaItensTabelaModal'
import type { NotaEntradaView as NotaEntrada } from '../../../../services/viewMappers'
import '../../../Solicitacoes/Listagem/components/style.css'

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  nota: NotaEntrada | null
  onSave: (id: string, data: Partial<NotaEntrada>) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
}

export default function EdicaoModal({ isOpen, onClose, nota, onSave, onOpenLookup }: EdicaoModalProps) {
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
  const [divergenceAlertOpen, setDivergenceAlertOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Item Modal state
  const [itensTabelaOpen, setItensTabelaOpen] = useState(false)

  useEffect(() => {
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
      setItens([
        { id: '1', numeroItemXml: '1', produtoXml: 'NOTEBOOK DELL INSPIRON', quantidadeXml: '2', valorUnitarioXml: '4500.00', ocVinculada: '', itemOcVinculado: '', status: 'Não Lançado' },
        { id: '2', numeroItemXml: '2', produtoXml: 'MOUSE SEM FIO LOGITECH', quantidadeXml: '5', valorUnitarioXml: '150.00', ocVinculada: '', itemOcVinculado: '', status: 'Não Lançado' }
      ])
      setConfirmOpen(false)
    }
  }, [nota])

  if (!isOpen || !nota) return null

  const handleSaveItem = (itemData: any) => {
    setItens(itens.map(i => i.id === itemData.id ? itemData : i))
  }

  const handleSubmit = async (overrideStatus?: string | React.MouseEvent) => {
    const targetStatus = typeof overrideStatus === 'string' ? overrideStatus : form.status;

    const errors: Record<string, string> = {}
    if (!form.ordemCompraNome) errors.ordemCompraNome = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setConfirmOpen(false)
      return
    }

    try {
      setLoading(true)
      setError('')
      
      const pendentes = itens.filter(i => i.status === 'Não Lançado')
      if (pendentes.length > 0 && targetStatus === 'Lançada') {
        throw new Error('Todos os itens devem ser vinculados (De-Para) e ter status Lançado antes de lançar a nota.')
      }

      // Check for divergences
      if (targetStatus === 'Lançada' && !overrideStatus && itens.some(i => i.ocVinculada)) {
        // Mock a divergence check based on the items
        const hasDivergence = itens.some(i => i.precoNF !== i.precoOC || i.qtdNF !== i.qtdOC);
        // For testing purposes, we'll force a divergence if not explicitly ignored
        if (hasDivergence || itens.length > 0) { 
           setDivergenceAlertOpen(true)
           setLoading(false)
           return
        }
      }
      
      await new Promise(r => setTimeout(r, 400))
      
      toast.success(targetStatus === 'Cancelada' ? 'Nota cancelada com sucesso!' : 'Nota atualizada com sucesso!')
      await onSave(nota.id, { status: targetStatus as any, ordemCompra: form.ordemCompraNome })
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao editar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        icon={IconeNotas} title={`Capa da NF-e - ${nota.nfe}`}
        isLoading={loading}
        width="950px"
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={() => setItensTabelaOpen(true)}>Gerenciar Itens</button>
              <button
                type="button"
                className={`ui-modal__btn ${form.status === 'Cancelada' ? 'ui-modal__btn--primary' : 'ui-modal__btn--danger'}`}
                onClick={() => setConfirmOpen(true)}
                disabled={loading}
              >
                {form.status === 'Cancelada' ? 'Reabrir' : 'Excluir Capa'}
              </button>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={onClose} disabled={loading}>Fechar</button>
              <button type="button" className="ui-modal__btn ui-modal__btn--primary" onClick={handleSubmit} disabled={loading}>
                <span className="ui-modal__btn-plus">{loading ? '' : '+'}</span>
                {loading ? 'Aguarde...' : 'Salvar'}
              </button>
            </div>
          </div>
        }
      >
        <div className="form-section">
          <h3 className="section-title">Capa da NF-e</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <FormField label="Chave de Acesso" value={form.chaveAcesso} disabled />
            <FormField label="Número NFe" value={form.numeroNfe} disabled />
            <FormField label="Série" value={form.serie} disabled />
            <FormField label="Data de Emissão" value={form.dataEmissao} disabled />
            <FormField label="Data de Entrada" value={form.dataEntrada} disabled />
            <FormField label="Natureza da Operação" value={form.naturezaOperacao} disabled />
            <FormField label="Modalidade Frete" value={form.modalidadeFrete} disabled />
            <FormField label="Transportadora" value={form.transportadora} disabled />
            <FormField label="Fornecedor (XML)" value={form.fornecedorNome} disabled />

            <FormField
              label="Status"
              type="select"
              value={form.status}
              onChange={(v) => setForm({ ...form, status: v })}
              options={[
                { value: 'Não Lançada', label: 'Não Lançada' },
                { value: 'Lançada', label: 'Lançada' },
                { value: 'Cancelada', label: 'Cancelada' },
              ]}
            />
          </div>
        </div>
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
        title={`${form.status === 'Cancelada' ? 'Reabrir' : 'Excluir'} Capa`}
        message={`Tem certeza que deseja ${form.status === 'Cancelada' ? 'reabrir' : 'excluir'} esta capa de nota fiscal?`}
        confirmLabel={form.status === 'Cancelada' ? 'Reabrir' : 'Excluir Capa'}
        isDestructive={form.status !== 'Cancelada'}
        isLoading={loading}
        onConfirm={() => handleSubmit(form.status === 'Cancelada' ? 'Não Lançada' : 'Cancelada')}
        onCancel={() => setConfirmOpen(false)}
      />

      <ConfirmDialog
        isOpen={divergenceAlertOpen}
        title="Divergências Encontradas"
        message="Atenção! Foram encontradas divergências (preço, quantidade ou NCM) entre a Nota Fiscal e a Ordem de Compra. Deseja ignorar e lançar mesmo assim?"
        confirmLabel="Ignorar e Lançar"
        isDestructive={true}
        isLoading={loading}
        onConfirm={() => {
          setDivergenceAlertOpen(false);
          handleSubmit('Lançada');
        }}
        onCancel={() => setDivergenceAlertOpen(false)}
      />
    </>
  )
}

import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeCondPagamento from '../../../../assets/iconeCondPagamento.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import type { CondicaoPagamentoView as CondicaoPagamento } from '../../../../services/viewMappers'

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  condicao: CondicaoPagamento | null
  onSave: (id: string, data: Partial<CondicaoPagamento>) => Promise<void>
  onHistory?: () => void
}

export default function EdicaoModal({ isOpen, onClose, condicao, onSave, onHistory }: EdicaoModalProps) {
  const [form, setForm] = useState({
    descricao: '',
    qtdParcelas: '',
    diasParcelas: '',
    status: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (isOpen && condicao) {
      setForm({
        descricao: condicao.descricao,
        qtdParcelas: condicao.qtdParcelas?.toString() || '',
        diasParcelas: condicao.diasParcelas?.toString() || '',
        status: (condicao.status as string) || 'Ativo',
      })
      setError('')
      setFieldErrors({})
    }
  }, [isOpen, condicao])

  if (!isOpen || !condicao) return null

  const handleSubmit = async (overrideStatus?: string | React.MouseEvent) => {
    const targetStatus = typeof overrideStatus === 'string' ? overrideStatus : form.status;
    
    const errors: Record<string, string> = {}
    if (!form.descricao) errors.descricao = 'Campo obrigatório'
    if (!form.qtdParcelas) errors.qtdParcelas = 'Campo obrigatório'
    if (!form.diasParcelas) errors.diasParcelas = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return
try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.descricao || !form.qtdParcelas || !form.diasParcelas) {
        throw new Error('Preencha os campos obrigatórios')
      }
      
      await new Promise(r => setTimeout(r, 300))

      if (targetStatus === 'Inativo' && form.status !== 'Inativo') {
        toast.success('Cadastro inativado com sucesso!')
      } else if (targetStatus === 'Ativo' && form.status !== 'Ativo') {
        toast.success('Cadastro reativado com sucesso!')
      } else {
        toast.success('Cadastro editado com sucesso!')
      }
            await onSave(condicao.id, {
        descricao: form.descricao,
        qtdParcelas: Number(form.qtdParcelas),
        diasParcelas: form.diasParcelas,
        status: targetStatus as any,
      })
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
      icon={IconeCondPagamento} title="Edição de Condição de Pagamento"
      isLoading={loading}
      onHistory={onHistory}
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
          <button
            type="button"
            className={`ui-modal__btn ${form.status === 'Ativo' ? 'ui-modal__btn--danger' : 'ui-modal__btn--primary'}`}
            onClick={() => setConfirmOpen(true)}
          >
            {form.status === 'Ativo' ? 'Inativar' : 'Ativar'}
          </button>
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
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <FormField label="Código" value={condicao.codigo} disabled />
        <FormField label="Status" value={form.status} disabled />
                <FormField
          label="Descrição" required error={fieldErrors.descricao}
          value={form.descricao}
          onChange={(v) => setForm({ ...form, descricao: v })}
        />
        <FormField
          label="Quantidade de Parcelas" required error={fieldErrors.qtdParcelas}
          type="number"
          value={form.qtdParcelas}
          onChange={(v) => setForm({ ...form, qtdParcelas: v })}
        />
        <FormField
          label="Dias das Parcelas" required error={fieldErrors.diasParcelas}
          value={form.diasParcelas}
          onChange={(v) => setForm({ ...form, diasParcelas: v })}
        />

      </div>
      {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
    </Modal>
  
      <ConfirmDialog
        isOpen={confirmOpen}
        title={`${form.status === 'Ativo' ? 'Inativar' : 'Ativar'} Cadastro`}
        message={`Tem certeza que deseja ${form.status === 'Ativo' ? 'inativar' : 'ativar'} este item? ${form.status === 'Ativo' ? 'Ele não aparecerá em novas buscas.' : ''}`}
        confirmLabel={form.status === 'Ativo' ? 'Inativar' : 'Ativar'}
        isDestructive={form.status === 'Ativo'}
        isLoading={loading}
        onConfirm={() => handleSubmit(form.status === 'Ativo' ? 'Inativo' : 'Ativo')}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  )
}

import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeProdutos from '../../../../assets/iconeProdutos.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import type { ProdutoView as Produto } from '../../../../services/viewMappers'

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  produto: Produto | null
  onSave: (id: string, data: Partial<Produto>) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onHistory?: () => void
}

export default function EdicaoModal({ isOpen, onClose, produto, onSave, onOpenLookup, onHistory }: EdicaoModalProps) {
  const [form, setForm] = useState({
    descricao: '',
    categoriaNome: '',
    categoriaId: '',
    unidadeNome: '',
    ncm: '',
    precoEstimado: '',
    status: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (isOpen && produto) {
      setForm({
        descricao: produto.descricao,
        categoriaNome: produto.categoria,
        categoriaId: produto.categoriaId || '',
        unidadeNome: produto.unidade,
        ncm: produto.ncm || '',
        precoEstimado: produto.precoEstimado || '',
        status: (produto.status as string) || 'Ativo',
      })
      setError('')
      setFieldErrors({})
    }
  }, [isOpen, produto])

  if (!isOpen || !produto) return null

  const handleSubmit = async (overrideStatus?: string | React.MouseEvent) => {
    const targetStatus = typeof overrideStatus === 'string' ? overrideStatus : form.status;
    
    const errors: Record<string, string> = {}
    if (!form.descricao) errors.descricao = 'Campo obrigatório'
    if (!form.categoriaNome) errors.categoriaNome = 'Campo obrigatório'
    if (!form.unidadeNome) errors.unidadeNome = 'Campo obrigatório'
    if (!form.unidadeNome) errors.unidadeNome = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return
try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.descricao || !form.categoriaNome || !form.unidadeNome) {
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
            await onSave(produto.id, {
        descricao: form.descricao,
        categoria: form.categoriaNome,
        categoriaId: form.categoriaId,
        unidade: form.unidadeNome,
        ncm: form.ncm,
        precoEstimado: form.precoEstimado,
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
      icon={IconeProdutos} title="Edição de Produto/Serviço"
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
        <FormField label="Código" value={produto.codigo} disabled />
        <FormField label="Status" value={form.status} disabled />
                <FormField
          label="Descrição" required error={fieldErrors.descricao}
          value={form.descricao}
          onChange={(v) => setForm({ ...form, descricao: v })}
        />
        <FormField
          label="Categoria" required error={fieldErrors.categoriaNome}
          type="lookup"
          value={form.categoriaNome}
          onChange={(v) => setForm({ ...form, categoriaNome: v, categoriaId: '' })}
          placeholder="Buscar categoria..."
          lookupEntity="categorias"
              onLookup={() => {
            onOpenLookup('categorias', (id, display) => {
              setForm(prev => ({ ...prev, categoriaNome: display, categoriaId: id }))
            })
          }}
              onLookupMatch={(id, display) => setForm(prev => ({ ...prev, categoriaNome: display || prev.categoriaNome, categoriaId: id || prev.categoriaId }))}
        />
        <FormField
          label="Unidade de Medida" required error={fieldErrors.unidadeNome}
          type="lookup"
          value={form.unidadeNome}
          onChange={(v) => setForm({ ...form, unidadeNome: v })}
          placeholder="Buscar unidade..."
          lookupEntity="unidadesMedida"
              onLookup={() => {
            onOpenLookup('unidadesMedida', (_id, display) => {
              setForm(prev => ({ ...prev, unidadeNome: display }))
            })
          }}
              onLookupMatch={(_id, display) => setForm(prev => ({ ...prev, unidadeNome: display || prev.unidadeNome }))}
        />
        <FormField
          label="NCM"
          value={form.ncm}
          onChange={(v) => setForm({ ...form, ncm: v })}
        />
        <FormField
          label="Preço Estimado"
          value={form.precoEstimado}
          onChange={(v) => setForm({ ...form, precoEstimado: v })}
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

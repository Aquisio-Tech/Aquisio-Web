import { useState, useEffect } from 'react'
import IconeProdutos from '../../../../assets/iconeProdutos.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import type { ProdutoView as Produto } from '../../../../services/viewMappers'
import { extractFormErrors, FormAlert } from '../../../../utils/formErrors'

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
    unidadeId: '',
    ncm: '',
    precoEstimado: '',
    status: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [justActivated, setJustActivated] = useState(false)

  useEffect(() => {
    if (isOpen && produto) {
      setForm({
        descricao: produto.descricao,
        categoriaNome: produto.categoria,
        categoriaId: produto.categoriaId || '',
        unidadeNome: produto.unidade,
        unidadeId: produto.unidadeId || '',
        ncm: produto.ncm || '',
        precoEstimado: produto.precoEstimado || '',
        status: (produto.status as string) || 'Ativo',
      })
      setError('')
      setFieldErrors({})
      setFeedbackOpen(false)
      setJustActivated(false)
    }
  }, [isOpen, produto])

  if (!isOpen || !produto) return null

  const handleClose = () => {
    if (produto) {
      setForm({
        descricao: produto.descricao,
        categoriaNome: produto.categoria,
        categoriaId: produto.categoriaId || '',
        unidadeNome: produto.unidade,
        unidadeId: produto.unidadeId || '',
        ncm: produto.ncm || '',
        precoEstimado: produto.precoEstimado || '',
        status: (produto.status as string) || 'Ativo',
      })
    }
    setError('')
    setFieldErrors({})
    setConfirmOpen(false)
    setFeedbackOpen(false)
    onClose()
  }

  const handleSubmit = async (overrideStatus?: string | React.MouseEvent) => {
    const targetStatus = typeof overrideStatus === 'string' ? overrideStatus : form.status
    
    const errors: Record<string, string> = {}
    if (!form.descricao) errors.descricao = 'Campo obrigatório'
    if (!form.categoriaNome) errors.categoriaNome = 'Campo obrigatório'
    if (!form.unidadeNome) errors.unidadeNome = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setConfirmOpen(false)
      return
    }

    try {
      setLoading(true)
      setError('')
      setFieldErrors({})
      if (!form.descricao || !form.categoriaNome || !form.unidadeNome) {
        throw new Error('Preencha os campos obrigatórios')
      }
      
      await onSave(produto.id, {
        descricao: form.descricao,
        categoria: form.categoriaNome,
        categoriaId: form.categoriaId,
        unidade: form.unidadeNome,
        unidadeId: form.unidadeId,
        ncm: form.ncm,
        precoEstimado: form.precoEstimado,
        status: targetStatus as any,
      })

      setConfirmOpen(false)
      if (targetStatus === 'Inativo' && form.status !== 'Inativo') {
        setJustActivated(false)
        setFeedbackMessage(`O produto "${form.descricao}" foi inativado.`)
      } else if (targetStatus === 'Ativo' && form.status !== 'Ativo') {
        setForm((prev) => ({ ...prev, status: 'Ativo' }))
        setJustActivated(true)
        setFeedbackMessage(`O produto "${form.descricao}" foi reativado com sucesso. Agora você pode editar os dados caso deseje.`)
      } else {
        setJustActivated(false)
        setFeedbackMessage(`Os dados do produto "${form.descricao}" foram atualizados com sucesso.`)
      }
      setFeedbackOpen(true)
    } catch (err: any) {
      setConfirmOpen(false)
      const { fieldErrors: parsedFields, generalError } = extractFormErrors(err)
      setFieldErrors(parsedFields)
      setError(generalError || '')
    } finally {
      setLoading(false)
    }
  }

  const isInactive = form.status === 'Inativo'

  return (
    <>
      <Modal
        isOpen={isOpen && !feedbackOpen}
        onClose={handleClose}
        icon={IconeProdutos}
        title={`Edição de Produto/Serviço - ${produto.codigo}`}
        isLoading={loading}
        onHistory={onHistory}
        width="680px"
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
              <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={handleClose} disabled={loading}>Fechar</button>
              {!isInactive && (
                <button type="button" className="ui-modal__btn ui-modal__btn--primary" onClick={handleSubmit} disabled={loading}>
                  <span className="ui-modal__btn-plus">{loading ? '' : '+'}</span>
                  {loading ? 'Aguarde...' : 'Salvar'}
                </button>
              )}
            </div>
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Identificação do Produto / Serviço" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField label="Código" value={produto.codigo} disabled />
              <FormField label="Status" value={form.status} disabled />
              <FormField
                label="Descrição"
                required
                disabled={isInactive}
                error={fieldErrors.descricao}
                value={form.descricao}
                onChange={(v) => {
                  setForm({ ...form, descricao: v })
                  if (fieldErrors.descricao) setFieldErrors(prev => ({ ...prev, descricao: '' }))
                }}
              />
              <FormField
                label="Categoria"
                required
                disabled={isInactive}
                error={fieldErrors.categoriaNome || fieldErrors.categoriaId || fieldErrors.categoria}
                type="lookup"
                value={form.categoriaNome}
                onChange={(v) => {
                  setForm({ ...form, categoriaNome: v, categoriaId: '' })
                  if (fieldErrors.categoriaNome || fieldErrors.categoriaId || fieldErrors.categoria) {
                    setFieldErrors(prev => ({ ...prev, categoriaNome: '', categoriaId: '', categoria: '' }))
                  }
                }}
                placeholder="Buscar categoria..."
                lookupEntity="categorias"
                onLookup={() => {
                  onOpenLookup('categorias', (id, display) => {
                    setForm(prev => ({ ...prev, categoriaNome: display, categoriaId: id }))
                    setFieldErrors(prev => ({ ...prev, categoriaNome: '', categoriaId: '', categoria: '' }))
                  })
                }}
                onLookupMatch={(id, display) => {
                  setForm(prev => ({ ...prev, categoriaNome: display || prev.categoriaNome, categoriaId: id || prev.categoriaId }))
                  setFieldErrors(prev => ({ ...prev, categoriaNome: '', categoriaId: '', categoria: '' }))
                }}
              />
            </div>
          </AccordionSection>

          <AccordionSection title="2. Detalhes Fiscais & Preço Estimado" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="Unidade de Medida"
                required
                disabled={isInactive}
                error={fieldErrors.unidadeNome || fieldErrors.unidadeId || fieldErrors.unidade}
                type="lookup"
                value={form.unidadeNome}
                onChange={(v) => {
                  setForm({ ...form, unidadeNome: v })
                  if (fieldErrors.unidadeNome || fieldErrors.unidadeId || fieldErrors.unidade) {
                    setFieldErrors(prev => ({ ...prev, unidadeNome: '', unidadeId: '', unidade: '' }))
                  }
                }}
                placeholder="Buscar unidade..."
                lookupEntity="unidadesMedida"
                onLookup={() => {
                  onOpenLookup('unidadesMedida', (id, display) => {
                    setForm(prev => ({ ...prev, unidadeNome: display, unidadeId: id }))
                    setFieldErrors(prev => ({ ...prev, unidadeNome: '', unidadeId: '', unidade: '' }))
                  })
                }}
                onLookupMatch={(id, display) => {
                  setForm(prev => ({ ...prev, unidadeNome: display || prev.unidadeNome, unidadeId: id || prev.unidadeId }))
                  setFieldErrors(prev => ({ ...prev, unidadeNome: '', unidadeId: '', unidade: '' }))
                }}
              />
              <FormField
                label="NCM"
                disabled={isInactive}
                value={form.ncm}
                onChange={(v) => setForm({ ...form, ncm: v })}
              />
              <FormField
                label="Preço Estimado"
                disabled={isInactive}
                value={form.precoEstimado}
                onChange={(v) => setForm({ ...form, precoEstimado: v })}
              />
            </div>
          </AccordionSection>
        </div>
        <FormAlert message={error} />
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

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={() => {
          setFeedbackOpen(false)
          if (justActivated) {
            setJustActivated(false)
            return
          }
          handleClose()
        }}
        title={justActivated ? 'Produto Reativado!' : 'Produto Atualizado!'}
        message={feedbackMessage}
        durationSeconds={3}
      />
    </>
  )
}

import { useState, useEffect } from 'react'
import IconeProdutos from '../../../../assets/iconeProdutos.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import { maskBrl } from '../../../../utils/masks'
import { extractFormErrors, FormAlert } from '../../../../utils/formErrors'

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
}

export default function CadastroModal({ isOpen, onClose, onSave, onOpenLookup }: CadastroModalProps) {
  const [form, setForm] = useState({
    codigo: '',
    descricao: '',
    categoriaNome: '',
    categoriaId: '',
    unidadeNome: '',
    unidadeId: '',
    ncm: '',
    precoEstimado: '',
    status: 'Ativo',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setForm({
        codigo: '',
        descricao: '',
        categoriaNome: '',
        categoriaId: '',
        unidadeNome: '',
        unidadeId: '',
        ncm: '',
        precoEstimado: '',
        status: 'Ativo',
      })
      setError('')
      setFieldErrors({})
      setFeedbackOpen(false)
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = async () => {
    const errors: Record<string, string> = {}
    if (!form.descricao) errors.descricao = 'Campo obrigatório'
    if (!form.categoriaNome) errors.categoriaNome = 'Campo obrigatório'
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
      await onSave({
        codigo: form.codigo,
        descricao: form.descricao,
        categoria: form.categoriaNome,
        categoriaId: form.categoriaId,
        unidade: form.unidadeNome,
        unidadeId: form.unidadeId,
        ncm: form.ncm,
        precoEstimado: form.precoEstimado || 'R$ 0,00',
        status: form.status,
      })
      setFeedbackOpen(true)
    } catch (err: any) {
      const { fieldErrors: parsedFields, generalError } = extractFormErrors(err)
      setFieldErrors(parsedFields)
      setError(generalError || '')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setForm({
      codigo: '',
      descricao: '',
      categoriaNome: '',
      categoriaId: '',
      unidadeNome: '',
      unidadeId: '',
      ncm: '',
      precoEstimado: '',
      status: 'Ativo',
    })
    setError('')
    setFieldErrors({})
    setFeedbackOpen(false)
    onClose()
  }

  return (
    <>
      <Modal
        isOpen={isOpen && !feedbackOpen}
        onClose={handleClose}
        icon={IconeProdutos}
        title="Cadastro de Produto/Serviço"
        onPrimary={handleSubmit}
        primaryLabel="Cadastrar"
        secondaryLabel="Fechar"
        onSecondary={handleClose}
        isLoading={loading}
        width="680px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Identificação do Produto / Serviço" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="Código"
                value={form.codigo}
                onChange={(v) => setForm({ ...form, codigo: v })}
                placeholder="Gerado automaticamente"
                disabled
              />
              <FormField label="Status" value="Ativo" disabled />
              <FormField
                label="Descrição"
                required
                error={fieldErrors.descricao}
                value={form.descricao}
                onChange={(v) => {
                  setForm({ ...form, descricao: v })
                  if (fieldErrors.descricao) setFieldErrors(prev => ({ ...prev, descricao: '' }))
                }}
                placeholder="Ex: Notebook Dell"
              />
              <FormField
                label="Categoria"
                required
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
                error={fieldErrors.unidadeNome || fieldErrors.unidadeId || fieldErrors.unidade}
                type="lookup"
                value={form.unidadeNome}
                onChange={(v) => {
                  setForm({ ...form, unidadeNome: v, unidadeId: '' })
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
                value={form.ncm}
                onChange={(v) => setForm({ ...form, ncm: v })}
                placeholder="Ex: 1234.56.78"
              />
              <FormField
                label="Preço Estimado"
                value={form.precoEstimado}
                onChange={(v) => setForm({ ...form, precoEstimado: maskBrl(v) })}
                placeholder="R$ 0,00"
              />
            </div>
          </AccordionSection>
        </div>
        <FormAlert message={error} />
      </Modal>

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={handleClose}
        title="Cadastro Concluído com Sucesso!"
        message={`O produto/serviço "${form.descricao}" foi cadastrado no sistema.`}
        durationSeconds={4}
      />
    </>
  )
}

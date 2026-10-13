import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeProdutos from '../../../../assets/iconeProdutos.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import { maskBrl } from '../../../../utils/masks'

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
        ncm: form.ncm,
        precoEstimado: form.precoEstimado || 'R$ 0,00',
        status: form.status,
      })
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeProdutos} title="Cadastro de Produto/Serviço"
      onPrimary={handleSubmit}
      primaryLabel="Salvar"
      secondaryLabel="Fechar"
      onSecondary={onClose}
      isLoading={loading}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <FormField
          label="Código"
          value={form.codigo}
          onChange={(v) => setForm({ ...form, codigo: v })}
          placeholder="Gerado automaticamente"
        disabled />
        <FormField label="Status" value="Ativo" disabled />
                <FormField
          label="Descrição" required error={fieldErrors.descricao}
          value={form.descricao}
          onChange={(v) => setForm({ ...form, descricao: v })}
          placeholder="Ex: Notebook Dell"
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
          onChange={(v) => setForm({ ...form, unidadeNome: v, unidadeId: '' })}
          placeholder="Buscar unidade..."
          lookupEntity="unidadesMedida"
              onLookup={() => {
            onOpenLookup('unidadesMedida', (id, display) => {
              setForm(prev => ({ ...prev, unidadeNome: display, unidadeId: id }))
            })
          }}
              onLookupMatch={(id, display) => setForm(prev => ({ ...prev, unidadeNome: display || prev.unidadeNome, unidadeId: id || prev.unidadeId }))}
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
      {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
    </Modal>
  )
}

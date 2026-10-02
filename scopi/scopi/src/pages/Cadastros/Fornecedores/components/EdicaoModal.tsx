import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeFornecedores from '../../../../assets/iconeFornecedores.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import ConfirmDialog from '../../../../components/ConfirmDialog'

const maskDocument = (value: string, type: string) => { const d = value.replace(/\D/g, '').slice(0, type === 'CNPJ' ? 14 : 11); return type === 'CPF' ? d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2') : d.replace(/(\d{2})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1/$2').replace(/(\d{4})(\d{1,2})$/, '$1-$2') }
const maskPhone = (value: string) => { const d = value.replace(/\D/g, '').slice(0, 11); return d.length > 10 ? d.replace(/(\d{2})(\d{5})(\d{1,4})/, '($1) $2-$3') : d.replace(/(\d{2})(\d{4})(\d{1,4})/, '($1) $2-$3') }
const maskCep = (value: string) => value.replace(/\D/g, '').slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2')

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  fornecedor: any
  onSave: (id: string, data: any) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onHistory?: () => void
}

export default function EdicaoModal({ isOpen, onClose, fornecedor, onSave, onOpenLookup, onHistory }: EdicaoModalProps) {
  const [form, setForm] = useState({
    codigo: '',
    tipoEmpresa: 'Matriz',
    matrizVinculadaId: '',
    matrizVinculadaNome: '',
    documentoTipo: 'CNPJ',
    documento: '',
    razaoSocial: '',
    nomeFantasia: '',
    inscricaoEstadual: '',
    email: '',
    telefone: '',
    responsavelNome: '',
    categorias: [] as {id: string, nome: string}[],
    cep: '',
    logradouro: '',
    numero: '',
    complemento: '',
    bairro: '',
    pais: 'Brasil',
    estado: '',
    cidade: '',
    status: 'Ativo',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [confirmOpen, setConfirmOpen] = useState(false)

  useEffect(() => {
    if (isOpen && fornecedor) {
      setForm({
        codigo: fornecedor.codigo || '',
        tipoEmpresa: fornecedor.tipoEmpresa || 'Matriz',
        matrizVinculadaId: fornecedor.matrizVinculadaId || '',
        matrizVinculadaNome: fornecedor.matrizVinculadaNome || '',
        documentoTipo: fornecedor.documentoTipo || 'CNPJ',
        documento: fornecedor.documento || fornecedor.cnpj || '',
        razaoSocial: fornecedor.razaoSocial || '',
        nomeFantasia: fornecedor.nomeFantasia || '',
        inscricaoEstadual: fornecedor.inscricaoEstadual || '',
        email: fornecedor.email || '',
        telefone: fornecedor.telefone || '',
        responsavelNome: fornecedor.responsavelNome || '',
        categorias: fornecedor.categorias || (fornecedor.categoria ? [{ id: 'cat-0', nome: fornecedor.categoria }] : []),
        cep: fornecedor.cep || '',
        logradouro: fornecedor.logradouro || '',
        numero: fornecedor.numero || '',
        complemento: fornecedor.complemento || '',
        bairro: fornecedor.bairro || '',
        pais: fornecedor.pais || 'Brasil',
        estado: fornecedor.estado || '',
        cidade: fornecedor.cidade || '',
        status: fornecedor.status || 'Ativo',
      })
      setError('')
      setFieldErrors({})
      setConfirmOpen(false)
    }
  }, [isOpen, fornecedor])

  const handleCepBlur = async () => {
    const cep = form.cep?.replace(/\D/g, '')
    if (cep && cep.length === 8) {
      try {
        const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
        const data = await res.json()
        if (!data.erro) {
          setForm(prev => ({
            ...prev,
            logradouro: data.logradouro,
            bairro: data.bairro,
            cidade: data.localidade,
            estado: data.uf,
            pais: 'Brasil'
          }))
        }
      } catch (err) {
        console.error('Erro ao buscar CEP', err)
      }
    }
  }

  if (!isOpen) return null

  const handleSubmit = async (overrideStatus?: string | React.MouseEvent) => {
    const targetStatus = typeof overrideStatus === 'string' ? overrideStatus : form.status;

    const errors: Record<string, string> = {}
    if (!form.documento) errors.documento = 'Campo obrigatório'
    if (!form.razaoSocial) errors.razaoSocial = 'Campo obrigatório'
    if (!form.email) errors.email = 'Campo obrigatório'
    if (!form.telefone) errors.telefone = 'Campo obrigatório'
    if (form.categorias.length === 0) errors.categorias = 'Pelo menos uma categoria é obrigatória'
    if (form.tipoEmpresa === 'Filial' && !form.matrizVinculadaNome) errors.matrizVinculadaNome = 'Campo obrigatório'
    
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setConfirmOpen(false)
      return
    }
    
    try {
      setLoading(true)
      setError('')
      
      await new Promise(r => setTimeout(r, 300))
      
      await onSave(fornecedor.id, {
        ...form,
        cnpj: form.documento,
        categoria: form.categorias.map(c => c.nome).join(', '),
        status: targetStatus as any,
      })
      toast.success('Edição efetuada com sucesso!')
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao editar')
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveCategoria = (idx: number) => {
    const newCats = [...form.categorias]
    newCats.splice(idx, 1)
    setForm({ ...form, categorias: newCats })
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        icon={IconeFornecedores} title="Edição de Fornecedor"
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
          <FormField label="Código" value={form.codigo} disabled />
          <FormField label="Status" value={form.status} disabled />
          
          <FormField label="Tipo de Empresa" type="select" value={form.tipoEmpresa} onChange={(v) => setForm({ ...form, tipoEmpresa: v })} options={[{value: 'Matriz', label: 'Matriz'}, {value: 'Filial', label: 'Filial'}]} />
          {form.tipoEmpresa === 'Filial' ? (
            <FormField label="Matriz Vinculada" required error={fieldErrors.matrizVinculadaNome} type="lookup" value={form.matrizVinculadaNome} onChange={(v) => setForm({ ...form, matrizVinculadaNome: v })} placeholder="Buscar matriz..." lookupEntity="fornecedores"
              onLookup={() => onOpenLookup('fornecedores', (id, display) => setForm({ ...form, matrizVinculadaId: id, matrizVinculadaNome: display }))} />
          ) : (
            <div />
          )}

          <div style={{ display: 'flex', gap: '8px' }}>
            <FormField style={{ flex: '0 0 100px' }} label="Doc." type="select" value={form.documentoTipo} onChange={(v) => setForm({ ...form, documentoTipo: v })} options={[{value: 'CNPJ', label: 'CNPJ'}, {value: 'CPF', label: 'CPF'}]} />
             <FormField style={{ flex: 1 }} label="Documento" required error={fieldErrors.documento} value={form.documento} onChange={(v) => setForm({ ...form, documento: maskDocument(v, form.documentoTipo) })} placeholder={form.documentoTipo === 'CNPJ' ? '00.000.000/0000-00' : '000.000.000-00'} inputMode="numeric" />
          </div>
          <FormField label="Razão Social" required error={fieldErrors.razaoSocial} value={form.razaoSocial} onChange={(v) => setForm({ ...form, razaoSocial: v })} />
          
          <FormField label="Nome Fantasia" value={form.nomeFantasia} onChange={(v) => setForm({ ...form, nomeFantasia: v })} />
          <FormField label="Inscrição Estadual" value={form.inscricaoEstadual} onChange={(v) => setForm({ ...form, inscricaoEstadual: v })} />
          
          <FormField label="E-mail" required error={fieldErrors.email} value={form.email} onChange={(v) => setForm({ ...form, email: v })} placeholder="contato@empresa.com" />
           <FormField label="Telefone" required error={fieldErrors.telefone} value={form.telefone} onChange={(v) => setForm({ ...form, telefone: maskPhone(v) })} placeholder="(00) 0000-0000" inputMode="tel" />
          <div style={{ gridColumn: '1 / -1' }}>
            <FormField label="Nome do Responsável (Atendimento)" value={form.responsavelNome} onChange={(v) => setForm({ ...form, responsavelNome: v })} />
          </div>
        </div>

        <h4 style={{ marginTop: '24px', marginBottom: '16px', color: '#1e293b', fontSize: '15px' }}>Categorias</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <FormField label="Adicionar Categoria" required error={fieldErrors.categorias} type="lookup" value="" onChange={() => {}} placeholder="Buscar categoria..." lookupEntity="categorias"
              onLookup={() => {
            onOpenLookup('categorias', (id, display) => {
              if (!form.categorias.find(c => c.id === id)) {
                setForm({ ...form, categorias: [...form.categorias, { id, nome: display }] })
              }
            })
          }} />
          {form.categorias.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
              {form.categorias.map((cat, idx) => (
                <span key={cat.id} style={{ background: '#e2e8f0', color: '#334155', padding: '4px 12px', borderRadius: '16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {cat.nome}
                  <button type="button" onClick={() => handleRemoveCategoria(idx)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', fontSize: '14px', lineHeight: 1 }}>&times;</button>
                </span>
              ))}
            </div>
          )}
        </div>

        <h4 style={{ marginTop: '24px', marginBottom: '16px', color: '#1e293b', fontSize: '15px' }}>Endereço</h4>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
           <FormField label="CEP" value={form.cep} onChange={(v) => setForm({ ...form, cep: maskCep(v) })} onBlur={handleCepBlur} inputMode="numeric" />
          <FormField label="Logradouro" value={form.logradouro} onChange={(v) => setForm({ ...form, logradouro: v })} />
          <FormField label="Número" value={form.numero} onChange={(v) => setForm({ ...form, numero: v })} />
          <FormField label="Complemento" value={form.complemento} onChange={(v) => setForm({ ...form, complemento: v })} />
          <FormField label="Bairro" value={form.bairro} onChange={(v) => setForm({ ...form, bairro: v })} />
          <FormField label="País" value={form.pais} onChange={(v) => setForm({ ...form, pais: v })} />
          <FormField label="Estado (UF)" value={form.estado} onChange={(v) => setForm({ ...form, estado: v })} />
          <FormField label="Cidade" value={form.cidade} onChange={(v) => setForm({ ...form, cidade: v })} />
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

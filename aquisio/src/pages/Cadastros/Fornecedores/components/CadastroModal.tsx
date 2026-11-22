import { useState, useEffect, useRef } from 'react'
import toast from 'react-hot-toast'
import IconeFornecedores from '../../../../assets/iconeFornecedores.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import { lookupCep } from '../../../../services/viacepService'
import { lookupCnpj } from '../../../../services/cnpjService'
import { maskCpfCnpj, maskTelefone, maskCep, onlyDigits } from '../../../../utils/masks'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import { extractFormErrors, FormAlert } from '../../../../utils/formErrors'
import './fornecedorForms.css'

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onOpenLookupMulti?: (entity: string, selectedItems: {id: string, display: string}[], multiCb: (items: any[]) => void) => void
}

const INITIAL_FORM = {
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
}

export default function CadastroModal({ isOpen, onClose, onSave, onOpenLookup, onOpenLookupMulti }: CadastroModalProps) {
  const [form, setForm] = useState(INITIAL_FORM)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [cepLoading, setCepLoading] = useState(false)
  const [cepError, setCepError] = useState('')
  const [cnpjLoading, setCnpjLoading] = useState(false)
  const [cnpjError, setCnpjError] = useState('')
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const cepRequest = useRef<AbortController | null>(null)
  const cnpjRequest = useRef<AbortController | null>(null)

  useEffect(() => {
    if (isOpen) {
      setForm(INITIAL_FORM)
      setError('')
      setFieldErrors({})
      setCepError('')
      setCnpjError('')
      setFeedbackOpen(false)
    }
  }, [isOpen])

  const handleCnpjBlur = async () => {
    const cnpj = onlyDigits(form.documento)
    if (form.documentoTipo !== 'CNPJ' || cnpj.length !== 14) return
    cnpjRequest.current?.abort()
    const controller = new AbortController()
    cnpjRequest.current = controller
    setCnpjLoading(true)
    setCnpjError('')
    try {
      const company = await lookupCnpj(cnpj, controller.signal)
      if (!company || controller.signal.aborted) return
      setForm((current) => ({ ...current,
        razaoSocial: current.razaoSocial || company.razao_social || '', nomeFantasia: current.nomeFantasia || company.nome_fantasia || '',
        logradouro: current.logradouro || company.logradouro || '', numero: current.numero || company.numero || '', complemento: current.complemento || company.complemento || '',
        bairro: current.bairro || company.bairro || '', cidade: current.cidade || company.municipio || '', estado: current.estado || company.uf || '', cep: current.cep || maskCep(company.cep || ''), telefone: current.telefone || maskTelefone(company.telefone || '')
      }))
    } catch (cause) { if ((cause as Error).name !== 'AbortError') setCnpjError('Consulta de CNPJ indisponível. Você pode continuar o cadastro manualmente.') } finally { if (!controller.signal.aborted) setCnpjLoading(false) }
  }

  const handleCepBlur = async () => {
    const cep = onlyDigits(form.cep)
    if (cep.length === 8) {
      cepRequest.current?.abort()
      const controller = new AbortController()
      cepRequest.current = controller
      setCepLoading(true); setCepError('')
      try {
        const data = await lookupCep(cep, controller.signal)
        if (data) {
          setForm(prev => ({
            ...prev,
            logradouro: data.logradouro,
            bairro: data.bairro,
            cidade: data.localidade,
            estado: data.uf,
            pais: 'Brasil'
          }))
        } else setCepError('CEP não encontrado. Você pode preencher o endereço manualmente.')
      } catch (err) { if ((err as Error).name !== 'AbortError') setCepError('Não foi possível consultar o CEP. Preencha o endereço manualmente.')
      } finally { if (!controller.signal.aborted) setCepLoading(false) }
    }
  }

  if (!isOpen) return null

  const handleSubmit = async () => {
    const errors: Record<string, string> = {}
    if (!form.documento) errors.documento = 'Campo obrigatório'
    if (!form.razaoSocial) errors.razaoSocial = 'Campo obrigatório'
    if (!form.email) errors.email = 'Campo obrigatório'
    if (!form.telefone) errors.telefone = 'Campo obrigatório'
    if (form.categorias.length === 0) errors.categorias = 'Pelo menos uma categoria é obrigatória'
    if (form.tipoEmpresa === 'Filial' && !form.matrizVinculadaNome) errors.matrizVinculadaNome = 'Campo obrigatório'
    
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return
    
    try {
      setLoading(true)
      setError('')
      setCepError('')
      setCnpjError('')
      await onSave(form)
      setFeedbackOpen(true)
    } catch (err: any) {
      const { fieldErrors: parsedFields, generalError } = extractFormErrors(err)
      setFieldErrors(parsedFields)
      setError(generalError || '')
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveCategoria = (idx: number) => {
    const newCats = [...form.categorias]
    newCats.splice(idx, 1)
    setForm({ ...form, categorias: newCats })
  }

  const handleClose = () => {
    setForm(INITIAL_FORM)
    setError('')
    setFieldErrors({})
    setCepError('')
    setCnpjError('')
    setFeedbackOpen(false)
    onClose()
  }

  return (
    <>
      <Modal
        isOpen={isOpen && !feedbackOpen}
        onClose={handleClose}
        icon={IconeFornecedores}
        title="Cadastro de Fornecedor"
        onPrimary={handleSubmit}
        primaryLabel="Cadastrar"
        secondaryLabel="Fechar"
        onSecondary={handleClose}
        isLoading={loading}
        width="900px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Identificação e Dados Gerais" defaultOpen={true}>
          <div className="fornecedor-form-grid">
            <FormField label="Código" value={form.codigo} onChange={() => {}} placeholder="Gerado automaticamente" disabled />
            <FormField label="Status" value="Ativo" disabled />
            
            <FormField label="Tipo de Empresa" type="select" value={form.tipoEmpresa} onChange={(v) => setForm({ ...form, tipoEmpresa: v, ...(v === 'Matriz' ? { matrizVinculadaId: '', matrizVinculadaNome: '' } : {}) })} options={[{value: 'Matriz', label: 'Matriz'}, {value: 'Filial', label: 'Filial'}]} />
            {form.tipoEmpresa === 'Filial' ? (
              <FormField label="Matriz Vinculada" required error={fieldErrors.matrizVinculadaNome} type="lookup" value={form.matrizVinculadaNome} onChange={(v) => setForm({ ...form, matrizVinculadaNome: v })} placeholder="Buscar matriz..." lookupEntity="fornecedores"
                  onLookup={() => onOpenLookup('fornecedores', (id, display) => setForm({ ...form, matrizVinculadaId: id, matrizVinculadaNome: display }))}
                  onLookupMatch={(id, display) => setForm(prev => ({ ...prev, matrizVinculadaId: id, matrizVinculadaNome: display || prev.matrizVinculadaNome }))} />
            ) : (
              <div />
            )}

            <div style={{ display: 'flex', gap: '8px' }}>
              <FormField style={{ flex: '0 0 80px' }} label="Doc." type="select" value={form.documentoTipo} onChange={(v) => setForm({ ...form, documentoTipo: v })} options={[{value: 'CNPJ', label: 'CNPJ'}, {value: 'CPF', label: 'CPF'}]} />
              <FormField style={{ flex: 1 }} label="Documento" required error={fieldErrors.documento || fieldErrors.cnpj || fieldErrors.cpf} value={form.documento} onChange={(v) => {
                setForm({ ...form, documento: maskCpfCnpj(v, form.documentoTipo as 'CPF' | 'CNPJ') })
                if (fieldErrors.documento || fieldErrors.cnpj || fieldErrors.cpf) setFieldErrors(prev => ({ ...prev, documento: '', cnpj: '', cpf: '' }))
              }} onBlur={handleCnpjBlur} placeholder={form.documentoTipo === 'CNPJ' ? '00.000.000/0000-00' : '000.000.000-00'} inputMode="numeric" />
            </div>
            <FormField label="Razão Social" required error={fieldErrors.razaoSocial} value={form.razaoSocial} onChange={(v) => {
              setForm({ ...form, razaoSocial: v })
              if (fieldErrors.razaoSocial) setFieldErrors(prev => ({ ...prev, razaoSocial: '' }))
            }} />
            
            <FormField label="Nome Fantasia" value={form.nomeFantasia} onChange={(v) => setForm({ ...form, nomeFantasia: v })} />
            <FormField label="Inscrição Estadual" value={form.inscricaoEstadual} onChange={(v) => setForm({ ...form, inscricaoEstadual: v })} />
            
            <FormField label="E-mail" required error={fieldErrors.email} value={form.email} onChange={(v) => {
              setForm({ ...form, email: v })
              if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: '' }))
            }} placeholder="contato@empresa.com" />
            <FormField label="Telefone" required error={fieldErrors.telefone} value={form.telefone} onChange={(v) => {
              setForm({ ...form, telefone: maskTelefone(v) })
              if (fieldErrors.telefone) setFieldErrors(prev => ({ ...prev, telefone: '' }))
            }} placeholder="(00) 0000-0000" inputMode="tel" />
            <div style={{ gridColumn: '1 / -1' }}>
              <FormField label="Nome do Responsável (Atendimento)" value={form.responsavelNome} onChange={(v) => setForm({ ...form, responsavelNome: v })} />
            </div>
          </div>
        </AccordionSection>

        <AccordionSection title="2. Categorias de Fornecimento" defaultOpen={true} badge={`${form.categorias.length} vinculada(s)`}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <FormField label="Adicionar Categorias" required error={fieldErrors.categorias} type="lookup" value="" onChange={() => {}} placeholder="Buscar categorias..." lookupEntity="categorias"
                  onLookup={() => {
              if (onOpenLookupMulti) {
                onOpenLookupMulti('categorias', form.categorias.map(c => ({ id: c.id, display: c.nome })), (items) => {
                  setForm({ ...form, categorias: items.map(i => ({ id: i.id, nome: i.display })) })
                })
              }
            }} />
            {form.categorias.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                {form.categorias.map((cat, idx) => (
                  <span key={cat.id} style={{ background: '#e2e8f0', color: '#334155', padding: '4px 12px', borderRadius: '16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {cat.nome}
                    <button type="button" aria-label={`Remover categoria ${cat.nome}`} onClick={() => handleRemoveCategoria(idx)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', fontSize: '14px', lineHeight: 1 }}>&times;</button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </AccordionSection>

        <AccordionSection title="3. Endereço e Localização" defaultOpen={true}>
          <div className="fornecedor-form-grid">
            <FormField label="CEP" value={form.cep} onChange={(v) => setForm({ ...form, cep: maskCep(v) })} onBlur={handleCepBlur} inputMode="numeric" />
            <FormField label="Logradouro" value={form.logradouro} onChange={(v) => setForm({ ...form, logradouro: v })} />
            <FormField label="Número" value={form.numero} onChange={(v) => setForm({ ...form, numero: v })} />
            <FormField label="Complemento" value={form.complemento} onChange={(v) => setForm({ ...form, complemento: v })} />
            <FormField label="Bairro" value={form.bairro} onChange={(v) => setForm({ ...form, bairro: v })} />
            <FormField label="País" value={form.pais} onChange={(v) => setForm({ ...form, pais: v })} />
            <FormField label="Estado (UF)" value={form.estado} onChange={(v) => setForm({ ...form, estado: v })} />
            <FormField label="Cidade" value={form.cidade} onChange={(v) => setForm({ ...form, cidade: v })} />
          </div>
        </AccordionSection>
        </div>

        {(cnpjError || cepError || cnpjLoading || cepLoading) && (
          <div aria-live="polite" role={cnpjError || cepError ? 'alert' : 'status'} style={{ color: cnpjError || cepError ? '#ef4444' : '#64748b', marginTop: '10px', fontSize: '13px' }}>
            {cnpjError || cepError || (cnpjLoading ? 'Consultando CNPJ...' : 'Consultando CEP...')}
          </div>
        )}
        <FormAlert message={error} />
      </Modal>

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={handleClose}
        title="Cadastro Concluído com Sucesso!"
        message={`O fornecedor "${form.razaoSocial}" foi cadastrado no sistema.`}
        durationSeconds={4}
      />
    </>
  )
}

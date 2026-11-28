import { useState, useEffect, useRef } from 'react'
import toast from 'react-hot-toast'
import IconeFornecedores from '../../../../assets/iconeFornecedores.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import { lookupCep } from '../../../../services/viacepService'
import { lookupCnpj } from '../../../../services/cnpjService'
import { maskCpfCnpj, maskTelefone, maskCep, onlyDigits } from '../../../../utils/masks'
import AccordionSection from '../../../../components/AccordionSection'
import { extractFormErrors, FormAlert } from '../../../../utils/formErrors'
import './fornecedorForms.css'


interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  fornecedor: any
  onSave: (id: string, data: any) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onOpenLookupMulti?: (entity: string, selectedItems: { id: string, display: string }[], multiCb: (items: any[]) => void) => void
  onHistory?: () => void
}

export default function EdicaoModal({ isOpen, onClose, fornecedor, onSave, onOpenLookup, onOpenLookupMulti, onHistory }: EdicaoModalProps) {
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
    categorias: [] as { id: string, nome: string }[],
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
  const [cepMessage, setCepMessage] = useState('')
  const [cepLoading, setCepLoading] = useState(false)
  const [cnpjMessage, setCnpjMessage] = useState('')
  const [cnpjLoading, setCnpjLoading] = useState(false)
  const cepRequest = useRef<AbortController | null>(null)
  const cnpjRequest = useRef<AbortController | null>(null)

  const handleCnpjBlur = async () => {
    const cnpj = onlyDigits(form.documento)
    if (form.documentoTipo !== 'CNPJ' || cnpj.length !== 14) return
    cnpjRequest.current?.abort()
    const controller = new AbortController(); cnpjRequest.current = controller
    setCnpjLoading(true); setCnpjMessage('')
    try {
      const company = await lookupCnpj(cnpj, controller.signal)
      if (!company || controller.signal.aborted) return
      setForm((current) => ({ ...current, razaoSocial: current.razaoSocial || company.razao_social || '', nomeFantasia: current.nomeFantasia || company.nome_fantasia || '', logradouro: current.logradouro || company.logradouro || '', numero: current.numero || company.numero || '', complemento: current.complemento || company.complemento || '', bairro: current.bairro || company.bairro || '', cidade: current.cidade || company.municipio || '', estado: current.estado || company.uf || '', cep: current.cep || maskCep(company.cep || ''), telefone: current.telefone || maskTelefone(company.telefone || '') }))
    } catch (cause) { if ((cause as Error).name !== 'AbortError') setCnpjMessage('Consulta de CNPJ indisponível. Você pode continuar o cadastro manualmente.') } finally { if (!controller.signal.aborted) setCnpjLoading(false) }
  }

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
      setCepMessage(''); setCnpjMessage('')
      setFieldErrors({})
      setConfirmOpen(false)
      setJustActivated(false)
      setFeedbackOpen(false)
    }
  }, [isOpen, fornecedor])

  const handleClose = () => {
    if (fornecedor) {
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
    }
    setError('')
    setCepMessage('')
    setCnpjMessage('')
    setFieldErrors({})
    setConfirmOpen(false)
    setFeedbackOpen(false)
    onClose()
  }

  const handleCepBlur = async () => {
    const cep = onlyDigits(form.cep ?? '')
    if (cep && cep.length === 8) {
      try {
        cepRequest.current?.abort()
        const controller = new AbortController()
        cepRequest.current = controller
        setCepLoading(true); setCepMessage('')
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
        } else setCepMessage('CEP não encontrado. Você pode preencher o endereço manualmente.')
      } catch (err) {
        if ((err as Error).name !== 'AbortError') setCepMessage('Não foi possível consultar o CEP. Preencha o endereço manualmente.')
      } finally {
        if (!cepRequest.current?.signal.aborted) setCepLoading(false)
      }
    }
  }

  if (!isOpen) return null

  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [justActivated, setJustActivated] = useState(false)

  const handleFeedbackClose = () => {
    setFeedbackOpen(false)
    onClose()
  }

  const handleSubmit = async (overrideStatus?: string | React.MouseEvent) => {
    const targetStatus = typeof overrideStatus === 'string' ? overrideStatus : form.status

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

      await onSave(fornecedor.id, {
        ...form,
        cnpj: form.documento,
        categoria: form.categorias.map(c => c.nome).join(', '),
        status: targetStatus as any,
      })

      setConfirmOpen(false)
      if (targetStatus === 'Inativo' && form.status !== 'Inativo') {
        setJustActivated(false)
        setFeedbackMessage(`O fornecedor "${form.razaoSocial}" foi inativado.`)
      } else if (targetStatus === 'Ativo' && form.status !== 'Ativo') {
        setForm((prev) => ({ ...prev, status: 'Ativo' }))
        setJustActivated(true)
        setFeedbackMessage(`O fornecedor "${form.razaoSocial}" foi reativado com sucesso. Agora você pode editar os dados caso deseje.`)
      } else {
        setJustActivated(false)
        setFeedbackMessage(`Os dados do fornecedor "${form.razaoSocial}" foram atualizados com sucesso.`)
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

  const handleRemoveCategoria = (idx: number) => {
    const newCats = [...form.categorias]
    newCats.splice(idx, 1)
    setForm({ ...form, categorias: newCats })
  }

  const isInactive = form.status === 'Inativo'

  return (
    <>
      <Modal
        isOpen={isOpen && !feedbackOpen}
        onClose={handleClose}
        icon={IconeFornecedores}
        title={`Edição de Fornecedor - ${fornecedor.codigo}`}
        isLoading={loading}
        onHistory={onHistory}
        width="900px"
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
        <fieldset disabled={isInactive} style={{ border: 'none', padding: 0, margin: 0, opacity: isInactive ? 0.72 : 1 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Identificação e Dados Gerais" defaultOpen={true}>
            <div className="fornecedor-form-grid" style={{ paddingTop: '6px' }}>
              <FormField label="Código" value={form.codigo} disabled />
              <FormField label="Status" value={form.status} disabled />

              <FormField label="Tipo de Empresa" type="select" value={form.tipoEmpresa} onChange={(v) => setForm({ ...form, tipoEmpresa: v, ...(v === 'Matriz' ? { matrizVinculadaId: '', matrizVinculadaNome: '' } : {}) })} options={[{ value: 'Matriz', label: 'Matriz' }, { value: 'Filial', label: 'Filial' }]} />
              {form.tipoEmpresa === 'Filial' ? (
                <FormField label="Matriz Vinculada" required error={fieldErrors.matrizVinculadaNome} type="lookup" value={form.matrizVinculadaNome} onChange={(v) => setForm({ ...form, matrizVinculadaNome: v })} placeholder="Buscar matriz..." lookupEntity="fornecedores"
                  onLookup={() => onOpenLookup('fornecedores', (id, display) => setForm({ ...form, matrizVinculadaId: id, matrizVinculadaNome: display }))}
                  onLookupMatch={(id, display) => setForm(prev => ({ ...prev, matrizVinculadaId: id, matrizVinculadaNome: display || prev.matrizVinculadaNome }))} />
              ) : (
                <div />
              )}

              <div style={{ display: 'flex', gap: '8px' }}>
                <FormField style={{ flex: '0 0 80px' }} label="Doc." type="select" value={form.documentoTipo} onChange={(v) => setForm({ ...form, documentoTipo: v })} options={[{ value: 'CNPJ', label: 'CNPJ' }, { value: 'CPF', label: 'CPF' }]} />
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '6px' }}>
              <FormField label="Adicionar Categorias" required error={fieldErrors.categorias} type="lookup" value="" onChange={() => { }} placeholder="Buscar categorias..." lookupEntity="categorias"
                onLookup={() => {
                  if (onOpenLookupMulti) {
                    onOpenLookupMulti('categorias', form.categorias.map(c => ({ id: c.id, display: c.nome })), (items) => {
                      setForm({ ...form, categorias: items.map(i => ({ id: i.id, nome: i.display })) })
                    })
                  } else {
                    onOpenLookup('categorias', (id, display) => {
                      if (!form.categorias.find(c => c.id === id)) {
                        setForm({ ...form, categorias: [...form.categorias, { id, nome: display }] })
                      }
                    })
                  }
                }} />
              {form.categorias.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                  {form.categorias.map((cat, idx) => (
                    <span key={cat.id} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#334155', padding: '4px 12px', borderRadius: '4px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {cat.nome}
                      <button type="button" aria-label={`Remover categoria ${cat.nome}`} onClick={() => handleRemoveCategoria(idx)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', fontSize: '14px', lineHeight: 1 }}>&times;</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </AccordionSection>

          <AccordionSection title="3. Endereço e Localização" defaultOpen={true}>
            <div className="fornecedor-form-grid" style={{ paddingTop: '6px' }}>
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
        </fieldset>

        {(cnpjMessage || cepMessage || cnpjLoading || cepLoading) && (
          <div aria-live="polite" role={cnpjMessage || cepMessage ? 'alert' : 'status'} style={{ color: cnpjMessage || cepMessage ? '#ef4444' : '#64748b', marginTop: '10px', fontSize: '13px' }}>
            {cnpjMessage || cepMessage || (cnpjLoading ? 'Consultando CNPJ...' : 'Consultando CEP...')}
          </div>
        )}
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
        title={justActivated ? 'Fornecedor Reativado!' : 'Fornecedor Atualizado!'}
        message={feedbackMessage}
        durationSeconds={3}
      />
    </>
  )
}

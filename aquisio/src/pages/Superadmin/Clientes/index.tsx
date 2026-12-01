import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { type FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { type DataTableRow } from '../../../components/DataTable'
import CustomSelect from '../../../components/CustomSelect'
import { saasCustomerService, type SaasCustomer, type SaasCustomerDraft, type SaasCustomerStatus, type SaasAdminUpdate, type AdministratorOptions } from '../../../services/saasCustomerService'
import './style.css'
import { maskCpfCnpj, maskCep, maskTelefone, onlyDigits, normalizeAddressPayload } from '../../../utils/masks'
import { exportarTabelaXlsx } from '../../../utils/exportarPlanilha'
import { useCnpjLookup } from '../../../hooks/useCnpjLookup'

const emptyDraft: SaasCustomerDraft = {
  razao_social: '', nome_fantasia: '', tipo_pessoa: 'PJ', documento: '', email: '', telefone: '', contato_nome: '', contato_cargo: '', contato_email: '', contato_telefone: '', cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '', plano: 'basico', max_empresas: '1', max_matrizes: '1', max_filiais: '0', max_usuarios: '5', faturamento_tipo_pessoa: 'PJ', faturamento_documento: '', faturamento_razao_social: '', faturamento_nome_fantasia: '', faturamento_email: '', faturamento_inscricao_municipal: '', status: 'ativo',
}

const statusLabel: Record<SaasCustomerStatus, string> = { ativo: 'Ativo', inativo: 'Inativo', suspenso: 'Suspenso' }

function ClientesSaas() {
  const [customers, setCustomers] = useState<SaasCustomer[]>([])
  const [draft, setDraft] = useState<SaasCustomerDraft>(emptyDraft)
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState<SaasCustomer | null>(null)
  const [viewing, setViewing] = useState<SaasCustomer | null>(null)
  const [adminDraft, setAdminDraft] = useState<SaasAdminUpdate>({ id: 0, nome: '', email: '', contato: '', senha: '', status: true })
  const [assignment, setAssignment] = useState<SaasCustomer | null>(null)
  const [assignmentOptions, setAssignmentOptions] = useState<AdministratorOptions | null>(null)
  const [assignmentMode, setAssignmentMode] = useState<'new' | 'existing'>('new')
  const [assignmentLinkMode, setAssignmentLinkMode] = useState<'now' | 'later'>('later')
  const [assignmentDraft, setAssignmentDraft] = useState({ usuario_id: '', nome: '', email: '', senha: '', contato: '', empresa_id: '', estabelecimento_id: '', departamento_id: '', empresa_razao_social: '', empresa_nome_fantasia: '', empresa_cnpj: '', estabelecimento_codigo: 'MATRIZ', estabelecimento_nome: '', departamento_codigo: 'ADM', departamento_nome: 'Administração' })
  const [activeTab, setActiveTab] = useState<'create' | 'list'>('create')
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const assignmentTriggerRef = useRef<HTMLButtonElement | null>(null)
  const cnpjLookup = useCnpjLookup((data) => setDraft((current) => ({ ...current, razao_social: current.razao_social || data.razao_social || '', nome_fantasia: current.nome_fantasia || data.nome_fantasia || '', telefone: current.telefone || maskTelefone(data.telefone || ''), cep: current.cep || maskCep(data.cep || ''), logradouro: current.logradouro || data.logradouro || '', numero: current.numero || data.numero || '', complemento: current.complemento || data.complemento || '', bairro: current.bairro || data.bairro || '', cidade: current.cidade || data.municipio || '', estado: current.estado || data.uf || '' })))

  async function load() {
    setLoading(true); setError('')
    try {
      const result = await saasCustomerService.list()
      setCustomers(result.map((customer) => ({ ...customer, documento: maskCpfCnpj(customer.documento ?? ''), telefone: maskTelefone(customer.telefone ?? '') })))
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os clientes SaaS.') } finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])
  useEffect(() => {
    const input = Array.from(document.querySelectorAll<HTMLInputElement>('#create-customer-panel input')).find((item) => item.parentElement?.textContent?.includes('CNPJ'))
    if (!input) return
    const onBlur = () => { if (draft.tipo_pessoa === 'PJ') void cnpjLookup.lookup(draft.documento) }
    input.addEventListener('blur', onBlur)
    const status = document.createElement('small')
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')
    status.textContent = cnpjLookup.loading ? 'Consultando CNPJ…' : cnpjLookup.error || ''
    input.insertAdjacentElement('afterend', status)
    return () => { input.removeEventListener('blur', onBlur); status.remove() }
  }, [draft.documento, draft.tipo_pessoa, cnpjLookup.loading, cnpjLookup.error])

  useEffect(() => {
    if (!editing) return
    const telefone = maskTelefone(editing.telefone ?? '')
    if (telefone !== editing.telefone) setEditing((current) => current ? { ...current, telefone } : current)
  }, [editing])

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'busca', label: 'Buscar', placeholder: 'Razão social, fantasia ou documento' },
    {
      type: 'select',
      key: 'status',
      label: 'Status',
      options: [
        { value: 'ativo', label: 'Ativo' },
        { value: 'inativo', label: 'Inativo' },
        { value: 'suspenso', label: 'Suspenso' },
      ],
    },
  ]

  const filtered = useMemo(() => customers.filter((customer) => {
    const busca = (filters.busca ?? '').trim().toLowerCase()
    const statusFilter = (filters.status ?? '').trim().toLowerCase()
    const text = `${customer.razao_social} ${customer.nome_fantasia ?? ''} ${customer.documento ?? ''}`.toLowerCase()
    return (!busca || text.includes(busca)) && (!statusFilter || customer.status === statusFilter)
  }), [customers, filters])

  const tableRows = useMemo<DataTableRow[]>(() => filtered.map((customer) => ({
    id: String(customer.id),
    cells: [
      { type: 'link', label: customer.nome_fantasia || customer.razao_social, onClick: () => setViewing(customer) },
      customer.razao_social,
      customer.documento || '—',
      `${customer.max_empresas} empresas · ${customer.max_usuarios} usuários`,
      {
        type: 'status',
        label: statusLabel[customer.status],
        variant: customer.status === 'ativo' ? 'success' : customer.status === 'suspenso' ? 'warning' : 'error',
      },
    ],
  })), [filtered])

  function update<K extends keyof SaasCustomerDraft>(key: K, value: SaasCustomerDraft[K]) {
    const masked = key === 'documento' || key === 'faturamento_documento' ? maskCpfCnpj(String(value), key === 'documento' ? draft.tipo_pessoa === 'PF' ? 'CPF' : 'CNPJ' : draft.faturamento_tipo_pessoa === 'PF' ? 'CPF' : 'CNPJ') : key === 'cep' ? maskCep(String(value)) : key === 'telefone' || key === 'contato_telefone' ? maskTelefone(String(value)) : value
    setDraft((current) => ({ ...current, [key]: masked }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(''); setNotice('')
    try { await saasCustomerService.create(normalizeAddressPayload(draft) as SaasCustomerDraft); setDraft(emptyDraft); setNotice('Cliente SaaS cadastrado com sucesso.'); setActiveTab('list'); await load() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o cliente SaaS.') } finally { setSaving(false) }
  }

  async function startEdit(customer: SaasCustomer) {
    setActiveTab('list')
    try {
      const detailed = await saasCustomerService.show(customer.id)
      setEditing({ ...detailed, documento: maskCpfCnpj(detailed.documento ?? '', (detailed.documento ?? '').replace(/\D/g, '').length <= 11 ? 'CPF' : 'CNPJ'), telefone: maskTelefone(detailed.telefone ?? '') })
      setAdminDraft({ id: detailed.usuario_admin?.id ?? 0, nome: detailed.usuario_admin?.nome ?? '', email: detailed.usuario_admin?.email ?? '', contato: detailed.usuario_admin?.contato ?? '', senha: '', status: detailed.usuario_admin?.status ?? true })
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os dados de edição.') }
  }

  useEffect(() => {
    if (!assignment || !assignmentOptions) return

    const assignmentModal = () => document.querySelector<HTMLElement>('[aria-labelledby="assign-admin-title"]')
    const focusFirstControl = () => assignmentModal()?.querySelector<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])')?.focus()
    requestAnimationFrame(focusFirstControl)

    function handleAssignmentKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setAssignment(null)
        return
      }
      if (event.key !== 'Tab') return

      const focusable = assignmentModal()?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleAssignmentKeyDown)
    return () => {
      document.removeEventListener('keydown', handleAssignmentKeyDown)
      if (assignmentTriggerRef.current) assignmentTriggerRef.current.focus()
    }
  }, [assignment, assignmentOptions])

  async function startAssignment(customer: SaasCustomer) {
    setError(''); setNotice('')
    try {
      setAssignmentOptions(await saasCustomerService.administratorOptions(customer.id))
      setAssignment(customer)
      setAssignmentMode('new')
      setAssignmentLinkMode('later')
      setAssignmentDraft({ usuario_id: '', nome: '', email: '', senha: '', contato: '', empresa_id: '', estabelecimento_id: '', departamento_id: '', empresa_razao_social: '', empresa_nome_fantasia: '', empresa_cnpj: '', estabelecimento_codigo: 'MATRIZ', estabelecimento_nome: '', departamento_codigo: 'ADM', departamento_nome: 'Administração' })
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as opções de atribuição.') }
  }

  async function submitAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!assignment) return
    setSaving(true); setError(''); setNotice('')
    try {
      const operational = assignmentLinkMode === 'now'
        ? assignmentOptions?.empresas.length
          ? { empresa_id: Number(assignmentDraft.empresa_id), estabelecimento_id: Number(assignmentDraft.estabelecimento_id), departamento_id: Number(assignmentDraft.departamento_id) }
          : { empresa_razao_social: assignmentDraft.empresa_razao_social, empresa_nome_fantasia: assignmentDraft.empresa_nome_fantasia || null, empresa_cnpj: onlyDigits(assignmentDraft.empresa_cnpj), estabelecimento_codigo: assignmentDraft.estabelecimento_codigo, estabelecimento_nome: assignmentDraft.estabelecimento_nome, departamento_codigo: assignmentDraft.departamento_codigo, departamento_nome: assignmentDraft.departamento_nome }
        : {}
      const payload = assignmentMode === 'existing'
        ? { usuario_id: Number(assignmentDraft.usuario_id), ...operational }
        : { nome: assignmentDraft.nome, email: assignmentDraft.email, senha: assignmentDraft.senha, contato: assignmentDraft.contato || null, ...operational }
      await saasCustomerService.assignAdministrator(assignment.id, payload)
      setAssignment(null); setNotice('Administrador atribuído ao cliente com sucesso.'); await load()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível atribuir o administrador.') } finally { setSaving(false) }
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const tabIndex = Number(event.currentTarget.dataset.tabIndex)
    const nextIndex = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? (tabIndex + 1) % 2 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (tabIndex - 1 + 2) % 2 : event.key === 'Home' ? 0 : event.key === 'End' ? 1 : null
    if (nextIndex === null) return
    event.preventDefault(); setActiveTab(nextIndex === 0 ? 'create' : 'list'); tabRefs.current[nextIndex]?.focus()
  }

  async function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!editing) return
    setSaving(true); setError(''); setNotice('')
    try {
      await saasCustomerService.updateWithAdmin(editing.id, { razao_social: editing.razao_social, nome_fantasia: editing.nome_fantasia ?? '', email: editing.email ?? '', telefone: onlyDigits(editing.telefone ?? ''), status: editing.status, ...(adminDraft.id ? { usuario_admin: adminDraft } : {}) })
      setEditing(null); setNotice(adminDraft.id ? 'Cliente e usuário administrador atualizados com sucesso.' : 'Cliente SaaS atualizado com sucesso.'); await load()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível atualizar o cliente SaaS.') } finally { setSaving(false) }
  }

  return <main className="page-container saas-page">
    <PageHeader tag="ACESSO RESTRITO · ROOT" title="Cadastros de Clientes" description="Gerencie clientes SaaS, limites de uso e dados contratuais no console global." />
    {error && <div className="saas-alert" role="alert">{error}<button type="button" className="btn-secondary" onClick={() => void load()}>Tentar novamente</button></div>}
    {notice && <div className="saas-success" role="status">{notice}</div>}
    <div className="saas-tabs">
      <div className="saas-tablist" role="tablist" aria-label="Operações de clientes SaaS">
        <button ref={(element) => { tabRefs.current[0] = element }} type="button" role="tab" id="create-customer-tab" aria-controls="create-customer-panel" aria-selected={activeTab === 'create'} tabIndex={activeTab === 'create' ? 0 : -1} data-tab-index="0" className={activeTab === 'create' ? 'is-active' : ''} onClick={() => setActiveTab('create')} onKeyDown={handleTabKeyDown}>Criar</button>
        <button ref={(element) => { tabRefs.current[1] = element }} type="button" role="tab" id="list-customer-tab" aria-controls="list-customer-panel" aria-selected={activeTab === 'list'} tabIndex={activeTab === 'list' ? 0 : -1} data-tab-index="1" className={activeTab === 'list' ? 'is-active' : ''} onClick={() => setActiveTab('list')} onKeyDown={handleTabKeyDown}>Listar <span aria-hidden="true">{customers.length}</span></button>
      </div>
      <div className="saas-layout">
        {activeTab === 'create' && (
          <section className="saas-panel" id="create-customer-panel" role="tabpanel" aria-labelledby="create-customer-tab">
            <div className="saas-heading">
              <div>
                <h2 id="new-customer-title">Dados do contrato</h2>
                <p>Preencha os dados principais, endereço, faturamento e limites do cliente SaaS.</p>
              </div>
            </div>
            <form className="saas-form" onSubmit={submit}>
              <fieldset>
                <legend>Dados principais</legend>
                <div className="form-grid form-grid--two">
                  <label>Razão social<input required value={draft.razao_social} onChange={(e) => update('razao_social', e.target.value)} /></label>
                  <label>Nome fantasia<input value={draft.nome_fantasia} onChange={(e) => update('nome_fantasia', e.target.value)} /></label>
                  <div className="saas-field">
                    <span className="saas-field-label">Tipo de pessoa</span>
                    <CustomSelect
                      value={draft.tipo_pessoa}
                      options={[{ value: 'PJ', label: 'PJ' }, { value: 'PF', label: 'PF' }]}
                      onChange={(val) => update('tipo_pessoa', val as 'PF' | 'PJ')}
                    />
                  </div>
                  <label>{draft.tipo_pessoa === 'PJ' ? 'CNPJ' : 'CPF'}<input required inputMode="numeric" value={draft.documento} onChange={(e) => update('documento', e.target.value)} /></label>
                  <label>E-mail principal<input required type="email" value={draft.email} onChange={(e) => update('email', e.target.value)} /></label>
                  <label>Telefone<input inputMode="tel" value={draft.telefone} onChange={(e) => update('telefone', e.target.value)} /></label>
                </div>
              </fieldset>
              <fieldset>
                <legend>Contato e endereço</legend>
                <div className="form-grid form-grid--two">
                  <label>Nome do contato<input required value={draft.contato_nome} onChange={(e) => update('contato_nome', e.target.value)} /></label>
                  <label>Cargo<input value={draft.contato_cargo} onChange={(e) => update('contato_cargo', e.target.value)} /></label>
                  <label>E-mail do contato<input required type="email" value={draft.contato_email} onChange={(e) => update('contato_email', e.target.value)} /></label>
                  <label>Telefone do contato<input value={draft.contato_telefone} onChange={(e) => update('contato_telefone', e.target.value)} /></label>
                  {(['cep', 'logradouro', 'numero', 'complemento', 'bairro', 'cidade', 'estado'] as const).map((key) => (
                    <label key={key}>
                      {key === 'estado' ? 'Estado' : key[0].toUpperCase() + key.slice(1)}
                      <input required={key !== 'complemento'} value={draft[key]} onChange={(e) => update(key, e.target.value)} />
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>Faturamento e limites</legend>
                <div className="form-grid form-grid--two">
                  <div className="saas-field">
                    <span className="saas-field-label">Tipo de pessoa</span>
                    <CustomSelect
                      value={draft.faturamento_tipo_pessoa}
                      options={[{ value: 'PJ', label: 'PJ' }, { value: 'PF', label: 'PF' }]}
                      onChange={(val) => update('faturamento_tipo_pessoa', val as 'PF' | 'PJ')}
                    />
                  </div>
                  <label>Documento de faturamento<input required inputMode="numeric" value={draft.faturamento_documento} onChange={(e) => update('faturamento_documento', e.target.value)} /></label>
                  <label>Razão social de faturamento<input required value={draft.faturamento_razao_social} onChange={(e) => update('faturamento_razao_social', e.target.value)} /></label>
                  <label>E-mail de faturamento<input required type="email" value={draft.faturamento_email} onChange={(e) => update('faturamento_email', e.target.value)} /></label>
                  <div className="saas-field">
                    <span className="saas-field-label">Plano</span>
                    <CustomSelect
                      value={draft.plano}
                      options={[
                        { value: 'basico', label: 'Básico' },
                        { value: 'profissional', label: 'Profissional' },
                        { value: 'enterprise', label: 'Enterprise' },
                      ]}
                      onChange={(val) => update('plano', val as SaasCustomerDraft['plano'])}
                    />
                  </div>
                  <div className="saas-field">
                    <span className="saas-field-label">Status</span>
                    <CustomSelect
                      value={draft.status}
                      options={[
                        { value: 'ativo', label: 'Ativo' },
                        { value: 'inativo', label: 'Inativo' },
                        { value: 'suspenso', label: 'Suspenso' },
                      ]}
                      onChange={(val) => update('status', val as SaasCustomerStatus)}
                    />
                  </div>
                  {([['max_empresas', 'Empresas'], ['max_matrizes', 'Matrizes'], ['max_filiais', 'Filiais'], ['max_usuarios', 'Usuários']] as const).map(([key, label]) => (
                    <label key={key}>{label} permitidos<input required type="number" min={key === 'max_filiais' ? 0 : 1} value={draft[key]} onChange={(e) => update(key, e.target.value)} /></label>
                  ))}
                </div>
              </fieldset>
              <div className="saas-actions">
                <button className="btn-secondary" type="button" onClick={() => setDraft(emptyDraft)}>Limpar</button>
                <button className="btn-primary" type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Cadastrar'}</button>
              </div>
            </form>
          </section>
        )}
        {activeTab === 'list' && (
          <div id="list-customer-panel" className="saas-list-stack" role="tabpanel" aria-labelledby="list-customer-tab">
            <FilterPanel
              fields={filterFields}
              onChange={setFilters}
              onClear={() => setFilters({})}
            />
            <ActionBar
              onReload={load}
              primaryLabel="Cadastrar Cliente"
              onPrimary={() => setActiveTab('create')}
              secondaryLabel="Exportar"
              onSecondary={() => exportarTabelaXlsx(
                'clientes-saas.xlsx',
                ['Nome Fantasia', 'Razão Social', 'Documento', 'E-mail', 'Telefone', 'Plano', 'Empresas Permitidas', 'Matrizes Permitidas', 'Filiais Permitidas', 'Usuários Permitidos', 'Status'],
                filtered.map((c) => [c.nome_fantasia || '—', c.razao_social, c.documento || '—', c.email || '—', c.telefone || '—', c.plano, c.max_empresas, c.max_matrizes, c.max_filiais, c.max_usuarios, statusLabel[c.status]]),
                'Clientes SaaS',
              )}
              count={filtered.length}
            />
            {loading ? (
              <p className="saas-muted" role="status">Carregando clientes…</p>
            ) : (
              <DataTable
                headers={['Nome Fantasia', 'Razão Social', 'Documento', 'Limites', 'Status']}
                rows={tableRows}
                onEdit={(id) => {
                  const found = customers.find((c) => String(c.id) === id)
                  if (found) void startEdit(found)
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
    {assignment && assignmentOptions?.requires_initial_empresa && <div className="saas-initial-company-note" role="status">Este cliente ainda não possui empresa. A atribuição criará a empresa inicial, a Matriz e o departamento Administração usando os dados do cliente.</div>}
    {assignment && assignmentOptions && (
      <div className="saas-modal-backdrop saas-modal-backdrop--assignment" role="presentation">
        <section className="saas-modal" role="dialog" aria-modal="true" aria-labelledby="assign-admin-title">
          <div className="saas-heading">
            <div><h2 id="assign-admin-title">Atribuir administrador</h2><p>{assignment.nome_fantasia || assignment.razao_social}</p></div>
            <button type="button" className="btn-secondary" onClick={() => setAssignment(null)}>Fechar</button>
          </div>
          <form className="saas-form" onSubmit={submitAssignment}>
            <fieldset>
              <legend>Usuário</legend>
              <div className="form-grid form-grid--two">
                <div className="saas-field">
                  <span className="saas-field-label">Origem</span>
                  <CustomSelect
                    value={assignmentMode}
                    options={[{ value: 'new', label: 'Criar novo usuário' }, { value: 'existing', label: 'Selecionar usuário sem empresa' }]}
                    onChange={(val) => setAssignmentMode(val as 'new' | 'existing')}
                  />
                </div>
                {assignmentMode === 'existing' ? (
                  <div className="saas-field">
                    <span className="saas-field-label">Usuário disponível</span>
                    <CustomSelect
                      value={assignmentDraft.usuario_id}
                      placeholder="Selecione..."
                      options={assignmentOptions.usuarios.map((user) => ({ value: String(user.id), label: `${user.nome} · ${user.email}` }))}
                      onChange={(val) => setAssignmentDraft({ ...assignmentDraft, usuario_id: val })}
                    />
                  </div>
                ) : (
                  <>
                    <label>Nome<input required value={assignmentDraft.nome} onChange={(e) => setAssignmentDraft({ ...assignmentDraft, nome: e.target.value })} /></label>
                    <label>E-mail<input required type="email" value={assignmentDraft.email} onChange={(e) => setAssignmentDraft({ ...assignmentDraft, email: e.target.value })} /></label>
                    <label>Senha temporária<input required type="password" value={assignmentDraft.senha} onChange={(e) => setAssignmentDraft({ ...assignmentDraft, senha: e.target.value })} /></label>
                    <label>Contato<input value={assignmentDraft.contato} onChange={(e) => setAssignmentDraft({ ...assignmentDraft, contato: e.target.value })} /></label>
                  </>
                )}
              </div>
            </fieldset>
            <fieldset>
              <legend>Vínculo operacional <span className="saas-optional">opcional</span></legend>
              <div className="saas-assignment-choice">
                <label className="saas-choice"><input type="radio" name="assignment-link-mode" value="later" checked={assignmentLinkMode === 'later'} onChange={() => setAssignmentLinkMode('later')} /><span><strong>Atribuir depois / configurar no primeiro acesso</strong><small>Sem vínculo agora: no primeiro login, o onboarding abrirá para criar a empresa e os estabelecimentos.</small></span></label>
                <label className="saas-choice"><input type="radio" name="assignment-link-mode" value="now" checked={assignmentLinkMode === 'now'} onChange={() => setAssignmentLinkMode('now')} /><span><strong>Vincular agora</strong><small>Escolha a empresa, o estabelecimento e o departamento deste administrador.</small></span></label>
              </div>
              {assignmentLinkMode === 'now' && (
                <div className="form-grid form-grid--two">
                  <div className="saas-field">
                    <span className="saas-field-label">Empresa ativa</span>
                    <CustomSelect
                      value={assignmentDraft.empresa_id}
                      placeholder="Selecione..."
                      options={assignmentOptions.empresas.map((empresa) => ({ value: String(empresa.id), label: empresa.nome_fantasia || empresa.razao_social }))}
                      onChange={(val) => setAssignmentDraft({ ...assignmentDraft, empresa_id: val, estabelecimento_id: '', departamento_id: '' })}
                    />
                  </div>
                  <div className="saas-field">
                    <span className="saas-field-label">Estabelecimento ativo</span>
                    <CustomSelect
                      value={assignmentDraft.estabelecimento_id}
                      placeholder="Selecione..."
                      options={(assignmentOptions.empresas.find((empresa) => String(empresa.id) === assignmentDraft.empresa_id)?.estabelecimentos ?? []).map((estabelecimento) => ({ value: String(estabelecimento.id), label: `${estabelecimento.nome}${estabelecimento.matriz ? ' · Matriz' : ''}` }))}
                      onChange={(val) => setAssignmentDraft({ ...assignmentDraft, estabelecimento_id: val })}
                    />
                  </div>
                  <div className="saas-field">
                    <span className="saas-field-label">Departamento ativo</span>
                    <CustomSelect
                      value={assignmentDraft.departamento_id}
                      placeholder="Selecione..."
                      options={(assignmentOptions.empresas.find((empresa) => String(empresa.id) === assignmentDraft.empresa_id)?.departamentos ?? []).map((departamento) => ({ value: String(departamento.id), label: departamento.nome }))}
                      onChange={(val) => setAssignmentDraft({ ...assignmentDraft, departamento_id: val })}
                    />
                  </div>
                </div>
              )}
            </fieldset>
            <div className="saas-actions">
              <button type="button" className="btn-secondary" onClick={() => setAssignment(null)}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Atribuindo…' : 'Atribuir administrador'}</button>
            </div>
          </form>
        </section>
      </div>
    )}
    {viewing && (
      <div className="saas-modal-backdrop" role="presentation">
        <section className="saas-modal" role="dialog" aria-modal="true" aria-labelledby="view-customer-title">
          <div className="saas-heading">
            <div><h2 id="view-customer-title">Visualização de Cliente SaaS</h2><p>{viewing.nome_fantasia || viewing.razao_social}</p></div>
            <button type="button" className="btn-secondary" onClick={() => setViewing(null)}>Fechar</button>
          </div>
          <div className="saas-form">
            <fieldset>
              <legend>Dados principais</legend>
              <div className="form-grid form-grid--two">
                <label>Razão social<input disabled value={viewing.razao_social} /></label>
                <label>Nome fantasia<input disabled value={viewing.nome_fantasia || '—'} /></label>
                <label>Documento<input disabled value={viewing.documento || '—'} /></label>
                <label>E-mail<input disabled value={viewing.email || '—'} /></label>
                <label>Telefone<input disabled value={viewing.telefone || '—'} /></label>
                <label>Status<input disabled value={statusLabel[viewing.status]} /></label>
                <label>Plano<input disabled value={viewing.plano} /></label>
                <label>Limites<input disabled value={`${viewing.max_empresas} empresas · ${viewing.max_matrizes} matrizes · ${viewing.max_filiais} filiais · ${viewing.max_usuarios} usuários`} /></label>
              </div>
            </fieldset>
            <div className="saas-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  const target = viewing
                  setViewing(null)
                  void startEdit(target)
                }}
              >
                Editar
              </button>
              <button type="button" className="btn-primary" onClick={() => setViewing(null)}>Fechar</button>
            </div>
          </div>
        </section>
      </div>
    )}
    {editing && <div className="saas-modal-backdrop" role="presentation"><section className="saas-modal" role="dialog" aria-modal="true" aria-labelledby="edit-customer-title"><div className="saas-heading"><div><span className="eyebrow">EDIÇÃO ROOT</span><h2 id="edit-customer-title">Cliente e usuário de acesso</h2></div><button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Fechar</button></div><form className="saas-form" onSubmit={submitEdit}><fieldset><legend>Cliente SaaS</legend><div className="form-grid form-grid--two"><label>Razão social<input required value={editing.razao_social} onChange={(e) => setEditing({ ...editing, razao_social: e.target.value })} /></label><label>Nome fantasia<input value={editing.nome_fantasia ?? ''} onChange={(e) => setEditing({ ...editing, nome_fantasia: e.target.value })} /></label><label>E-mail<input type="email" value={editing.email ?? ''} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></label><label>Telefone<input value={editing.telefone ?? ''} onChange={(e) => setEditing({ ...editing, telefone: e.target.value })} /></label><div className="saas-field"><span className="saas-field-label">Status</span><CustomSelect value={editing.status} options={[{ value: 'ativo', label: 'Ativo' }, { value: 'inativo', label: 'Inativo' }, { value: 'suspenso', label: 'Suspenso' }]} onChange={(val) => setEditing({ ...editing, status: val as SaasCustomerStatus })} /></div></div></fieldset>{adminDraft.id ? <fieldset><legend>Usuário administrador associado</legend><div className="form-grid form-grid--two"><label>Nome<input required value={adminDraft.nome ?? ''} onChange={(e) => setAdminDraft({ ...adminDraft, nome: e.target.value })} /></label><label>E-mail<input required type="email" value={adminDraft.email ?? ''} onChange={(e) => setAdminDraft({ ...adminDraft, email: e.target.value })} /></label><label>Contato<input value={adminDraft.contato ?? ''} onChange={(e) => setAdminDraft({ ...adminDraft, contato: e.target.value })} /></label><label>Nova senha<input type="password" minLength={12} placeholder="Deixe em branco para manter" value={adminDraft.senha ?? ''} onChange={(e) => setAdminDraft({ ...adminDraft, senha: e.target.value })} /></label><div className="saas-field"><span className="saas-field-label">Status</span><CustomSelect value={adminDraft.status ? 'ativo' : 'inativo'} options={[{ value: 'ativo', label: 'Ativo' }, { value: 'inativo', label: 'Inativo' }]} onChange={(val) => setAdminDraft({ ...adminDraft, status: val === 'ativo' })} /></div></div></fieldset> : <div className="saas-notice" role="status">Este cliente não possui usuário administrador associado.<br /><button type="button" className="btn-primary saas-assignment-trigger" onClick={(event) => { assignmentTriggerRef.current = event.currentTarget; void startAssignment(editing) }}>Atribuir administrador</button></div>}<div className="saas-actions"><button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancelar</button><button className="btn-primary" type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Salvar alterações'}</button></div></form></section></div>}
  </main>
}

export default ClientesSaas

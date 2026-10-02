import { useEffect, useMemo, useState, type FormEvent } from 'react'
import PageHeader from '../../../components/PageHeader'
import StatusPill from '../../../components/StatusPill'
import { saasCustomerService, type SaasCustomer, type SaasCustomerDraft, type SaasCustomerStatus } from '../../../services/saasCustomerService'
import './style.css'

const emptyDraft: SaasCustomerDraft = {
  razao_social: '', nome_fantasia: '', tipo_pessoa: 'PJ', documento: '', email: '', telefone: '',
  contato_nome: '', contato_cargo: '', contato_email: '', contato_telefone: '',
  cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '',
  plano: 'basico', max_empresas: '1', max_matrizes: '1', max_filiais: '0', max_usuarios: '5',
  faturamento_tipo_pessoa: 'PJ', faturamento_documento: '', faturamento_razao_social: '',
  faturamento_nome_fantasia: '', faturamento_email: '', faturamento_inscricao_municipal: '', status: 'ativo',
}

const statusLabel: Record<SaasCustomerStatus, string> = { ativo: 'Ativo', inativo: 'Inativo', suspenso: 'Suspenso' }

function ClientesSaas() {
  const [customers, setCustomers] = useState<SaasCustomer[]>([])
  const [draft, setDraft] = useState<SaasCustomerDraft>(emptyDraft)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'todos' | SaasCustomerStatus>('todos')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function load() {
    setLoading(true); setError('')
    try { setCustomers(await saasCustomerService.list()) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os clientes SaaS.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])

  const filtered = useMemo(() => customers.filter((customer) => {
    const text = `${customer.razao_social} ${customer.nome_fantasia ?? ''} ${customer.documento ?? ''}`.toLowerCase()
    return text.includes(query.toLowerCase()) && (status === 'todos' || customer.status === status)
  }), [customers, query, status])

  function update<K extends keyof SaasCustomerDraft>(key: K, value: SaasCustomerDraft[K]) { setDraft((current) => ({ ...current, [key]: value })) }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(''); setNotice('')
    try { await saasCustomerService.create(draft); setDraft(emptyDraft); setNotice('Cliente SaaS cadastrado com sucesso.'); await load() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o cliente SaaS.') }
    finally { setSaving(false) }
  }

  return <main className="page-container saas-page">
    <PageHeader tag="ACESSO RESTRITO · ROOT" title="Cadastros de Clientes" description="Gerencie clientes SaaS, limites de uso e dados contratuais no console global." />
    <div className="saas-notice" role="note"><strong>Escopo root-only.</strong> Dados de clientes SaaS são globais e não se misturam ao contexto operacional selecionado.</div>
    {error && <div className="saas-alert" role="alert">{error}<button type="button" className="btn-secondary" onClick={() => void load()}>Tentar novamente</button></div>}
    {notice && <div className="saas-success" role="status">{notice}</div>}
    <div className="saas-layout">
      <section className="saas-panel" aria-labelledby="new-customer-title">
        <div className="saas-heading"><div><span className="eyebrow">NOVO CLIENTE SAAS</span><h2 id="new-customer-title">Dados do contrato</h2><p>O cadastro será enviado à API root de clientes SaaS.</p></div></div>
        <form className="saas-form" onSubmit={submit}>
          <fieldset><legend>Dados principais</legend><div className="form-grid form-grid--two">
            <label>Razão social<input required value={draft.razao_social} onChange={(e) => update('razao_social', e.target.value)} /></label>
            <label>Nome fantasia<input value={draft.nome_fantasia} onChange={(e) => update('nome_fantasia', e.target.value)} /></label>
            <label>Tipo de pessoa<select value={draft.tipo_pessoa} onChange={(e) => update('tipo_pessoa', e.target.value as 'PF' | 'PJ')}><option value="PJ">PJ</option><option value="PF">PF</option></select></label>
            <label>{draft.tipo_pessoa === 'PJ' ? 'CNPJ' : 'CPF'}<input required inputMode="numeric" value={draft.documento} onChange={(e) => update('documento', e.target.value)} /></label>
            <label>E-mail principal<input required type="email" value={draft.email} onChange={(e) => update('email', e.target.value)} /></label><label>Telefone<input inputMode="tel" value={draft.telefone} onChange={(e) => update('telefone', e.target.value)} /></label>
          </div></fieldset>
          <fieldset><legend>Contato e endereço</legend><div className="form-grid form-grid--two">
            <label>Nome do contato<input required value={draft.contato_nome} onChange={(e) => update('contato_nome', e.target.value)} /></label><label>Cargo<input value={draft.contato_cargo} onChange={(e) => update('contato_cargo', e.target.value)} /></label><label>E-mail do contato<input required type="email" value={draft.contato_email} onChange={(e) => update('contato_email', e.target.value)} /></label><label>Telefone do contato<input value={draft.contato_telefone} onChange={(e) => update('contato_telefone', e.target.value)} /></label>
            {(['cep', 'logradouro', 'numero', 'complemento', 'bairro', 'cidade', 'estado'] as const).map((key) => <label key={key}>{key === 'estado' ? 'Estado' : key[0].toUpperCase() + key.slice(1)}<input required={key !== 'complemento'} value={draft[key]} onChange={(e) => update(key, e.target.value)} /></label>)}
          </div></fieldset>
          <fieldset><legend>Faturamento e limites</legend><div className="form-grid form-grid--two">
            <label>Tipo de pessoa<select value={draft.faturamento_tipo_pessoa} onChange={(e) => update('faturamento_tipo_pessoa', e.target.value as 'PF' | 'PJ')}><option value="PJ">PJ</option><option value="PF">PF</option></select></label><label>Documento de faturamento<input required inputMode="numeric" value={draft.faturamento_documento} onChange={(e) => update('faturamento_documento', e.target.value)} /></label><label>Razão social de faturamento<input required value={draft.faturamento_razao_social} onChange={(e) => update('faturamento_razao_social', e.target.value)} /></label><label>E-mail de faturamento<input required type="email" value={draft.faturamento_email} onChange={(e) => update('faturamento_email', e.target.value)} /></label><label>Plano<select value={draft.plano} onChange={(e) => update('plano', e.target.value as SaasCustomerDraft['plano'])}><option value="basico">Básico</option><option value="profissional">Profissional</option><option value="enterprise">Enterprise</option></select></label><label>Status<select value={draft.status} onChange={(e) => update('status', e.target.value as SaasCustomerStatus)}><option value="ativo">Ativo</option><option value="inativo">Inativo</option><option value="suspenso">Suspenso</option></select></label>
            {([['max_empresas', 'Empresas'], ['max_matrizes', 'Matrizes'], ['max_filiais', 'Filiais'], ['max_usuarios', 'Usuários']] as const).map(([key, label]) => <label key={key}>{label} permitidos<input required type="number" min={key === 'max_filiais' ? 0 : 1} value={draft[key]} onChange={(e) => update(key, e.target.value)} /></label>)}
          </div></fieldset>
          <div className="saas-actions"><button className="btn-secondary" type="button" onClick={() => setDraft(emptyDraft)}>Limpar</button><button className="btn-primary" type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Salvar cliente'}</button></div>
        </form>
      </section>
      <section className="saas-panel saas-list-panel" aria-labelledby="customer-list-title"><div className="saas-heading"><div><span className="eyebrow">BASE GLOBAL</span><h2 id="customer-list-title">Clientes cadastrados</h2></div><span className="table-count">{filtered.length} registros</span></div><div className="saas-filters"><label>Buscar<input type="search" placeholder="Razão social, fantasia ou documento" value={query} onChange={(e) => setQuery(e.target.value)} /></label><label>Status<select value={status} onChange={(e) => setStatus(e.target.value as 'todos' | SaasCustomerStatus)}><option value="todos">Todos</option><option value="ativo">Ativos</option><option value="inativo">Inativos</option><option value="suspenso">Suspensos</option></select></label></div>{loading ? <p className="saas-muted" role="status">Carregando clientes…</p> : filtered.length === 0 ? <div className="saas-empty"><strong>{customers.length ? 'Nenhum resultado para os filtros.' : 'Nenhum cliente disponível.'}</strong><p>{customers.length ? 'Ajuste a busca ou o status.' : 'Cadastre o primeiro cliente SaaS.'}</p></div> : <div className="table-scroll"><table><caption className="sr-only">Clientes SaaS cadastrados</caption><thead><tr><th scope="col">Cliente</th><th scope="col">Documento</th><th scope="col">Limites</th><th scope="col">Status</th></tr></thead><tbody>{filtered.map((customer) => <tr key={customer.id}><td><strong>{customer.nome_fantasia || customer.razao_social}</strong><small>{customer.razao_social}</small></td><td>{customer.documento || '—'}</td><td>{customer.max_empresas} empresas · {customer.max_usuarios} usuários</td><td><StatusPill type={customer.status === 'ativo' ? 'success' : customer.status === 'suspenso' ? 'warning' : 'error'} label={statusLabel[customer.status]} /></td></tr>)}</tbody></table></div>}</section>
    </div>
  </main>
}

export default ClientesSaas

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { tenantService, type Empresa, type AdminOverview, type Estabelecimento } from '../../services/tenantService'
import { saasCustomerService, type SaasCustomer } from '../../services/saasCustomerService'
import { apiRequest } from '../../services/api'
import PageHeader from '../../components/PageHeader'
import StatusPill from '../../components/StatusPill'
import CustomSelect from '../../components/CustomSelect'
import BotaoExportar from '../../components/BotaoExportar'
import './style.css'
import { maskCnpj, onlyDigits } from '../../utils/masks'
import { exportarTabelaXlsx } from '../../utils/exportarPlanilha'
import { useCnpjLookup } from '../../hooks/useCnpjLookup'
import { useTenant } from '../../context/TenantContext'

type UserRecord = { id: number; nome: string; email: string; perfil: string; status?: boolean; empresa_id?: number; estabelecimentos?: Estabelecimento[] }
type ConfigRecord = { id: number; chave: string; valor: Record<string, unknown>; descricao?: string }
type Tab = 'overview' | 'empresas' | 'usuarios' | 'configuracoes' | 'transferencias'
type PaginatedResponse<T> = { data: T[] } | { data: { data: T[] } }

const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'overview', label: 'Visão geral' },
  { id: 'empresas', label: 'Empresas e filiais' },
  { id: 'usuarios', label: 'Usuários e contextos' },
  { id: 'configuracoes', label: 'Configurações globais' },
  { id: 'transferencias', label: 'Migração e transferência' },
]

function Superadmin() {
  const navigate = useNavigate()
  const { reload: reloadTenantContext } = useTenant()
  const [tab, setTab] = useState<Tab>('overview')
  const [empresas, setEmpresas] = useState<Empresa[]>([])
  const [clientesSaas, setClientesSaas] = useState<SaasCustomer[]>([])
  const [usuarios, setUsuarios] = useState<UserRecord[]>([])
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [configuracoes, setConfiguracoes] = useState<ConfigRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [form, setForm] = useState({ razao_social: '', nome_fantasia: '', cnpj: '', cliente_saas_id: '' })
  const [sourceId, setSourceId] = useState('')
  const [destinationId, setDestinationId] = useState('')
  const [acknowledged, setAcknowledged] = useState(false)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [companyData, userResponse, overviewData, configResponse, customersData] = await Promise.all([
        tenantService.listAdmin(),
        apiRequest<PaginatedResponse<UserRecord>>('/admin/usuarios'),
        tenantService.overview(),
        apiRequest<{ data: ConfigRecord[] }>('/admin/configuracoes'),
        saasCustomerService.list().catch(() => [] as SaasCustomer[]),
      ])
      setEmpresas(companyData)
      setClientesSaas(customersData)
      if (!form.cliente_saas_id && customersData[0]) {
        setForm((prev) => ({ ...prev, cliente_saas_id: prev.cliente_saas_id || String(customersData[0].id) }))
      }
      setUsuarios(Array.isArray(userResponse.data) ? userResponse.data : userResponse.data.data)
      setOverview(overviewData)
      setConfiguracoes(configResponse.data)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar a governança global.')
    } finally { setLoading(false) }
  }

  useEffect(() => { void load() }, [])

  const establishmentFallback = useMemo(() => empresas.reduce((total, empresa) => total + empresa.estabelecimentos.length, 0), [empresas])
  const establishments = overview?.estabelecimentos ?? establishmentFallback
  const activeUsers = usuarios.filter((user) => user.status !== false).length

  async function createCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(null)
    setError(null)
    try {
      if (!form.cliente_saas_id) {
        setError('Selecione o cliente SaaS proprietário da empresa.')
        return
      }
      await tenantService.createEmpresaAdmin({
        razao_social: form.razao_social,
        nome_fantasia: form.nome_fantasia || null,
        cnpj: onlyDigits(form.cnpj),
        cliente_saas_id: Number(form.cliente_saas_id),
        status: true,
      })
      setForm({ razao_social: '', nome_fantasia: '', cnpj: '', cliente_saas_id: clientesSaas[0] ? String(clientesSaas[0].id) : '' })
      setNotice('Empresa criada. Cadastre o estabelecimento Matriz para liberar a seleção na barra superior.')
      await load()
      await reloadTenantContext()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível criar a empresa.') }
  }

  return (
    <main className="page-container superadmin-page">
      <PageHeader tag="ACESSO RESTRITO · SUPERADMIN" title="Console de governança global" description="Administre empresas, contextos e acessos sem misturar dados entre tenants." />
      <div className="superadmin-warning" role="note"><strong>Modo global.</strong> Todas as ações destrutivas exigem confirmação e ficam condicionadas às permissões do backend.</div>
      <nav className="superadmin-tabs" aria-label="Módulos de governança">
        {tabs.map((item) => <button key={item.id} type="button" className={tab === item.id ? 'is-active' : ''} onClick={() => setTab(item.id)} aria-current={tab === item.id ? 'page' : undefined}>{item.label}</button>)}
      </nav>
      {error && <div className="superadmin-alert" role="alert">{error}<button type="button" onClick={() => void load()}>Tentar novamente</button></div>}
      {notice && <div className="superadmin-success" role="status">{notice}</div>}
      {loading ? <div className="superadmin-loading" role="status" aria-live="polite">Carregando dados globais…</div> : (
        <>
          {tab === 'overview' && <Overview empresas={empresas} users={activeUsers} establishments={establishments} onNavigate={setTab} />}
          {tab === 'empresas' && <Companies empresas={empresas} clientesSaas={clientesSaas} form={form} setForm={setForm} onSubmit={createCompany} onManageCompanies={() => navigate('/cadastros/empresas')} onReload={async () => { await load(); await reloadTenantContext() }} />}
          {tab === 'usuarios' && <Users usuarios={usuarios} empresas={empresas} />}
          {tab === 'configuracoes' && <Configurations configuracoes={configuracoes} onSaved={load} />}
          {tab === 'transferencias' && <Transfer empresas={empresas} sourceId={sourceId} destinationId={destinationId} setSourceId={setSourceId} setDestinationId={setDestinationId} acknowledged={acknowledged} setAcknowledged={setAcknowledged} />}
        </>
      )}
    </main>
  )
}

function Overview({ empresas, users, establishments, onNavigate }: { empresas: Empresa[]; users: number; establishments: number; onNavigate: (tab: Tab) => void }) {
  return <>
    <section className="superadmin-kpis" aria-label="Indicadores globais">
      <article><span>Empresas ativas</span><strong>{empresas.length}</strong><small>Contextos corporativos</small></article>
      <article><span>Estabelecimentos</span><strong>{establishments}</strong><small>Matrizes e filiais</small></article>
      <article><span>Usuários ativos</span><strong>{users}</strong><small>Identidades no ambiente</small></article>
      <article><span>Proteção</span><strong>RBAC</strong><small>Backend como autoridade</small></article>
    </section>
    <section className="superadmin-grid">
      <article className="superadmin-panel"><div className="panel-heading"><div><span className="eyebrow">CONTROLE</span><h2>Ações de governança</h2></div></div><div className="quick-actions"><button type="button" onClick={() => onNavigate('empresas')}>Cadastrar empresa</button><button type="button" onClick={() => onNavigate('usuarios')}>Revisar acessos</button><button type="button" onClick={() => onNavigate('transferencias')}>Planejar transferência</button></div></article>
      <article className="superadmin-panel"><div className="panel-heading"><div><span className="eyebrow">INTEGRIDADE</span><h2>Postura operacional</h2></div><StatusPill type="success" label="Protegido" /></div><ul className="audit-list"><li><span>Rotas globais</span><strong>Sanctum + superadmin</strong></li><li><span>Troca de contexto</span><strong>Explícita</strong></li><li><span>Migração</span><strong>Revisão obrigatória</strong></li></ul></article>
    </section>
  </>
}

function Companies({ empresas, clientesSaas, form, setForm, onSubmit, onManageCompanies, onReload }: { empresas: Empresa[]; clientesSaas: SaasCustomer[]; form: { razao_social: string; nome_fantasia: string; cnpj: string; cliente_saas_id: string }; setForm: (value: { razao_social: string; nome_fantasia: string; cnpj: string; cliente_saas_id: string }) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onManageCompanies: () => void; onReload: () => Promise<void> }) {
  const [selected, setSelected] = useState<Empresa | null>(null)
  const [branch, setBranch] = useState({ codigo: '', nome: '', cnpj: '', matriz: false, status: true })
  const [branchError, setBranchError] = useState<string | null>(null)
  const companyLookup = useCnpjLookup((data) => setForm({ ...form, razao_social: form.razao_social || data.razao_social || '', nome_fantasia: form.nome_fantasia || data.nome_fantasia || '' }))
  const branchLookup = useCnpjLookup((data) => setBranch((current) => ({ ...current, nome: current.nome || data.nome_fantasia || data.razao_social || '' })))
  useEffect(() => {
    const cnpj = maskCnpj(form.cnpj)
    if (cnpj !== form.cnpj) setForm({ ...form, cnpj })
  }, [form, setForm])
  useEffect(() => {
    const cnpj = maskCnpj(branch.cnpj)
    if (cnpj !== branch.cnpj) setBranch({ ...branch, cnpj })
  }, [branch])
  async function addBranch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected) return
    setBranchError(null)
    try {
      await tenantService.createAdminEstabelecimento(selected.id, { ...branch, cnpj: onlyDigits(branch.cnpj) })
      setBranch({ codigo: '', nome: '', cnpj: '', matriz: false, status: true })
      await onReload()
    } catch (cause) {
      setBranchError(cause instanceof Error ? cause.message : 'Não foi possível cadastrar o estabelecimento.')
    }
  }
  const getEmpresaCnpj = (empresa: Empresa): string =>
    empresa.cnpj || empresa.estabelecimentos.find((e) => e.matriz)?.cnpj || empresa.estabelecimentos[0]?.cnpj || ''
  const exportarEmpresas = () => {
    exportarTabelaXlsx(
      'superadmin-empresas.xlsx',
      ['Nome Fantasia', 'Razão Social', 'CNPJ', 'Matrizes', 'Filiais', 'Status'],
      empresas.map((empresa) => [
        empresa.nome_fantasia || '—',
        empresa.razao_social,
        getEmpresaCnpj(empresa) ? maskCnpj(getEmpresaCnpj(empresa)) : '—',
        empresa.estabelecimentos.filter((e) => e.matriz).length,
        empresa.estabelecimentos.filter((e) => !e.matriz).length,
        empresa.status !== false ? 'Ativa' : 'Inativa',
      ]),
      'Empresas',
    )
  }
  return <section className="superadmin-grid companies-layout"><article className="superadmin-panel"><div className="panel-heading"><div><span className="eyebrow">NOVO TENANT</span><h2>Cadastrar empresa</h2></div></div><form className="admin-form" onSubmit={onSubmit}><div className="admin-field"><label htmlFor="cliente-saas-select">Cliente SaaS</label><CustomSelect id="cliente-saas-select" value={form.cliente_saas_id} options={clientesSaas.map((c) => ({ value: String(c.id), label: c.nome_fantasia || c.razao_social }))} onChange={(val) => setForm({ ...form, cliente_saas_id: val })} placeholder="Selecione o cliente..." /></div><label htmlFor="razao-social">Razão social<input id="razao-social" required value={form.razao_social} onChange={(event) => setForm({ ...form, razao_social: event.target.value })} /></label><label htmlFor="nome-fantasia">Nome fantasia<input id="nome-fantasia" value={form.nome_fantasia} onChange={(event) => setForm({ ...form, nome_fantasia: event.target.value })} /></label><label htmlFor="cnpj">CNPJ<input id="cnpj" required inputMode="numeric" maxLength={18} value={form.cnpj} onChange={(event) => setForm({ ...form, cnpj: maskCnpj(event.target.value) })} onBlur={() => void companyLookup.lookup(form.cnpj)} /><small role="status" aria-live="polite">{companyLookup.loading ? 'Consultando CNPJ…' : companyLookup.error || ''}</small></label><button className="btn-primary" type="submit">Cadastrar</button></form>{selected && <form className="admin-form branch-form" onSubmit={addBranch}><h3>Nova unidade em {selected.nome_fantasia || selected.razao_social}</h3>{branchError && <p className="superadmin-alert" role="alert">{branchError}</p>}<div className="admin-field"><label htmlFor="branch-tipo">Tipo de unidade</label><CustomSelect id="branch-tipo" value={branch.matriz ? 'matriz' : 'filial'} options={[{ value: 'matriz', label: 'Matriz' }, { value: 'filial', label: 'Filial' }]} onChange={(val) => setBranch({ ...branch, matriz: val === 'matriz' })} /></div><label htmlFor="branch-code">Código<input id="branch-code" required value={branch.codigo} onChange={(event) => setBranch({ ...branch, codigo: event.target.value.replace(/-/g, '').toUpperCase() })} placeholder={branch.matriz ? 'Ex.: MATRIZ' : 'Ex.: FIL001'} /></label><label htmlFor="branch-name">Nome<input id="branch-name" required value={branch.nome} onChange={(event) => setBranch({ ...branch, nome: event.target.value })} /></label><label htmlFor="branch-cnpj">CNPJ<input id="branch-cnpj" required inputMode="numeric" maxLength={18} value={branch.cnpj} onChange={(event) => setBranch({ ...branch, cnpj: maskCnpj(event.target.value) })} onBlur={() => void branchLookup.lookup(branch.cnpj)} /><small role="status" aria-live="polite">{branchLookup.loading ? 'Consultando CNPJ…' : branchLookup.error || ''}</small></label><button className="btn-secondary" type="submit">Cadastrar unidade</button></form>}</article><article className="superadmin-panel table-panel"><div className="panel-heading"><div><span className="eyebrow">LISTAGEM GLOBAL</span><h2>Empresas e estabelecimentos</h2></div><div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}><span className="table-count">{empresas.length} registros</span><BotaoExportar onClick={exportarEmpresas} /><button type="button" className="btn-secondary" onClick={onManageCompanies}>Gerenciar no cadastro</button></div></div><div className="table-scroll"><table><thead><tr><th>Empresa</th><th>CNPJ</th><th>Unidades</th><th>Status</th><th>Ações</th></tr></thead><tbody>{empresas.map((empresa) => { const matrizCount = empresa.estabelecimentos.filter((e) => e.matriz).length; const filialCount = empresa.estabelecimentos.filter((e) => !e.matriz).length; return <tr key={empresa.id}><td><strong>{empresa.nome_fantasia || empresa.razao_social}</strong><small>{empresa.razao_social}</small></td><td className="tabular-nums">{getEmpresaCnpj(empresa) ? maskCnpj(getEmpresaCnpj(empresa)) : '—'}</td><td>{matrizCount} matriz · {filialCount} filiais</td><td><StatusPill type={empresa.status !== false ? 'success' : 'error'} label={empresa.status !== false ? 'Ativa' : 'Inativa'} /></td><td><button className="table-action" type="button" onClick={() => setSelected(empresa)}>Adicionar unidade</button></td></tr> })}</tbody></table></div></article></section>
}

function Configurations({ configuracoes, onSaved }: { configuracoes: ConfigRecord[]; onSaved: () => Promise<void> }) { const [draft, setDraft] = useState<Record<string, string>>({}); async function save(config: ConfigRecord) { await apiRequest(`/admin/configuracoes/${encodeURIComponent(config.chave)}`, { method: 'PUT', body: JSON.stringify({ valor: { value: draft[config.chave] ?? JSON.stringify(config.valor) }, descricao: config.descricao }) }); await onSaved() } return <section className="superadmin-panel"><div className="panel-heading"><div><span className="eyebrow">POLÍTICAS DO AMBIENTE</span><h2>Configurações globais</h2><p>Alterações são salvas pelo endpoint protegido e registradas no histórico.</p></div></div><div className="config-list">{configuracoes.length === 0 ? <p>Nenhuma configuração cadastrada.</p> : configuracoes.map((config) => <div className="config-row" key={config.chave}><label htmlFor={`config-${config.id}`}>{config.chave}<small>{config.descricao}</small></label><input id={`config-${config.id}`} value={draft[config.chave] ?? JSON.stringify(config.valor)} onChange={(event) => setDraft({ ...draft, [config.chave]: event.target.value })} /><button className="btn-secondary" type="button" onClick={() => void save(config)}>Salvar</button></div>)}</div></section> }

function Users({ usuarios, empresas }: { usuarios: UserRecord[]; empresas: Empresa[] }) {
  const exportarUsuarios = () => {
    exportarTabelaXlsx(
      'superadmin-usuarios.xlsx',
      ['Nome', 'E-mail', 'Perfil', 'Empresa', 'Status', 'Privilégio'],
      usuarios.map((user) => [
        user.nome,
        user.email,
        user.perfil,
        empresas.find((empresa) => empresa.id === user.empresa_id)?.nome_fantasia || 'Contexto não informado',
        user.status === false ? 'Inativo' : 'Ativo',
        user.perfil === 'superadmin' ? 'Global' : 'Tenant',
      ]),
      'Usuários',
    )
  }
  return <section className="superadmin-panel table-panel"><div className="panel-heading"><div><span className="eyebrow">IDENTIDADES</span><h2>Usuários e contextos</h2><p>Lista global para revisão. A associação a uma empresa deve ser confirmada no contexto autorizado.</p></div><div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}><span className="table-count">{usuarios.length} usuários</span><BotaoExportar onClick={exportarUsuarios} /></div></div><div className="table-scroll"><table><thead><tr><th>Usuário</th><th>Perfil</th><th>Empresa</th><th>Status</th><th>Privilégio</th></tr></thead><tbody>{usuarios.map((user) => <tr key={user.id}><td><strong>{user.nome}</strong><small>{user.email}</small></td><td>{user.perfil}</td><td>{empresas.find((empresa) => empresa.id === user.empresa_id)?.nome_fantasia || 'Contexto não informado'}</td><td><StatusPill type={user.status === false ? 'error' : 'success'} label={user.status === false ? 'Inativo' : 'Ativo'} /></td><td>{user.perfil === 'superadmin' ? <StatusPill type="warning" label="Global" /> : <StatusPill type="neutral" label="Tenant" />}</td></tr>)}</tbody></table></div></section>
}

function Transfer({ empresas, sourceId, destinationId, setSourceId, setDestinationId, acknowledged, setAcknowledged }: { empresas: Empresa[]; sourceId: string; destinationId: string; setSourceId: (value: string) => void; setDestinationId: (value: string) => void; acknowledged: boolean; setAcknowledged: (value: boolean) => void }) {
  const valid = sourceId !== '' && destinationId !== '' && sourceId !== destinationId && acknowledged
  const options = [{ value: '', label: 'Selecione' }, ...empresas.map((empresa) => ({ value: String(empresa.id), label: empresa.nome_fantasia || empresa.razao_social }))]
  return <section className="superadmin-grid"><article className="superadmin-panel"><div className="panel-heading"><div><span className="eyebrow">OPERAÇÃO SENSÍVEL</span><h2>Transferir dados entre contextos</h2><p>Fluxo preparado para revisão. Nenhuma transferência é executada sem endpoint de backend com auditoria, idempotência e autorização.</p></div></div><div className="transfer-steps"><span className="done">1 · Origem e destino</span><span>2 · Prévia e validação</span><span>3 · Confirmação forte</span><span>4 · Log de auditoria</span></div><div className="admin-form"><div className="admin-field"><label htmlFor="transfer-source">Contexto de origem</label><CustomSelect id="transfer-source" value={sourceId} options={options} onChange={setSourceId} /></div><div className="admin-field"><label htmlFor="transfer-destination">Contexto de destino</label><CustomSelect id="transfer-destination" value={destinationId} options={options} onChange={setDestinationId} /></div><label className="check-row"><input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} /> Confirmo que a operação exige validação de escopo e registro auditável.</label><button className="btn-primary" type="button" disabled={!valid} title="Disponível quando o endpoint seguro de transferência estiver habilitado">Solicitar prévia segura</button></div></article><aside className="superadmin-panel safety-panel"><span className="eyebrow">GUARDRAILS</span><h2>Não destrua dados por engano</h2><ul><li>Sem exclusão física durante a prévia</li><li>Bloqueio de origem e destino iguais</li><li>Confirmação explícita antes da execução</li><li>Registro do solicitante, escopo e resultado</li></ul></aside></section>
}

export default Superadmin

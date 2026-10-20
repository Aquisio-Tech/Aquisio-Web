import { useEffect, useMemo, useState, type FormEvent } from 'react'
import PageHeader from '../../../components/PageHeader'
import { tenantService, type Empresa, type Estabelecimento } from '../../../services/tenantService'
import './style.css'
import { maskCnpj, onlyDigits } from '../../../utils/masks'
import { useCnpjLookup } from '../../../hooks/useCnpjLookup'
import { useTenant } from '../../../context/TenantContext'

const emptyCompany = { razao_social: '', nome_fantasia: '', cnpj: '', status: true }
const emptyBranch = { codigo: '', nome: '', cnpj: '', matriz: false, status: true }

function Empresas() {
  const [empresas, setEmpresas] = useState<Empresa[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [branch, setBranch] = useState(emptyBranch)
  const [company, setCompany] = useState(emptyCompany)
  const [companyOpen, setCompanyOpen] = useState(false)
  const [editingCompany, setEditingCompany] = useState<Empresa | null>(null)
  const [editingBranch, setEditingBranch] = useState<Estabelecimento | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const companyLookup = useCnpjLookup((data) => setCompany((current) => ({ ...current, razao_social: current.razao_social || data.razao_social || '', nome_fantasia: current.nome_fantasia || data.nome_fantasia || '' })))
  const branchLookup = useCnpjLookup((data) => setBranch((current) => ({ ...current, nome: current.nome || data.nome_fantasia || '' })))
  const { reload: reloadTenantContext } = useTenant()

  const selected = useMemo(() => empresas.find((empresa) => empresa.id === selectedId) ?? empresas[0], [empresas, selectedId])

  async function load() {
    setLoading(true)
    setError('')
    try {
      const data = await tenantService.listAdmin()
      setEmpresas(data)
      setSelectedId((current) => current ?? data[0]?.id ?? null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as empresas.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  useEffect(() => {
    if (editingCompany) setCompany((current) => ({ ...current, cnpj: maskCnpj(current.cnpj) }))
  }, [editingCompany])

  useEffect(() => {
    if (editingBranch) setBranch((current) => ({ ...current, cnpj: maskCnpj(current.cnpj) }))
  }, [editingBranch])

  async function handleCompanySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    try {
       if (editingCompany) await tenantService.updateEmpresa(editingCompany.id, { ...company, cnpj: onlyDigits(company.cnpj) })
       else await tenantService.createEmpresa({ ...company, cnpj: onlyDigits(company.cnpj) })
      setCompany(emptyCompany)
      setEditingCompany(null)
      setCompanyOpen(false)
       await load()
       await reloadTenantContext()
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Não foi possível cadastrar a empresa.')
    } finally { setSaving(false) }
  }

  async function handleBranchSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected) return
    setSaving(true)
    setFormError('')
    try {
       const payload = { ...branch, cnpj: onlyDigits(branch.cnpj) }
      if (editingBranch) await tenantService.updateAdminEstabelecimento(selected.id, editingBranch.id, payload)
      else await tenantService.createAdminEstabelecimento(selected.id, payload)
      setBranch(emptyBranch)
      setEditingBranch(null)
       await load()
       await reloadTenantContext()
    } catch (cause) { setFormError(cause instanceof Error ? cause.message : 'Não foi possível salvar o estabelecimento.')
    } finally { setSaving(false) }
  }

  return (
    <div className="page-container empresas-page">
      <PageHeader title="Empresas e estabelecimentos" description="Organize os contextos operacionais e suas matrizes e filiais." />
      {error && <div className="empresas-alert" role="alert">{error}<button type="button" className="btn-secondary" onClick={() => void load()}>Tentar novamente</button></div>}
      <div className="empresas-layout">
        <section className="empresas-panel" aria-labelledby="empresas-title">
          <div className="empresas-panel__heading"><div><h2 id="empresas-title">Empresas</h2><p>Selecione uma empresa para consultar seus estabelecimentos.</p></div><button type="button" className="btn-primary" onClick={() => { setEditingCompany(null); setCompany(emptyCompany); setCompanyOpen(true) }}>Nova empresa</button></div>
          {loading ? <p role="status" className="empresas-muted">Carregando contextos...</p> : empresas.length === 0 ? <p className="empresas-empty">Nenhuma empresa disponível.</p> : (
            <div className="empresas-list" role="listbox" aria-label="Empresas">
               {empresas.map((empresa) => <div className={`empresa-item ${empresa.id === selected?.id ? 'is-selected' : ''}`} key={empresa.id}><button type="button" role="option" aria-selected={empresa.id === selected?.id} onClick={() => setSelectedId(empresa.id)}><span>{empresa.nome_fantasia || empresa.razao_social}</span><small>{empresa.cnpj} · {empresa.estabelecimentos.filter((item) => item.status).length} estabelecimento(s) ativos</small></button><div><button type="button" className="btn-secondary" onClick={() => { setEditingCompany(empresa); setCompany({ razao_social: empresa.razao_social, nome_fantasia: empresa.nome_fantasia ?? '', cnpj: empresa.cnpj, status: empresa.status !== false }); setCompanyOpen(true) }}>Editar</button><button type="button" className="btn-secondary" onClick={async () => { if (window.confirm('Excluir esta empresa?')) { await tenantService.deleteEmpresa(empresa.id); await load() } }}>Excluir</button></div></div>)}
            </div>
          )}
        </section>
        <section className="empresas-panel estabelecimentos-panel" aria-labelledby="estabelecimentos-title">
           <div className="empresas-panel__heading"><div><h2 id="estabelecimentos-title">Estabelecimentos</h2><p>{selected?.razao_social || 'Selecione uma empresa'}</p></div><span className="empresa-context-badge">{selected?.estabelecimentos.filter((item) => item.status).length ?? 0} ativos</span></div>
           {selected && <div className="table-scroll"><table><caption className="sr-only">Estabelecimentos da empresa selecionada</caption><thead><tr><th scope="col">Código</th><th scope="col">Nome</th><th scope="col">CNPJ</th><th scope="col">Tipo</th><th scope="col">Status</th><th scope="col">Ações</th></tr></thead><tbody>{selected.estabelecimentos.map((item: Estabelecimento) => <tr key={item.id}><td className="tabular-nums">{item.codigo}</td><td><strong>{item.nome}</strong></td><td className="tabular-nums">{item.cnpj}</td><td>{item.matriz ? 'Matriz' : 'Filial'}</td><td><span className={`status-badge ${item.status ? 'is-active' : ''}`}>{item.status ? 'Ativo' : 'Inativo'}</span></td><td><button type="button" className="btn-secondary" onClick={() => { setEditingBranch(item); setBranch({ codigo: item.codigo, nome: item.nome, cnpj: item.cnpj, matriz: item.matriz, status: item.status }) }}>Editar</button>{!item.matriz && <button type="button" className="btn-secondary" onClick={async () => { if (window.confirm('Excluir este estabelecimento?')) { await tenantService.deleteAdminEstabelecimento(selected.id, item.id); await load() } }}>Excluir</button>}</td></tr>)}</tbody></table></div>}
          {!selected && <p className="empresas-empty">Selecione uma empresa para ver os estabelecimentos.</p>}
        </section>
      </div>
      <section className="empresas-panel branch-form-panel" aria-labelledby="new-branch-title">
        <div className="empresas-panel__heading"><div><h2 id="new-branch-title">Novo estabelecimento</h2><p>Cadastre uma matriz ou filial no contexto selecionado.</p></div></div>
         <form className="branch-form" onSubmit={handleBranchSave}>
          <label>Código<input value={branch.codigo} onChange={(event) => setBranch({ ...branch, codigo: event.target.value })} placeholder="Ex.: FIL-001" /></label>
          <label>Nome<input value={branch.nome} onChange={(event) => setBranch({ ...branch, nome: event.target.value })} placeholder="Nome da unidade" /></label>
            <label>CNPJ<input value={branch.cnpj} onChange={(event) => setBranch({ ...branch, cnpj: maskCnpj(event.target.value) })} onBlur={() => void branchLookup.lookup(branch.cnpj)} placeholder="00.000.000/0000-00" inputMode="numeric" /><small role="status" aria-live="polite">{branchLookup.loading ? 'Consultando CNPJ…' : branchLookup.error || ''}</small></label>
          <label className="branch-check"><input type="checkbox" checked={branch.matriz} onChange={(event) => setBranch({ ...branch, matriz: event.target.checked })} /> Esta unidade é a matriz</label>
           <div className="branch-form__actions"><button className="btn-primary" type="submit" disabled={saving || !selected}>{saving ? 'Salvando...' : editingBranch ? 'Salvar estabelecimento' : 'Cadastrar estabelecimento'}</button>{editingBranch && <button type="button" className="btn-secondary" onClick={() => { setEditingBranch(null); setBranch(emptyBranch) }}>Cancelar</button>}</div>
          {formError && <p className="form-error" role="alert">{formError}</p>}
        </form>
      </section>
        {companyOpen && <div className="empresas-dialog-backdrop" role="dialog" aria-modal="true" aria-labelledby="new-company-title"><form className="empresas-dialog" onSubmit={handleCompanySubmit}><h2 id="new-company-title">{editingCompany ? 'Editar empresa' : 'Nova empresa'}</h2><label>Razão social<input required value={company.razao_social} onChange={(event) => setCompany({ ...company, razao_social: event.target.value })} /></label><label>Nome fantasia<input value={company.nome_fantasia} onChange={(event) => setCompany({ ...company, nome_fantasia: event.target.value })} /></label><label>CNPJ<input required inputMode="numeric" value={company.cnpj} onChange={(event) => setCompany({ ...company, cnpj: maskCnpj(event.target.value) })} onBlur={() => void companyLookup.lookup(company.cnpj)} /><small role="status" aria-live="polite">{companyLookup.loading ? 'Consultando CNPJ…' : companyLookup.error || ''}</small></label><label><input type="checkbox" checked={company.status} onChange={(event) => setCompany({ ...company, status: event.target.checked })} /> Ativa</label><div><button type="button" className="btn-secondary" onClick={() => { setCompanyOpen(false); setEditingCompany(null); setCompany(emptyCompany) }}>Cancelar</button><button className="btn-primary" type="submit" disabled={saving}>Salvar</button></div></form></div>}
    </div>
  )
}

export default Empresas

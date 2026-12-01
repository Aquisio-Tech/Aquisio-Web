import { useEffect, useMemo, useState } from 'react'
import IconeEmpresa from '../../../assets/iconeEmpresa.svg'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import Modal from '../../../components/Modal'
import AccordionSection from '../../../components/AccordionSection'
import FormField from '../../../components/FormField'
import ConfirmDialog from '../../../components/ConfirmDialog'
import SuccessFeedbackModal from '../../../components/FeedbackModal'
import { tenantService, type Empresa, type Estabelecimento } from '../../../services/tenantService'
import { saasCustomerService, type SaasCustomer } from '../../../services/saasCustomerService'
import { useTenant } from '../../../context/TenantContext'
import { usePermissions } from '../../../hooks/usePermissions'
import { useCnpjLookup } from '../../../hooks/useCnpjLookup'
import { maskCnpj, onlyDigits } from '../../../utils/masks'
import { exportarDataTableXlsx } from '../../../utils/exportarPlanilha'
import { extractFormErrors, FormAlert } from '../../../utils/formErrors'
import './style.css'

type ActiveTab = 'unidades' | 'empresas'

type FlatUnit = Estabelecimento & {
  empresaNome: string
}

const STATUS_OPTIONS = [
  { value: 'ativo', label: 'Ativo' },
  { value: 'inativo', label: 'Inativo' },
]

const TIPO_UNIDADE_OPTIONS = [
  { value: 'matriz', label: 'Matriz' },
  { value: 'filial', label: 'Filial' },
]

const UNIT_HEADERS = ['Empresa', 'Código', 'Unidade / Estabelecimento', 'CNPJ', 'Tipo', 'Status']
const COMPANY_HEADERS = ['Razão Social', 'Nome Fantasia', 'CNPJ', 'Unidades', 'Status']

function Empresas() {
  const { role } = usePermissions()
  const isSuperadmin = role === 'superadmin'
  const { reload: reloadTenantContext } = useTenant()

  const [activeTab, setActiveTab] = useState<ActiveTab>('unidades')
  const [empresas, setEmpresas] = useState<Empresa[]>([])
  const [clientesSaas, setClientesSaas] = useState<SaasCustomer[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [modalError, setModalError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const [unitFilters, setUnitFilters] = useState<Record<string, string>>({ status: 'ativo' })
  const [companyFilters, setCompanyFilters] = useState<Record<string, string>>({ status: 'ativo' })

  // Modais de Unidade (Matriz / Filial)
  const [unitCreateOpen, setUnitCreateOpen] = useState(false)
  const [unitEditOpen, setUnitEditOpen] = useState(false)
  const [unitViewOpen, setUnitViewOpen] = useState(false)
  const [selectedUnit, setSelectedUnit] = useState<FlatUnit | null>(null)
  const [unitForm, setUnitForm] = useState({
    empresaId: '',
    codigo: '',
    nome: '',
    cnpj: '',
    tipo: 'filial' as 'matriz' | 'filial',
    status: 'Ativo' as 'Ativo' | 'Inativo',
  })

  // Modais de Empresa
  const [companyCreateOpen, setCompanyCreateOpen] = useState(false)
  const [companyEditOpen, setCompanyEditOpen] = useState(false)
  const [companyViewOpen, setCompanyViewOpen] = useState(false)
  const [selectedCompany, setSelectedCompany] = useState<Empresa | null>(null)
  const [companyForm, setCompanyForm] = useState({
    clienteSaasId: '',
    razaoSocial: '',
    nomeFantasia: '',
    cnpj: '',
    codigoEstabelecimento: 'MATRIZ',
    nomeEstabelecimento: '',
    status: 'Ativo' as 'Ativo' | 'Inativo',
  })

  // Confirmations e Feedback
  const [confirmState, setConfirmState] = useState<{
    open: boolean
    title: string
    message: string
    confirmLabel: string
    destructive: boolean
    action: (() => Promise<void>) | null
  }>({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Confirmar',
    destructive: false,
    action: null,
  })
  const [feedback, setFeedback] = useState<{ open: boolean; title: string; message: string; stayInEdit?: boolean }>({
    open: false,
    title: '',
    message: '',
    stayInEdit: false,
  })

  const companyLookup = useCnpjLookup((data) => {
    setCompanyForm((current) => ({
      ...current,
      razaoSocial: current.razaoSocial || data.razao_social || '',
      nomeFantasia: current.nomeFantasia || data.nome_fantasia || '',
      nomeEstabelecimento: current.nomeEstabelecimento || data.nome_fantasia || data.razao_social || '',
    }))
  })

  const unitLookup = useCnpjLookup((data) => {
    setUnitForm((current) => ({
      ...current,
      nome: current.nome || data.nome_fantasia || data.razao_social || '',
    }))
  })

  async function load() {
    setLoading(true)
    setLoadError(null)
    try {
      if (isSuperadmin) {
        const [companyData, customersData] = await Promise.all([
          tenantService.listAdmin(),
          saasCustomerService.list().catch(() => [] as SaasCustomer[]),
        ])
        setEmpresas(companyData)
        setClientesSaas(customersData)
      } else {
        const { empresas: tenantCompanies } = await tenantService.list()
        const hydrated = await Promise.all(
          tenantCompanies.map(async (emp) => {
            try {
              const allBranches = await tenantService.listEstabelecimentosTenant(emp.id, true)
              return { ...emp, estabelecimentos: allBranches }
            } catch {
              return emp
            }
          }),
        )
        setEmpresas(hydrated)
      }
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : 'Não foi possível carregar empresas e estabelecimentos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [isSuperadmin])

  const allUnits = useMemo<FlatUnit[]>(() => {
    return empresas.flatMap((emp) =>
      (emp.estabelecimentos ?? []).map((est) => ({
        ...est,
        empresaNome: emp.nome_fantasia || emp.razao_social,
      })),
    )
  }, [empresas])

  const empresaFilterOptions = useMemo(
    () => empresas.map((emp) => ({ value: String(emp.id), label: emp.nome_fantasia || emp.razao_social })),
    [empresas],
  )

  const unitFilterFields: FilterFieldDef[] = [
    { type: 'select', key: 'empresa', label: 'Empresa', options: empresaFilterOptions },
    { type: 'text', key: 'codigo', label: 'Código', placeholder: 'Ex: MATRIZ ou FIL001' },
    { type: 'text', key: 'nome', label: 'Unidade / Estabelecimento', placeholder: 'Buscar por nome...' },
    { type: 'text', key: 'cnpj', label: 'CNPJ', placeholder: '00.000.000/0000-00' },
    { type: 'select', key: 'tipo', label: 'Tipo', options: TIPO_UNIDADE_OPTIONS },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
  ]

  const companyFilterFields: FilterFieldDef[] = [
    { type: 'text', key: 'razaoSocial', label: 'Razão Social / Fantasia', placeholder: 'Buscar por nome...' },
    { type: 'text', key: 'cnpj', label: 'CNPJ', placeholder: '00.000.000/0000-00' },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
  ]

  const openUnitCreate = () => {
    const defaultEmp = empresas[0]
    setUnitForm({
      empresaId: defaultEmp ? String(defaultEmp.id) : '',
      codigo: '',
      nome: '',
      cnpj: '',
      tipo: defaultEmp && defaultEmp.estabelecimentos.some((e) => e.matriz) ? 'filial' : 'matriz',
      status: 'Ativo',
    })
    setModalError('')
    setFieldErrors({})
    setUnitCreateOpen(true)
  }

  const openUnitView = (unit: FlatUnit) => {
    setSelectedUnit(unit)
    setUnitViewOpen(true)
  }

  const openUnitEdit = (id: string) => {
    const unit = allUnits.find((item) => String(item.id) === id)
    if (!unit) return
    setSelectedUnit(unit)
    setUnitForm({
      empresaId: String(unit.empresa_id),
      codigo: unit.codigo,
      nome: unit.nome,
      cnpj: maskCnpj(unit.cnpj),
      tipo: unit.matriz ? 'matriz' : 'filial',
      status: unit.status ? 'Ativo' : 'Inativo',
    })
    setModalError('')
    setFieldErrors({})
    setUnitEditOpen(true)
  }

  const openCompanyCreate = () => {
    setCompanyForm({
      clienteSaasId: clientesSaas[0] ? String(clientesSaas[0].id) : '',
      razaoSocial: '',
      nomeFantasia: '',
      cnpj: '',
      codigoEstabelecimento: 'MATRIZ',
      nomeEstabelecimento: '',
      status: 'Ativo',
    })
    setModalError('')
    setFieldErrors({})
    setCompanyCreateOpen(true)
  }

  const openCompanyView = (emp: Empresa) => {
    setSelectedCompany(emp)
    setCompanyViewOpen(true)
  }

  const openCompanyEdit = (id: string) => {
    const emp = empresas.find((item) => String(item.id) === id)
    if (!emp) return
    setSelectedCompany(emp)
    setCompanyForm({
      clienteSaasId: '',
      razaoSocial: emp.razao_social,
      nomeFantasia: emp.nome_fantasia ?? '',
      cnpj: maskCnpj(emp.cnpj),
      codigoEstabelecimento: 'MATRIZ',
      nomeEstabelecimento: '',
      status: emp.status !== false ? 'Ativo' : 'Inativo',
    })
    setModalError('')
    setFieldErrors({})
    setCompanyEditOpen(true)
  }

  const handleCreateUnit = async () => {
    const errors: Record<string, string> = {}
    if (!unitForm.empresaId) errors.empresaId = 'Campo obrigatório'
    if (!unitForm.codigo.trim()) errors.codigo = 'Campo obrigatório'
    if (!unitForm.nome.trim()) errors.nome = 'Campo obrigatório'
    if (onlyDigits(unitForm.cnpj).length !== 14) errors.cnpj = 'Informe um CNPJ válido com 14 dígitos'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setSaving(true)
      setModalError('')
      const empresaId = Number(unitForm.empresaId)
      const payload = {
        codigo: unitForm.codigo.trim(),
        nome: unitForm.nome.trim(),
        cnpj: onlyDigits(unitForm.cnpj),
        matriz: unitForm.tipo === 'matriz',
        status: true,
      }
      if (isSuperadmin) {
        await tenantService.createAdminEstabelecimento(empresaId, payload)
      } else {
        await tenantService.createEstabelecimento(payload, empresaId)
      }
      setUnitCreateOpen(false)
      await load()
      await reloadTenantContext()
      setFeedback({
        open: true,
        title: 'Unidade Cadastrada com Sucesso!',
        message: `A unidade "${payload.codigo} · ${payload.nome}" (${payload.matriz ? 'Matriz' : 'Filial'}) foi cadastrada com sucesso.`,
      })
    } catch (err: any) {
      const { fieldErrors: parsed, generalError } = extractFormErrors(err)
      setFieldErrors(parsed)
      setModalError(generalError || err?.message || 'Não foi possível cadastrar a unidade.')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateUnit = async (overrideStatus?: 'Ativo' | 'Inativo') => {
    if (!selectedUnit) return
    const targetStatus = overrideStatus ?? unitForm.status
    const errors: Record<string, string> = {}
    if (!unitForm.codigo.trim()) errors.codigo = 'Campo obrigatório'
    if (!unitForm.nome.trim()) errors.nome = 'Campo obrigatório'
    if (onlyDigits(unitForm.cnpj).length !== 14) errors.cnpj = 'Informe um CNPJ válido com 14 dígitos'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setConfirmState((prev) => ({ ...prev, open: false }))
      return
    }

    try {
      setSaving(true)
      setModalError('')
      const payload = {
        codigo: unitForm.codigo.trim(),
        nome: unitForm.nome.trim(),
        cnpj: onlyDigits(unitForm.cnpj),
        matriz: unitForm.tipo === 'matriz',
        status: targetStatus === 'Ativo',
      }
      if (isSuperadmin) {
        await tenantService.updateAdminEstabelecimento(selectedUnit.empresa_id, selectedUnit.id, payload)
      } else {
        await tenantService.updateEstabelecimentoTenant(selectedUnit.empresa_id, selectedUnit.id, payload)
      }
      setConfirmState((prev) => ({ ...prev, open: false }))
      const activated = overrideStatus === 'Ativo' && unitForm.status !== 'Ativo'
      if (activated) {
        setUnitForm((prev) => ({ ...prev, status: 'Ativo' }))
      } else {
        setUnitEditOpen(false)
      }
      await load()
      await reloadTenantContext()
      setFeedback({
        open: true,
        title: activated ? 'Unidade Reativada com Sucesso!' : 'Unidade Atualizada com Sucesso!',
        message: activated
          ? `A unidade "${payload.nome}" foi reativada com sucesso. Agora você pode editar os dados caso deseje.`
          : overrideStatus
            ? `A unidade "${payload.nome}" foi inativada com sucesso.`
            : `Os dados da unidade "${payload.nome}" foram atualizados com sucesso.`,
        stayInEdit: activated,
      })
    } catch (err: any) {
      setConfirmState((prev) => ({ ...prev, open: false }))
      const { fieldErrors: parsed, generalError } = extractFormErrors(err)
      setFieldErrors(parsed)
      setModalError(generalError || err?.message || 'Não foi possível atualizar a unidade.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteUnit = async (unit: FlatUnit) => {
    try {
      setSaving(true)
      setModalError('')
      if (isSuperadmin) {
        await tenantService.deleteAdminEstabelecimento(unit.empresa_id, unit.id)
      } else {
        await tenantService.deleteEstabelecimentoTenant(unit.empresa_id, unit.id)
      }
      setConfirmState((prev) => ({ ...prev, open: false }))
      setUnitEditOpen(false)
      await load()
      await reloadTenantContext()
      setFeedback({
        open: true,
        title: 'Unidade Excluída!',
        message: `A filial "${unit.nome}" foi removida com sucesso.`,
      })
    } catch (err: any) {
      setConfirmState((prev) => ({ ...prev, open: false }))
      setModalError(err?.message || 'Não foi possível excluir a unidade.')
    } finally {
      setSaving(false)
    }
  }

  const handleCreateCompany = async () => {
    const errors: Record<string, string> = {}
    if (isSuperadmin && !companyForm.clienteSaasId) errors.clienteSaasId = 'Campo obrigatório'
    if (!companyForm.razaoSocial.trim()) errors.razaoSocial = 'Campo obrigatório'
    if (onlyDigits(companyForm.cnpj).length !== 14) errors.cnpj = 'Informe um CNPJ válido com 14 dígitos'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setSaving(true)
      setModalError('')
      if (isSuperadmin) {
        await tenantService.createEmpresaAdmin({
          razao_social: companyForm.razaoSocial.trim(),
          nome_fantasia: companyForm.nomeFantasia.trim() || null,
          cnpj: onlyDigits(companyForm.cnpj),
          cliente_saas_id: Number(companyForm.clienteSaasId),
          status: true,
        })
      } else {
        await tenantService.createEmpresa({
          razao_social: companyForm.razaoSocial.trim(),
          nome_fantasia: companyForm.nomeFantasia.trim() || undefined,
          cnpj: onlyDigits(companyForm.cnpj),
          codigo_estabelecimento: companyForm.codigoEstabelecimento.trim() || 'MATRIZ',
          nome_estabelecimento: companyForm.nomeEstabelecimento.trim() || companyForm.nomeFantasia.trim() || companyForm.razaoSocial.trim(),
        })
      }
      setCompanyCreateOpen(false)
      await load()
      await reloadTenantContext()
      setFeedback({
        open: true,
        title: 'Empresa Cadastrada com Sucesso!',
        message: `A empresa "${companyForm.nomeFantasia || companyForm.razaoSocial}" foi cadastrada com sucesso.`,
      })
    } catch (err: any) {
      const { fieldErrors: parsed, generalError } = extractFormErrors(err)
      setFieldErrors(parsed)
      setModalError(generalError || err?.message || 'Não foi possível cadastrar a empresa.')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateCompany = async (overrideStatus?: 'Ativo' | 'Inativo') => {
    if (!selectedCompany) return
    const targetStatus = overrideStatus ?? companyForm.status
    const errors: Record<string, string> = {}
    if (!companyForm.razaoSocial.trim()) errors.razaoSocial = 'Campo obrigatório'
    if (onlyDigits(companyForm.cnpj).length !== 14) errors.cnpj = 'Informe um CNPJ válido com 14 dígitos'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setConfirmState((prev) => ({ ...prev, open: false }))
      return
    }

    try {
      setSaving(true)
      setModalError('')
      await tenantService.updateEmpresa(selectedCompany.id, {
        razao_social: companyForm.razaoSocial.trim(),
        nome_fantasia: companyForm.nomeFantasia.trim() || null,
        cnpj: onlyDigits(companyForm.cnpj),
        status: targetStatus === 'Ativo',
      })
      setConfirmState((prev) => ({ ...prev, open: false }))
      const activated = overrideStatus === 'Ativo' && companyForm.status !== 'Ativo'
      if (activated) {
        setCompanyForm((prev) => ({ ...prev, status: 'Ativo' }))
      } else {
        setCompanyEditOpen(false)
      }
      await load()
      await reloadTenantContext()
      setFeedback({
        open: true,
        title: activated ? 'Empresa Reativada com Sucesso!' : 'Empresa Atualizada com Sucesso!',
        message: activated
          ? `A empresa "${companyForm.razaoSocial}" foi reativada com sucesso. Agora você pode editar os dados caso deseje.`
          : overrideStatus
            ? `A empresa "${companyForm.razaoSocial}" foi inativada com sucesso.`
            : `Os dados da empresa "${companyForm.razaoSocial}" foram atualizados com sucesso.`,
        stayInEdit: activated,
      })
    } catch (err: any) {
      setConfirmState((prev) => ({ ...prev, open: false }))
      const { fieldErrors: parsed, generalError } = extractFormErrors(err)
      setFieldErrors(parsed)
      setModalError(generalError || err?.message || 'Não foi possível atualizar a empresa.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteCompany = async (emp: Empresa) => {
    try {
      setSaving(true)
      setModalError('')
      await tenantService.deleteEmpresa(emp.id)
      setConfirmState((prev) => ({ ...prev, open: false }))
      setCompanyEditOpen(false)
      await load()
      await reloadTenantContext()
      setFeedback({
        open: true,
        title: 'Empresa Excluída!',
        message: `A empresa "${emp.nome_fantasia || emp.razao_social}" foi removida com sucesso.`,
      })
    } catch (err: any) {
      setConfirmState((prev) => ({ ...prev, open: false }))
      setModalError(err?.message || 'Não foi possível excluir a empresa.')
    } finally {
      setSaving(false)
    }
  }

  const filteredUnitRows = useMemo<DataTableRow[]>(() => {
    return allUnits
      .filter((unit) => {
        if (unitFilters.empresa && String(unit.empresa_id) !== unitFilters.empresa) return false
        if (unitFilters.codigo && !unit.codigo.toLowerCase().includes(unitFilters.codigo.toLowerCase())) return false
        if (unitFilters.nome && !unit.nome.toLowerCase().includes(unitFilters.nome.toLowerCase())) return false
        if (unitFilters.cnpj && !onlyDigits(unit.cnpj).includes(onlyDigits(unitFilters.cnpj))) return false
        if (unitFilters.tipo) {
          const tipoLabel = unit.matriz ? 'matriz' : 'filial'
          if (tipoLabel !== unitFilters.tipo.toLowerCase()) return false
        }
        if (unitFilters.status) {
          const statusLabel = unit.status ? 'ativo' : 'inativo'
          if (statusLabel !== unitFilters.status.toLowerCase()) return false
        }
        return true
      })
      .map((unit) => ({
        id: String(unit.id),
        cells: [
          unit.empresaNome,
          { type: 'link', label: unit.codigo, onClick: () => openUnitView(unit) },
          unit.nome,
          maskCnpj(unit.cnpj),
          { type: 'status', label: unit.matriz ? 'Matriz' : 'Filial', variant: unit.matriz ? 'info' : 'neutral' },
          { type: 'status', label: unit.status ? 'Ativo' : 'Inativo', variant: unit.status ? 'success' : 'error' },
        ],
      }))
  }, [allUnits, unitFilters])

  const getCompanyCnpj = (emp: Empresa): string =>
    emp.cnpj || emp.estabelecimentos?.find((e) => e.matriz)?.cnpj || emp.estabelecimentos?.[0]?.cnpj || ''

  const filteredCompanyRows = useMemo<DataTableRow[]>(() => {
    return empresas
      .filter((emp) => {
        if (companyFilters.razaoSocial) {
          const query = companyFilters.razaoSocial.toLowerCase()
          const matchesRazao = emp.razao_social.toLowerCase().includes(query)
          const matchesFantasia = (emp.nome_fantasia ?? '').toLowerCase().includes(query)
          if (!matchesRazao && !matchesFantasia) return false
        }
        const companyCnpj = getCompanyCnpj(emp)
        if (companyFilters.cnpj && !onlyDigits(companyCnpj).includes(onlyDigits(companyFilters.cnpj))) return false
        if (companyFilters.status) {
          const statusLabel = emp.status !== false ? 'ativo' : 'inativo'
          if (statusLabel !== companyFilters.status.toLowerCase()) return false
        }
        return true
      })
      .map((emp) => {
        const matrizCount = emp.estabelecimentos.filter((e) => e.matriz).length
        const filialCount = emp.estabelecimentos.filter((e) => !e.matriz).length
        const companyCnpj = getCompanyCnpj(emp)
        return {
          id: String(emp.id),
          cells: [
            { type: 'link', label: emp.razao_social, onClick: () => openCompanyView(emp) },
            emp.nome_fantasia || '—',
            companyCnpj ? maskCnpj(companyCnpj) : '—',
            `${matrizCount} matriz · ${filialCount} filial(is)`,
            { type: 'status', label: emp.status !== false ? 'Ativo' : 'Inativo', variant: emp.status !== false ? 'success' : 'error' },
          ],
        }
      })
  }, [empresas, companyFilters])

  return (
    <div className="page-container empresas-page">
      <PageHeader
        title="Empresas e Estabelecimentos"
        description="Gerencie empresas, matrizes e filiais seguindo o padrão operacional do sistema."
      />

      <div className="empresas-tabs" role="tablist" aria-label="Visões de empresas e estabelecimentos">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'unidades'}
          className={`empresas-tab${activeTab === 'unidades' ? ' empresas-tab--active' : ''}`}
          onClick={() => setActiveTab('unidades')}
        >
          Unidades (Matriz e Filiais)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'empresas'}
          className={`empresas-tab${activeTab === 'empresas' ? ' empresas-tab--active' : ''}`}
          onClick={() => setActiveTab('empresas')}
        >
          Empresas ({empresas.length})
        </button>
      </div>

      {activeTab === 'unidades' ? (
        <>
          <FilterPanel
            key="filter-unidades"
            fields={unitFilterFields}
            defaultValues={{ status: 'ativo' }}
            onChange={setUnitFilters}
            onClear={() => setUnitFilters({ status: 'ativo' })}
          />
          <ActionBar
            onReload={load}
            primaryLabel="Cadastrar Unidade"
            onPrimary={openUnitCreate}
            secondaryLabel="Exportar"
            onSecondary={() => exportarDataTableXlsx('unidades-estabelecimentos.xlsx', UNIT_HEADERS, filteredUnitRows, 'Unidades')}
            count={filteredUnitRows.length}
          />
        </>
      ) : (
        <>
          <FilterPanel
            key="filter-empresas"
            fields={companyFilterFields}
            defaultValues={{ status: 'ativo' }}
            onChange={setCompanyFilters}
            onClear={() => setCompanyFilters({ status: 'ativo' })}
          />
          <ActionBar
            onReload={load}
            primaryLabel="Cadastrar Empresa"
            onPrimary={openCompanyCreate}
            secondaryLabel="Exportar"
            onSecondary={() => exportarDataTableXlsx('empresas.xlsx', COMPANY_HEADERS, filteredCompanyRows, 'Empresas')}
            count={filteredCompanyRows.length}
          />
        </>
      )}

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>{loadError}</span>
          <button type="button" className="btn-secondary" onClick={load} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      {activeTab === 'unidades' ? (
        <DataTable headers={UNIT_HEADERS} rows={filteredUnitRows} onEdit={openUnitEdit} />
      ) : (
        <DataTable
          headers={COMPANY_HEADERS}
          rows={filteredCompanyRows}
          onEdit={isSuperadmin ? openCompanyEdit : undefined}
        />
      )}

      {/* Modal: Cadastro de Unidade (Matriz / Filial) */}
      <Modal
        isOpen={unitCreateOpen}
        onClose={() => setUnitCreateOpen(false)}
        icon={IconeEmpresa}
        title="Cadastro de Unidade / Estabelecimento"
        onPrimary={handleCreateUnit}
        primaryLabel="Cadastrar"
        secondaryLabel="Fechar"
        onSecondary={() => setUnitCreateOpen(false)}
        isLoading={saving}
        width="680px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Vínculo e Classificação" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="Empresa"
                required
                type="select"
                value={unitForm.empresaId}
                error={fieldErrors.empresaId}
                options={empresaFilterOptions}
                onChange={(v) => {
                  setUnitForm({ ...unitForm, empresaId: v })
                  if (fieldErrors.empresaId) setFieldErrors((prev) => ({ ...prev, empresaId: '' }))
                }}
              />
              <FormField
                label="Tipo de Unidade"
                required
                type="select"
                value={unitForm.tipo}
                options={TIPO_UNIDADE_OPTIONS}
                onChange={(v) => setUnitForm({ ...unitForm, tipo: v as 'matriz' | 'filial' })}
              />
            </div>
          </AccordionSection>
          <AccordionSection title="2. Dados do Estabelecimento" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="Código"
                required
                error={fieldErrors.codigo}
                value={unitForm.codigo}
                placeholder={unitForm.tipo === 'matriz' ? 'Ex: MATRIZ' : 'Ex: FIL001'}
                onChange={(v) => {
                  setUnitForm({ ...unitForm, codigo: v.replace(/-/g, '').toUpperCase() })
                  if (fieldErrors.codigo) setFieldErrors((prev) => ({ ...prev, codigo: '' }))
                }}
              />
              <FormField label="Status" value="Ativo" disabled />
              <FormField
                label="CNPJ"
                required
                error={fieldErrors.cnpj}
                value={unitForm.cnpj}
                placeholder="00.000.000/0000-00"
                inputMode="numeric"
                onChange={(v) => {
                  setUnitForm({ ...unitForm, cnpj: maskCnpj(v) })
                  if (fieldErrors.cnpj) setFieldErrors((prev) => ({ ...prev, cnpj: '' }))
                }}
                onBlur={() => void unitLookup.lookup(unitForm.cnpj)}
              />
              <FormField
                label="Nome da Unidade"
                required
                error={fieldErrors.nome}
                value={unitForm.nome}
                placeholder="Ex: Matriz São Paulo"
                onChange={(v) => {
                  setUnitForm({ ...unitForm, nome: v })
                  if (fieldErrors.nome) setFieldErrors((prev) => ({ ...prev, nome: '' }))
                }}
              />
              {unitLookup.loading && (
                <small role="status" style={{ gridColumn: '1 / -1', color: 'var(--color-text-muted)' }}>
                  Consultando CNPJ…
                </small>
              )}
              {unitLookup.error && (
                <small role="status" style={{ gridColumn: '1 / -1', color: 'var(--color-text-muted)' }}>
                  {unitLookup.error}
                </small>
              )}
            </div>
          </AccordionSection>
        </div>
        <FormAlert message={modalError} />
      </Modal>

      {/* Modal: Edição de Unidade */}
      <Modal
        isOpen={unitEditOpen && selectedUnit !== null && !feedback.open}
        onClose={() => setUnitEditOpen(false)}
        icon={IconeEmpresa}
        title={selectedUnit ? `Edição de Unidade - ${selectedUnit.codigo}` : 'Edição de Unidade'}
        isLoading={saving}
        width="680px"
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className={`ui-modal__btn ${unitForm.status === 'Ativo' ? 'ui-modal__btn--danger' : 'ui-modal__btn--primary'}`}
                onClick={() => {
                  const activating = unitForm.status !== 'Ativo'
                  setConfirmState({
                    open: true,
                    title: `${activating ? 'Reativar' : 'Inativar'} Unidade`,
                    message: activating
                      ? `Deseja reativar a unidade "${unitForm.nome}" para seleção operacional?`
                      : `Deseja inativar a unidade "${unitForm.nome}"? Ela deixará de aparecer para seleção na barra superior.`,
                    confirmLabel: activating ? 'Reativar' : 'Inativar',
                    destructive: !activating,
                    action: async () => {
                      await handleUpdateUnit(activating ? 'Ativo' : 'Inativo')
                    },
                  })
                }}
              >
                {unitForm.status === 'Ativo' ? 'Inativar' : 'Ativar'}
              </button>
              {selectedUnit && !selectedUnit.matriz && (
                <button
                  type="button"
                  className="ui-modal__btn ui-modal__btn--danger"
                  onClick={() => {
                    setConfirmState({
                      open: true,
                      title: 'Excluir Filial',
                      message: `Tem certeza que deseja excluir permanentemente a filial "${selectedUnit.nome}"?`,
                      confirmLabel: 'Excluir',
                      destructive: true,
                      action: async () => {
                        await handleDeleteUnit(selectedUnit)
                      },
                    })
                  }}
                >
                  Excluir
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={() => setUnitEditOpen(false)} disabled={saving}>
                Fechar
              </button>
              {unitForm.status !== 'Inativo' && (
                <button type="button" className="ui-modal__btn ui-modal__btn--primary" onClick={() => void handleUpdateUnit()} disabled={saving}>
                  {saving ? 'Aguarde...' : 'Salvar'}
                </button>
              )}
            </div>
          </div>
        }
      >
        {selectedUnit && (
          <fieldset disabled={unitForm.status === 'Inativo'} style={{ border: 'none', padding: 0, margin: 0, opacity: unitForm.status === 'Inativo' ? 0.72 : 1 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <AccordionSection title="1. Vínculo e Classificação" defaultOpen={true}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
                <FormField label="Empresa" value={selectedUnit.empresaNome} disabled />
                <FormField
                  label="Tipo de Unidade"
                  type="select"
                  value={unitForm.tipo}
                  disabled={selectedUnit.matriz}
                  options={TIPO_UNIDADE_OPTIONS}
                  onChange={(v) => setUnitForm({ ...unitForm, tipo: v as 'matriz' | 'filial' })}
                />
              </div>
            </AccordionSection>
            <AccordionSection title="2. Dados do Estabelecimento" defaultOpen={true}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
                <FormField
                  label="Código"
                  required
                  error={fieldErrors.codigo}
                  value={unitForm.codigo}
                  onChange={(v) => {
                    setUnitForm({ ...unitForm, codigo: v })
                    if (fieldErrors.codigo) setFieldErrors((prev) => ({ ...prev, codigo: '' }))
                  }}
                />
                <FormField label="Status" value={unitForm.status} disabled />
                <FormField
                  label="CNPJ"
                  required
                  error={fieldErrors.cnpj}
                  value={unitForm.cnpj}
                  inputMode="numeric"
                  onChange={(v) => {
                    setUnitForm({ ...unitForm, cnpj: maskCnpj(v) })
                    if (fieldErrors.cnpj) setFieldErrors((prev) => ({ ...prev, cnpj: '' }))
                  }}
                  onBlur={() => void unitLookup.lookup(unitForm.cnpj)}
                />
                <FormField
                  label="Nome da Unidade"
                  required
                  error={fieldErrors.nome}
                  value={unitForm.nome}
                  onChange={(v) => {
                    setUnitForm({ ...unitForm, nome: v })
                    if (fieldErrors.nome) setFieldErrors((prev) => ({ ...prev, nome: '' }))
                  }}
                />
              </div>
            </AccordionSection>
          </div>
          </fieldset>
        )}
        <FormAlert message={modalError} />
      </Modal>

      {/* Modal: Visualização de Unidade */}
      <Modal
        isOpen={unitViewOpen && selectedUnit !== null}
        onClose={() => setUnitViewOpen(false)}
        icon={IconeEmpresa}
        title={selectedUnit ? `Visualização de Unidade - ${selectedUnit.codigo}` : 'Visualização de Unidade'}
        onPrimary={() => setUnitViewOpen(false)}
        primaryLabel="Fechar"
        width="680px"
      >
        {selectedUnit && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <AccordionSection title="1. Vínculo e Classificação" defaultOpen={true}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
                <FormField label="Empresa" value={selectedUnit.empresaNome} disabled />
                <FormField label="Tipo de Unidade" value={selectedUnit.matriz ? 'Matriz' : 'Filial'} disabled />
              </div>
            </AccordionSection>
            <AccordionSection title="2. Dados do Estabelecimento" defaultOpen={true}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
                <FormField label="Código" value={selectedUnit.codigo} disabled />
                <FormField label="Status" value={selectedUnit.status ? 'Ativo' : 'Inativo'} disabled />
                <FormField label="CNPJ" value={maskCnpj(selectedUnit.cnpj)} disabled />
                <FormField label="Nome da Unidade" value={selectedUnit.nome} disabled />
              </div>
            </AccordionSection>
          </div>
        )}
      </Modal>

      {/* Modal: Cadastro de Empresa */}
      <Modal
        isOpen={companyCreateOpen}
        onClose={() => setCompanyCreateOpen(false)}
        icon={IconeEmpresa}
        title="Cadastro de Empresa"
        onPrimary={handleCreateCompany}
        primaryLabel="Cadastrar"
        secondaryLabel="Fechar"
        onSecondary={() => setCompanyCreateOpen(false)}
        isLoading={saving}
        width="680px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Identificação da Empresa" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              {isSuperadmin && (
                <FormField
                  style={{ gridColumn: '1 / -1' }}
                  label="Cliente SaaS"
                  required
                  type="select"
                  value={companyForm.clienteSaasId}
                  error={fieldErrors.clienteSaasId}
                  options={clientesSaas.map((c) => ({ value: String(c.id), label: c.nome_fantasia || c.razao_social }))}
                  onChange={(v) => {
                    setCompanyForm({ ...companyForm, clienteSaasId: v })
                    if (fieldErrors.clienteSaasId) setFieldErrors((prev) => ({ ...prev, clienteSaasId: '' }))
                  }}
                />
              )}
              <FormField
                label="CNPJ"
                required
                error={fieldErrors.cnpj}
                value={companyForm.cnpj}
                placeholder="00.000.000/0000-00"
                inputMode="numeric"
                onChange={(v) => {
                  setCompanyForm({ ...companyForm, cnpj: maskCnpj(v) })
                  if (fieldErrors.cnpj) setFieldErrors((prev) => ({ ...prev, cnpj: '' }))
                }}
                onBlur={() => void companyLookup.lookup(companyForm.cnpj)}
              />
              <FormField label="Status" value="Ativo" disabled />
              <FormField
                label="Razão Social"
                required
                error={fieldErrors.razaoSocial}
                value={companyForm.razaoSocial}
                onChange={(v) => {
                  setCompanyForm({ ...companyForm, razaoSocial: v })
                  if (fieldErrors.razaoSocial) setFieldErrors((prev) => ({ ...prev, razaoSocial: '' }))
                }}
              />
              <FormField
                label="Nome Fantasia"
                value={companyForm.nomeFantasia}
                onChange={(v) => setCompanyForm({ ...companyForm, nomeFantasia: v })}
              />
            </div>
          </AccordionSection>
          {!isSuperadmin && (
            <AccordionSection title="2. Estabelecimento Matriz Inicial" defaultOpen={true}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
                <FormField
                  label="Código da Matriz"
                  value={companyForm.codigoEstabelecimento}
                  onChange={(v) => setCompanyForm({ ...companyForm, codigoEstabelecimento: v })}
                />
                <FormField
                  label="Nome da Matriz"
                  value={companyForm.nomeEstabelecimento}
                  placeholder="Opcional (padrão: Nome Fantasia)"
                  onChange={(v) => setCompanyForm({ ...companyForm, nomeEstabelecimento: v })}
                />
              </div>
            </AccordionSection>
          )}
        </div>
        <FormAlert message={modalError} />
      </Modal>

      {/* Modal: Edição de Empresa (Superadmin) */}
      <Modal
        isOpen={companyEditOpen && selectedCompany !== null && !feedback.open}
        onClose={() => setCompanyEditOpen(false)}
        icon={IconeEmpresa}
        title={selectedCompany ? `Edição de Empresa - ${selectedCompany.nome_fantasia || selectedCompany.razao_social}` : 'Edição de Empresa'}
        isLoading={saving}
        width="680px"
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className={`ui-modal__btn ${companyForm.status === 'Ativo' ? 'ui-modal__btn--danger' : 'ui-modal__btn--primary'}`}
                onClick={() => {
                  const activating = companyForm.status !== 'Ativo'
                  setConfirmState({
                    open: true,
                    title: `${activating ? 'Reativar' : 'Inativar'} Empresa`,
                    message: activating
                      ? `Deseja reativar a empresa "${companyForm.razaoSocial}"?`
                      : `Deseja inativar a empresa "${companyForm.razaoSocial}"?`,
                    confirmLabel: activating ? 'Reativar' : 'Inativar',
                    destructive: !activating,
                    action: async () => {
                      await handleUpdateCompany(activating ? 'Ativo' : 'Inativo')
                    },
                  })
                }}
              >
                {companyForm.status === 'Ativo' ? 'Inativar' : 'Ativar'}
              </button>
              {selectedCompany && (
                <button
                  type="button"
                  className="ui-modal__btn ui-modal__btn--danger"
                  onClick={() => {
                    setConfirmState({
                      open: true,
                      title: 'Excluir Empresa',
                      message: `Tem certeza que deseja excluir a empresa "${selectedCompany.nome_fantasia || selectedCompany.razao_social}"?`,
                      confirmLabel: 'Excluir',
                      destructive: true,
                      action: async () => {
                        await handleDeleteCompany(selectedCompany)
                      },
                    })
                  }}
                >
                  Excluir
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={() => setCompanyEditOpen(false)} disabled={saving}>
                Fechar
              </button>
              {companyForm.status !== 'Inativo' && (
                <button type="button" className="ui-modal__btn ui-modal__btn--primary" onClick={() => void handleUpdateCompany()} disabled={saving}>
                  {saving ? 'Aguarde...' : 'Salvar'}
                </button>
              )}
            </div>
          </div>
        }
      >
        <fieldset disabled={companyForm.status === 'Inativo'} style={{ border: 'none', padding: 0, margin: 0, opacity: companyForm.status === 'Inativo' ? 0.72 : 1 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <AccordionSection title="1. Identificação da Empresa" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="CNPJ"
                required
                error={fieldErrors.cnpj}
                value={companyForm.cnpj}
                inputMode="numeric"
                onChange={(v) => {
                  setCompanyForm({ ...companyForm, cnpj: maskCnpj(v) })
                  if (fieldErrors.cnpj) setFieldErrors((prev) => ({ ...prev, cnpj: '' }))
                }}
              />
              <FormField label="Status" value={companyForm.status} disabled />
              <FormField
                label="Razão Social"
                required
                error={fieldErrors.razaoSocial}
                value={companyForm.razaoSocial}
                onChange={(v) => {
                  setCompanyForm({ ...companyForm, razaoSocial: v })
                  if (fieldErrors.razaoSocial) setFieldErrors((prev) => ({ ...prev, razaoSocial: '' }))
                }}
              />
              <FormField
                label="Nome Fantasia"
                value={companyForm.nomeFantasia}
                onChange={(v) => setCompanyForm({ ...companyForm, nomeFantasia: v })}
              />
            </div>
          </AccordionSection>
        </div>
        </fieldset>
        <FormAlert message={modalError} />
      </Modal>

      {/* Modal: Visualização de Empresa */}
      <Modal
        isOpen={companyViewOpen && selectedCompany !== null}
        onClose={() => setCompanyViewOpen(false)}
        icon={IconeEmpresa}
        title={selectedCompany ? `Visualização de Empresa - ${selectedCompany.nome_fantasia || selectedCompany.razao_social}` : 'Visualização de Empresa'}
        onPrimary={() => setCompanyViewOpen(false)}
        primaryLabel="Fechar"
        width="680px"
      >
        {selectedCompany && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <AccordionSection title="1. Identificação da Empresa" defaultOpen={true}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
                <FormField label="CNPJ" value={maskCnpj(selectedCompany.cnpj)} disabled />
                <FormField label="Status" value={selectedCompany.status !== false ? 'Ativo' : 'Inativo'} disabled />
                <FormField label="Razão Social" value={selectedCompany.razao_social} disabled />
                <FormField label="Nome Fantasia" value={selectedCompany.nome_fantasia || '—'} disabled />
              </div>
            </AccordionSection>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        isDestructive={confirmState.destructive}
        isLoading={saving}
        onConfirm={() => {
          if (confirmState.action) void confirmState.action()
        }}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />

      <SuccessFeedbackModal
        isOpen={feedback.open}
        onClose={() => setFeedback((prev) => ({ ...prev, open: false, stayInEdit: false }))}
        title={feedback.title}
        message={feedback.message}
        durationSeconds={3}
      />
    </div>
  )
}

export default Empresas

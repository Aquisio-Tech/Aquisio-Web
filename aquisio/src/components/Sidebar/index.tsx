import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { NAVIGATION } from '../../config/navigation'
import { usePermissions } from '../../hooks/usePermissions'
import IconeHouse from '../../assets/iconeHouse.svg'
import IconeUsuario from '../../assets/iconeCadastroUsuario.svg'
import IconeDepartamentos from '../../assets/iconeDepartamentos.svg'
import IconeFornecedores from '../../assets/iconeFornecedores.svg'
import IconeProdutos from '../../assets/iconeProdutos.svg'
import IconeCategorias from '../../assets/iconeCategorias.svg'
import IconeCondPagamento from '../../assets/iconeCondPagamento.svg'
import IconeUniMedida from '../../assets/iconeUniMedida.svg'
import IconeSolicitacoes from '../../assets/iconeSolicitacoes.svg'
import IconeAutorizarSol from '../../assets/iconeAutorizarSol.svg'
import IconeAutorizarOC from '../../assets/iconeAutorizarOC.svg'
import IconeCotacoes from '../../assets/iconeCotacoes.svg'
import IconeOrdensCompra from '../../assets/iconeOrdensCompra.svg'
import IconeNotas from '../../assets/iconeNotas.svg'
import IconeImportacao from '../../assets/iconeImportacao.svg'
import IconeEmpresa from '../../assets/iconeEmpresa.svg'
import IconeSair from '../../assets/iconeSair.svg'
import IconeSeta from '../../assets/iconeSeta.svg'
import { authService } from '../../services/authService'
import './style.css'
import { useTenant } from '../../context/TenantContext'
import type { Empresa, Estabelecimento } from '../../services/tenantService'

// Mapeamento de rotas para os respectivos ícones
const routeIcons: Record<string, string> = {
  '/inicio': IconeHouse,
  '/superadmin': IconeHouse,
  '/superadmin/clientes': IconeEmpresa,
  '/cadastros/usuarios': IconeUsuario,
  '/cadastros/departamentos': IconeDepartamentos,
  '/cadastros/fornecedores': IconeFornecedores,
  '/cadastros/produtos': IconeProdutos,
  '/cadastros/categorias': IconeCategorias,
  '/cadastros/condicoes-pagamento': IconeCondPagamento,
  '/cadastros/unidades-medida': IconeUniMedida,
  '/solicitacoes': IconeSolicitacoes,
  '/solicitacoes/autorizacoes': IconeAutorizarSol,
  '/cotacoes': IconeCotacoes,
  '/ordens-compra': IconeOrdensCompra,
  '/ordens-compra/autorizacoes': IconeAutorizarOC,
  '/notas-fiscais': IconeNotas,
  '/notas-fiscais/importar': IconeImportacao,
}

function isActivePath(pathname: string, path: string) {
  if (pathname === path) return true
  if (!pathname.startsWith(`${path}/`)) return false

  const conflict = NAVIGATION
    .flatMap((section) => section.items)
    .some((item) => item.path !== path && item.path.startsWith(`${path}/`) && pathname.startsWith(item.path))

  return !conflict
}

export type SidebarProps = {
  isOpen?: boolean
  onClose?: () => void
}

type TenantOption =
  | { type: 'empresa'; empresa: Empresa }
  | { type: 'estabelecimento'; empresa: Empresa; estabelecimento: Estabelecimento }

function normalizeSearchValue(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase()
}

function TenantSwitcher() {
  const { empresas, empresa, estabelecimento, loading, error, selectContext } = useTenant()
  const [isOpen, setIsOpen] = useState(false)
  const [isClosing, setIsClosing] = useState(false)
  const [search, setSearch] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const options = useMemo<TenantOption[]>(() => empresas.flatMap((item) => [
    { type: 'empresa' as const, empresa: item },
    ...item.estabelecimentos.map((branch) => ({ type: 'estabelecimento' as const, empresa: item, estabelecimento: branch })),
  ]), [empresas])

  const filteredOptions = useMemo(() => {
    const query = normalizeSearchValue(search.trim())
    if (!query) return options

    return options.filter((option) => {
      const values = option.type === 'empresa'
        ? [option.empresa.nome_fantasia ?? '', option.empresa.razao_social, option.empresa.cnpj]
        : [option.estabelecimento.nome, option.estabelecimento.codigo, option.estabelecimento.cnpj, option.empresa.nome_fantasia ?? '', option.empresa.razao_social]
      return values.some((value) => normalizeSearchValue(value).includes(query))
    })
  }, [options, search])

  const selectedOptionKey = estabelecimento
    ? `estabelecimento-${empresa?.id}-${estabelecimento.id}`
    : empresa ? `empresa-${empresa.id}` : ''

  useEffect(() => {
    if (!isOpen) return
    searchRef.current?.focus()
  }, [isOpen])

  const closeMenu = () => {
    setIsClosing(true)
    setTimeout(() => {
      setIsOpen(false)
      setIsClosing(false)
    }, 140)
  }

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        if (!isClosing) closeMenu()
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [isClosing])

  useEffect(() => {
    setActiveIndex((current) => Math.min(current, Math.max(filteredOptions.length - 1, 0)))
  }, [filteredOptions.length])

  const open = () => {
    if (loading) return
    setSearch('')
    const currentIndex = options.findIndex((option) => {
      const key = option.type === 'empresa'
        ? `empresa-${option.empresa.id}`
        : `estabelecimento-${option.empresa.id}-${option.estabelecimento.id}`
      return key === selectedOptionKey
    })
    setActiveIndex(currentIndex >= 0 ? currentIndex : 0)
    setIsOpen(true)
  }

  const choose = (option: TenantOption) => {
    if (option.empresa.selectable === false) return
    closeMenu()
    setSearch('')
    if (option.type === 'empresa') {
      void selectContext(option.empresa.id)
    } else {
      void selectContext(option.empresa.id, option.estabelecimento.id)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((current) => filteredOptions.length ? (current + 1) % filteredOptions.length : 0)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((current) => filteredOptions.length ? (current - 1 + filteredOptions.length) % filteredOptions.length : 0)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const option = filteredOptions[activeIndex]
      if (option) choose(option)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      closeMenu()
      triggerRef.current?.focus()
    }
  }

  const selectedLabel = estabelecimento
    ? `${estabelecimento.codigo} · ${estabelecimento.nome}`
    : empresa?.nome_fantasia || empresa?.razao_social || 'Selecionar contexto'

  return (
    <div className="sidebar__tenant" ref={containerRef} aria-label="Contexto operacional">
      <span className="sidebar__tenant-label">Empresa e estabelecimento</span>
      <button
        ref={triggerRef}
        type="button"
        className="sidebar__tenant-trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls="tenant-context-options"
        disabled={loading}
        onClick={() => isOpen ? closeMenu() : open()}
      >
        <span className="sidebar__tenant-trigger-content">
          <strong>{empresa?.nome_fantasia || empresa?.razao_social || (loading ? 'Carregando contextos…' : 'Nenhuma empresa')}</strong>
          <small>{selectedLabel}</small>
        </span>
        <img src={IconeSeta} alt="" className="sidebar__tenant-chevron" aria-hidden="true" />
      </button>

      {isOpen && (
        <div className={`sidebar__tenant-menu ${isClosing ? 'sidebar__tenant-menu--closing' : ''}`}>
          <label className="sidebar__tenant-search-label" htmlFor="tenant-context-search">Buscar empresa ou filial</label>
          <input
            ref={searchRef}
            id="tenant-context-search"
            className="sidebar__tenant-search"
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-controls="tenant-context-options"
            aria-expanded="true"
            aria-activedescendant={filteredOptions[activeIndex] ? `tenant-option-${activeIndex}` : undefined}
            placeholder="Nome, CNPJ ou código"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setActiveIndex(0) }}
            onKeyDown={handleKeyDown}
          />
          <div id="tenant-context-options" className="sidebar__tenant-options" role="listbox" aria-label="Empresas e estabelecimentos" aria-busy={loading}>
            {loading && <p className="sidebar__tenant-state">Carregando contextos…</p>}
            {!loading && error && <p className="sidebar__tenant-state sidebar__tenant-state--error">Não foi possível carregar os contextos.</p>}
            {!loading && !error && !filteredOptions.length && <p className="sidebar__tenant-state">Nenhum resultado encontrado.</p>}
            {!loading && !error && filteredOptions.map((option, index) => {
              const isEmpresa = option.type === 'empresa'
              const key = isEmpresa ? `empresa-${option.empresa.id}` : `estabelecimento-${option.empresa.id}-${option.estabelecimento.id}`
              const name = isEmpresa ? (option.empresa.nome_fantasia || option.empresa.razao_social) : option.estabelecimento.nome
              const detail = isEmpresa ? option.empresa.cnpj : `${option.estabelecimento.codigo} · ${option.estabelecimento.cnpj}`
              return (
                <button
                  key={key}
                  id={`tenant-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={key === selectedOptionKey}
                  className={`sidebar__tenant-option${isEmpresa ? ' sidebar__tenant-option--company' : ' sidebar__tenant-option--branch'}${index === activeIndex ? ' sidebar__tenant-option--active' : ''}`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => choose(option)}
                  disabled={option.empresa.selectable === false}
                >
                  <span>{isEmpresa ? 'Empresa' : 'Filial'}</span>
                  <strong>{name}</strong>
                  <small>{detail}{option.empresa.selectable === false ? ' · Inativa' : ''}</small>
                </button>
              )
            })}
          </div>
        </div>
      )}
      {error && <p className="sidebar__tenant-error" role="alert">Não foi possível carregar os contextos.</p>}
    </div>
  )
}

function Sidebar({ isOpen = false, onClose }: SidebarProps) {
  const { can, role } = usePermissions()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  return (
    <aside
      id="main-sidebar"
      className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}
      aria-label="Navegação principal"
    >
      <TenantSwitcher />
      <nav className="sidebar__nav">
        {NAVIGATION.map((section) => {
           const items = section.items.filter((item) => can(item.permission) && (item.path !== '/superadmin' || role === 'superadmin'))
          if (!items.length) return null

          const links = items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => onClose?.()}
              className={() =>
                `sidebar__link${isActivePath(pathname, item.path) ? ' sidebar__link--active' : ''}`
              }
            >
              {routeIcons[item.path] && (
                <img
                  src={routeIcons[item.path]}
                  alt=""
                  className="sidebar__icon"
                  aria-hidden="true"
                />
              )}
              <span className="sidebar__link-label">{item.label}</span>
              {item.badge !== undefined && (
                <span className="sidebar__badge">{item.badge}</span>
              )}
            </NavLink>
          ))

          // Seção com comportamento collapsible (como CADASTROS ▾) com a mesma aparência de label
          if (section.collapsible) {
            const hasActiveChild = items.some((item) => isActivePath(pathname, item.path))
            return (
              <section className="sidebar__section" key={section.label}>
                <details className="sidebar__details" open={hasActiveChild || true}>
                  <summary className="sidebar__summary">
                    <span className="sidebar__label-text">{section.label}</span>
                    <img src={IconeSeta} alt="" className="sidebar__chevron" aria-hidden="true" />
                  </summary>
                  <div className="sidebar__section-links">
                    {links}
                  </div>
                </details>
              </section>
            )
          }

          // Seção padrão com label (como HOME, SOLICITAÇÕES, COMPRAS, FISCAL)
          return (
            <section className="sidebar__section" key={section.label}>
              <div className="sidebar__section-header">
                <span className="sidebar__label-text">{section.label}</span>
              </div>
              <div className="sidebar__section-links">
                {links}
              </div>
            </section>
          )
        })}
      </nav>

      <div className="sidebar__footer">
        <button
          type="button"
          className="sidebar__logout"
          title="Sair do sistema"
          onClick={async (e) => {
            e.preventDefault()
            await authService.logout()
          }}
        >
          <img
            src={IconeSair}
            alt=""
            className="sidebar__icon sidebar__icon--logout"
            aria-hidden="true"
          />
          <span>Sair</span>
        </button>
      </div>
    </aside>
  )
}

export default Sidebar

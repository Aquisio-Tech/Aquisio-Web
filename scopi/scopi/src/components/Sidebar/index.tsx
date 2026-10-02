import { NavLink, useLocation } from 'react-router-dom'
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
import IconeSair from '../../assets/iconeSair.svg'
import IconeSeta from '../../assets/iconeSeta.svg'
import { authService } from '../../services/authService'
import './style.css'
import { useTenant } from '../../context/TenantContext'

// Mapeamento de rotas para os respectivos ícones
const routeIcons: Record<string, string> = {
  '/inicio': IconeHouse,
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

function Sidebar({ isOpen = false, onClose }: SidebarProps) {
  const { can } = usePermissions()
  const { pathname } = useLocation()
  const { empresas, empresa, estabelecimento, loading, error, selectContext } = useTenant()

  return (
    <aside
      id="main-sidebar"
      className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}
      aria-label="Navegação principal"
    >
      <div className="sidebar__tenant" aria-label="Contexto operacional">
        <label htmlFor="tenant-company">Empresa</label>
        <select id="tenant-company" value={empresa?.id ?? ''} disabled={loading} onChange={(event) => void selectContext(Number(event.target.value))}>
          {empresas.map((item) => <option key={item.id} value={item.id}>{item.nome_fantasia || item.razao_social}</option>)}
        </select>
        <label htmlFor="tenant-branch">Filial</label>
        <select id="tenant-branch" value={estabelecimento?.id ?? ''} disabled={loading || !empresa} onChange={(event) => void selectContext(empresa!.id, Number(event.target.value))}>
          {empresa?.estabelecimentos.map((item) => <option key={item.id} value={item.id}>{item.codigo} · {item.nome}</option>)}
        </select>
        {error && <p className="sidebar__tenant-error" role="alert">{error}</p>}
      </div>
      <nav className="sidebar__nav">
        {NAVIGATION.map((section) => {
          const items = section.items.filter((item) => can(item.permission))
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
        <NavLink
          className="sidebar__logout"
          to="/"
          title="Sair do sistema"
          onClick={() => {
            authService.logout()
          }}
        >
          <img
            src={IconeSair}
            alt=""
            className="sidebar__icon sidebar__icon--logout"
            aria-hidden="true"
          />
          <span>Sair</span>
        </NavLink>
      </div>
    </aside>
  )
}

export default Sidebar

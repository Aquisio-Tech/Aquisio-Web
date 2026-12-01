import { useEffect, useState } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { NAVIGATION } from '../../config/navigation'
import { usePermissions } from '../../hooks/usePermissions'
import { NotificacoesService } from '../../services/apiServices'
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
import IconeEstabelecimentos from '../../assets/iconeEstabelecimentos.svg'
import IconeSair from '../../assets/iconeSair.svg'
import IconeSeta from '../../assets/iconeSeta.svg'
import { authService } from '../../services/authService'
import './style.css'

// Mapeamento de rotas para os respectivos ícones
const routeIcons: Record<string, string> = {
  '/inicio': IconeHouse,
  '/superadmin': IconeHouse,
  '/superadmin/clientes': IconeEmpresa,
  '/cadastros/empresas': IconeEstabelecimentos,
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
  const { can, role } = usePermissions()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [contagens, setContagens] = useState<{ solicitacoes: number; ordens_compra: number }>({
    solicitacoes: 0,
    ordens_compra: 0,
  })

  const podeAutorizar = can('solicitacoes.authorize') || can('ordens.authorize')

  useEffect(() => {
    if (!podeAutorizar) return

    let ativo = true
    const carregarContagens = async () => {
      const data = await NotificacoesService.autorizacoesContagens()
      if (ativo) {
        setContagens(data)
      }
    }

    void carregarContagens()
    const onAtualizar = () => {
      void carregarContagens()
    }
    window.addEventListener('aquisio:notif-update', onAtualizar)
    return () => {
      ativo = false
      window.removeEventListener('aquisio:notif-update', onAtualizar)
    }
  }, [podeAutorizar, pathname])

  const getDynamicBadge = (path: string, fallback?: string | number): string | number | undefined => {
    if (path === '/solicitacoes/autorizacoes') {
      return contagens.solicitacoes > 0 ? contagens.solicitacoes : undefined
    }
    if (path === '/ordens-compra/autorizacoes') {
      return contagens.ordens_compra > 0 ? contagens.ordens_compra : undefined
    }
    return fallback
  }

  return (
    <aside
      id="main-sidebar"
      className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}
      aria-label="Navegação principal"
    >
      <nav className="sidebar__nav">
        {NAVIGATION.map((section) => {
           const items = section.items.filter((item) => can(item.permission) && (item.path !== '/superadmin' || role === 'superadmin'))
          if (!items.length) return null

          const links = items.map((item) => {
            const badge = getDynamicBadge(item.path, item.badge)
            return (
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
                {badge !== undefined && (
                  <span className="sidebar__badge">{badge}</span>
                )}
              </NavLink>
            )
          })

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

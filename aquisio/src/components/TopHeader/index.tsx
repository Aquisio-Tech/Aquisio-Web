import { useEffect, useRef, useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import Logo from '../../assets/iconeLogo.svg'
import Empresa from '../../assets/iconeEmpresa.svg'
import Lupa from '../../assets/iconeLupa.svg'
import Seta from '../../assets/iconeSeta.svg'
import Notificacao from '../../assets/iconeNotificacao.svg'
import Usuario from '../../assets/iconeUsuario.svg'
import NotificationPanel, { useNotificationCount } from '../NotificationPanel'
import UserMenuModal from '../UserMenuModal'
import CustomSelect from '../CustomSelect'
import { authService } from '../../services/authService'
import { maskCnpj } from '../../utils/masks'
import './style.css'
import { useTenant } from '../../context/TenantContext'

type BreadcrumbInfo = {
  section?: string
  page: string
}

// Mapeamento completo de todas as rotas do ERP para o caminho/breadcrumb
const rotas: Record<string, BreadcrumbInfo> = {
  '/inicio': { page: 'Página Inicial' },
  '/superadmin': { section: 'Governança Global', page: 'Console do Superadmin' },
  '/superadmin/clientes': { section: 'Governança Global', page: 'Cadastros de Clientes' },
  '/cadastros/usuarios': { section: 'Cadastros', page: 'Usuários' },
  '/cadastros/empresas': { section: 'Cadastros', page: 'Empresas e Estabelecimentos' },
  '/cadastros/departamentos': { section: 'Cadastros', page: 'Departamentos' },
  '/cadastros/fornecedores': { section: 'Cadastros', page: 'Fornecedores' },
  '/cadastros/produtos': { section: 'Cadastros', page: 'Produtos' },
  '/cadastros/categorias': { section: 'Cadastros', page: 'Categorias' },
  '/cadastros/condicoes-pagamento': { section: 'Cadastros', page: 'Condições de Pagamento' },
  '/cadastros/unidades-medida': { section: 'Cadastros', page: 'Unidades de Medida' },
  '/solicitacoes': { section: 'Solicitações', page: 'Solicitações' },
  '/solicitacoes/autorizacoes': { section: 'Solicitações', page: 'Autorizações de Solicitações' },
  '/cotacoes': { section: 'Compras', page: 'Cotações' },
  '/ordens-compra': { section: 'Compras', page: 'Ordens de Compra' },
  '/ordens-compra/autorizacoes': { section: 'Compras', page: 'Autorizações de Ordens de Compra' },
  '/notas-fiscais': { section: 'Fiscal', page: 'Notas de Entrada' },
  '/notas-fiscais/importar': { section: 'Fiscal', page: 'Importação de NF-e' },
}

export type TopHeaderProps = {
  variant?: 'app' | 'auth'
  systemName?: string
  extraRight?: React.ReactNode
  onToggleSidebar?: () => void
  isSidebarOpen?: boolean
}

function TopHeader({ variant, systemName, extraRight, onToggleSidebar, isSidebarOpen }: TopHeaderProps = {}) {
  const [notifOpen, setNotifOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [contextOpen, setContextOpen] = useState(false)
  const contextRef = useRef<HTMLDivElement>(null)
  const unreadCount = useNotificationCount()
  const location = useLocation()
  const { empresas, empresa, estabelecimento, selectContext } = useTenant()
  const isAuthPage = variant === 'auth' || ['/', '/login', '/sobre', '/esqueci-senha', '/redefinir-senha'].includes(location.pathname)

  useEffect(() => {
    if (!contextOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('.custom-select__dropdown')) return
      if (!contextRef.current?.contains(target)) {
        setContextOpen(false)
      }
    }
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setContextOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [contextOpen])

  if (isAuthPage) {
    const nomeSistema = systemName ?? (empresa?.nome_fantasia || empresa?.razao_social || 'Empresa')
    return (
      <header className="top-header top-header--auth" aria-label="Cabeçalho institucional">
        <div className="top-header__content">
          <div className="top-header__left">
            <div className="top-header__brand">
              <img src={Logo} alt="Logo" className="top-header__logo" />
              <span className="top-header__wordmark">AQUISIO</span>
            </div>

            <div className="top-header__divider" aria-hidden="true" />

            <span className="top-header__system-name">
              {nomeSistema}
            </span>
          </div>

          <div className="top-header__right">
            {extraRight}
            <Link to="/sobre" className="top-header__about-link">Sobre o AQUISIO</Link>
          </div>
        </div>
      </header>
    )
  }

  const infoAtual = rotas[location.pathname] || { page: 'Página Inicial' }

  return (
    <header className="top-header">
      <div className="top-header__content">
        {/* Bloco Esquerdo: Logos, Empresa suave e Caminho */}
        <div className="top-header__left">
          {onToggleSidebar && (
            <button
              type="button"
              className="top-header__hamburger"
              onClick={onToggleSidebar}
              aria-label={isSidebarOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
              aria-expanded={isSidebarOpen}
              aria-controls="main-sidebar"
            >
              <span className="hamburger-line" />
              <span className="hamburger-line" />
              <span className="hamburger-line" />
            </button>
          )}
          <div className="top-header__brand">
              <img src={Logo} alt="Logo" className="top-header__logo" />
              <span className="top-header__wordmark">AQUISIO</span>
            </div>

          <div className="top-header__divider" aria-hidden="true" />

          {/* Grupo da Empresa: seletor único de empresa e unidade (Matriz / Filial) na TopHeader */}
          <div className="top-header__empresa" ref={contextRef}>
            <button
              type="button"
              className="top-header__empresa-summary"
              aria-expanded={contextOpen}
              aria-haspopup="dialog"
              onClick={() => setContextOpen((prev) => !prev)}
            >
              <img src={Empresa} alt="Empresa" />
              <div className="top-header__empresa-texto">
                <span className="top-header__empresa-sub">
                  {estabelecimento?.cnpj
                    ? maskCnpj(estabelecimento.cnpj)
                    : empresa?.cnpj
                      ? maskCnpj(empresa.cnpj)
                      : 'CNPJ não informado'}
                </span>
                <div className="top-header__empresa-linha">
                  <p>
                    {empresa?.nome_fantasia || empresa?.razao_social || 'Empresa'} ·{' '}
                    {estabelecimento
                      ? `${estabelecimento.nome} (${estabelecimento.matriz ? 'Matriz' : 'Filial'})`
                      : 'Matriz'}
                  </p>
                </div>
              </div>
              <img
                src={Seta}
                alt=""
                className={`top-header__context-chevron${contextOpen ? ' top-header__context-chevron--open' : ''}`}
                aria-hidden="true"
              />
            </button>
            {contextOpen && (
              <div className="top-header__context-menu" role="dialog" aria-label="Selecionar empresa e unidade operacional">
                <div className="top-header__context-field">
                  <label htmlFor="header-tenant-company">Empresa</label>
                  <CustomSelect
                    id="header-tenant-company"
                    value={empresa ? String(empresa.id) : ''}
                    disabled={!empresa}
                    options={empresas.map((item) => ({
                      value: String(item.id),
                      label: `${item.nome_fantasia || item.razao_social}${item.selectable === false ? ' (Inativa)' : ''}`,
                    }))}
                    onChange={(val) => {
                      const picked = empresas.find((item) => String(item.id) === val)
                      if (picked && picked.selectable !== false) {
                        void selectContext(picked.id)
                      }
                    }}
                  />
                </div>
                <div className="top-header__context-field">
                  <label htmlFor="header-tenant-branch">Unidade / Estabelecimento</label>
                  <CustomSelect
                    id="header-tenant-branch"
                    value={estabelecimento ? String(estabelecimento.id) : ''}
                    disabled={!empresa || !empresa.estabelecimentos.length}
                    options={(empresa?.estabelecimentos ?? []).map((item) => ({
                      value: String(item.id),
                      label: `${item.codigo} · ${item.nome} (${item.matriz ? 'Matriz' : 'Filial'})`,
                    }))}
                    onChange={(val) => {
                      if (empresa && val) {
                        void selectContext(empresa.id, Number(val))
                        setContextOpen(false)
                      }
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Caminho bem espaçado igual à imagem de referência */}
          <div className="top-header__caminho">
            <span className="raiz">AQUISIO</span>
            <span className="separador">›</span>
            {infoAtual.section && (
              <>
                <span className="submodulo">{infoAtual.section}</span>
                <span className="separador">›</span>
              </>
            )}
            <strong className="pagina">{infoAtual.page}</strong>
          </div>
        </div>

        {/* Bloco Direito: Pesquisa sem Ctrl+K, Notificação limpa e Usuário com contorno sutil */}
        <div className="top-header__right">
          <div className="top-header__search">
            <img src={Lupa} alt="Lupa" />
            <input type="search" placeholder="Buscar ordens, cotações, produtos..." aria-label="Pesquisar" />
          </div>

          <button
            type="button"
            className="btn-notificacao"
            aria-label="Notificações"
            title="Notificações"
            onClick={() => setNotifOpen((v) => !v)}
            style={{ position: 'relative' }}
          >
            <img src={Notificacao} alt="Notificações" />
            {unreadCount > 0 && (
              <span className="btn-notificacao__badge">{unreadCount}</span>
            )}
          </button>

          <NotificationPanel isOpen={notifOpen} onClose={() => setNotifOpen(false)} />

          {/* Grupo do Usuário com contorno no grupo todo */}
          <div
            className="top-header__usuario"
            title="Perfil do Usuário"
            role="button"
            tabIndex={0}
            onClick={() => setUserMenuOpen((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setUserMenuOpen((v) => !v)
              }
            }}
          >
            <img src={Usuario} alt="" aria-hidden="true" />
            <div className="top-header__usuario-texto">
              <p>{authService.getUsuario()?.nome || 'Usuário'}</p>
              <span>{authService.getUsuario()?.perfil ? authService.getUsuario()!.perfil!.charAt(0).toUpperCase() + authService.getUsuario()!.perfil!.slice(1) : (authService.getUsuario()?.departamento?.nome || 'Administrador')}</span>
            </div>
          </div>

          <UserMenuModal
            isOpen={userMenuOpen}
            onClose={() => setUserMenuOpen(false)}
            user={authService.getUsuario()}
            estabelecimento={estabelecimento}
          />
        </div>
      </div>
    </header>
  )
}

export default TopHeader

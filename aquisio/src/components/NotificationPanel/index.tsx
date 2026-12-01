import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { NotificacoesService, type NotificacaoItem } from '../../services/apiServices'
import { authService } from '../../services/authService'
import IconeSolicitacoes from '../../assets/iconeSolicitacoes.svg'
import IconeCotacoes from '../../assets/iconeCotacoes.svg'
import IconeOrdensCompra from '../../assets/iconeOrdensCompra.svg'
import IconeNotas from '../../assets/iconeNotas.svg'
import IconeAlerta from '../../assets/iconeAlerta.svg'
import IconeNotificacao from '../../assets/iconeNotificacao.svg'
import IconeSeta from '../../assets/iconeSeta.svg'
import './style.css'

export type Notification = NotificacaoItem & {
  icon?: string
}

export type NotificationPanelProps = {
  isOpen: boolean
  onClose: () => void
}

const ICONES_POR_CATEGORIA: Record<string, string> = {
  solicitacao: IconeSolicitacoes,
  cotacao: IconeCotacoes,
  ordem: IconeOrdensCompra,
  nota: IconeNotas,
  alerta: IconeAlerta,
  sistema: IconeNotificacao,
}

export function iconeDaNotificacao(categoria?: string): string {
  return ICONES_POR_CATEGORIA[categoria ?? ''] ?? IconeNotificacao
}

function getNotificationAction(n: Notification): { path: string; label: string } {
  const cat = (n.categoria || '').toLowerCase()
  const title = (n.title || '').toLowerCase()
  const body = (n.body || '').toLowerCase()

  if (cat === 'solicitacao' || title.includes('solicita') || body.includes('solicita')) {
    if (title.includes('aguardando autoriza') || body.includes('aguardando autoriza') || title.includes('para autoriza')) {
      return { path: '/solicitacoes/autorizacoes', label: 'Ver Autorizações' }
    }
    return { path: '/solicitacoes', label: 'Acessar Solicitações' }
  }
  if (cat === 'cotacao' || title.includes('cota') || body.includes('cota')) {
    return { path: '/cotacoes', label: 'Acessar Cotações' }
  }
  if (cat === 'ordem' || title.includes('ordem') || body.includes('ordem')) {
    if (title.includes('aguardando autoriza') || body.includes('aguardando autoriza') || title.includes('aguarda autoriza')) {
      return { path: '/ordens-compra/autorizacoes', label: 'Ver Autorizações de OC' }
    }
    return { path: '/ordens-compra', label: 'Acessar Ordens de Compra' }
  }
  if (cat === 'nota' || title.includes('nota') || title.includes('nf') || body.includes('nota') || body.includes('nf')) {
    return { path: '/notas-fiscais', label: 'Acessar Notas de Entrada' }
  }
  if (
    title.includes('colaborador') ||
    title.includes('usuário') ||
    title.includes('usuario') ||
    body.includes('colaborador') ||
    body.includes('usuário') ||
    body.includes('usuario')
  ) {
    return { path: '/cadastros/usuarios', label: 'Acessar Usuários' }
  }
  if (title.includes('estabelecimento') || title.includes('empresa') || body.includes('estabelecimento') || body.includes('empresa')) {
    return { path: '/cadastros/empresas', label: 'Acessar Empresas e Unidades' }
  }
  if (title.includes('departamento') || body.includes('departamento')) {
    return { path: '/cadastros/departamentos', label: 'Acessar Departamentos' }
  }
  if (title.includes('fornecedor') || body.includes('fornecedor')) {
    return { path: '/cadastros/fornecedores', label: 'Acessar Fornecedores' }
  }
  if (title.includes('produto') || body.includes('produto')) {
    return { path: '/cadastros/produtos', label: 'Acessar Produtos' }
  }
  if (title.includes('categoria') || body.includes('categoria')) {
    return { path: '/cadastros/categorias', label: 'Acessar Categorias' }
  }
  if (title.includes('unidade') || body.includes('unidade')) {
    return { path: '/cadastros/unidades-medida', label: 'Acessar Unidades de Medida' }
  }
  if (title.includes('condição') || title.includes('condicao') || body.includes('condição') || body.includes('condicao')) {
    return { path: '/cadastros/condicoes-pagamento', label: 'Acessar Condições de Pagamento' }
  }
  return { path: '/inicio', label: 'Acessar Painel Inicial' }
}

function NotificationPanel({ isOpen, onClose }: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const carregarNotificacoes = useCallback(async () => {
    try {
      setLoading(true)
      const list = await NotificacoesService.list()
      setNotifications(list)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isOpen) {
      void carregarNotificacoes()
    } else {
      setExpandedId(null)
    }
  }, [isOpen, carregarNotificacoes])

  async function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    await NotificacoesService.marcarTodasLidas()
    window.dispatchEvent(new CustomEvent('aquisio:notif-update'))
  }

  async function handleToggleExpand(n: Notification) {
    if (expandedId === n.id) {
      setExpandedId(null)
      return
    }

    setExpandedId(n.id)

    if (!n.read) {
      setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)))
      try {
        await NotificacoesService.marcarLida(n.id)
        window.dispatchEvent(new CustomEvent('aquisio:notif-update'))
      } catch {
        // silent
      }
    }
  }

  function handleActionClick(e: React.MouseEvent, path: string) {
    e.stopPropagation()
    onClose()
    navigate(path)
  }

  if (!isOpen) return null

  return (
    <>
      <div className="notif-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="notif-panel" role="dialog" aria-modal="true" aria-labelledby="notification-panel-title">
        <div className="notif-panel__header">
          <div className="notif-panel__header-left">
            <h2 id="notification-panel-title" className="notif-panel__title">Notificações</h2>
            <span className="notif-panel__badge">{notifications.filter(n => !n.read).length} novas</span>
          </div>
          {notifications.some((n) => !n.read) && (
            <button type="button" className="notif-panel__mark-all" onClick={markAllRead}>
              Marcar todas como lidas
            </button>
          )}
        </div>
        <div className="notif-panel__list">
          {loading && notifications.length === 0 ? (
            <div className="notif-empty-state">Carregando notificações...</div>
          ) : notifications.length === 0 ? (
            <div className="notif-empty-state">Nenhuma notificação disponível no momento.</div>
          ) : (
            notifications.map((n) => {
              const isExpanded = expandedId === n.id
              const action = getNotificationAction(n)
              const iconSrc = iconeDaNotificacao(n.categoria)

              return (
                <div
                  key={n.id}
                  className={`notif-item ${isExpanded ? 'notif-item--expanded' : ''} ${n.read ? 'notif-item--read' : 'notif-item--unread'}`}
                  onClick={() => handleToggleExpand(n)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleToggleExpand(n)
                    }
                  }}
                >
                  <div className="notif-item__header-row">
                    <span className={`notif-item__icon-wrap notif-item__icon-wrap--${n.categoria || 'sistema'}`}>
                      <img src={iconSrc} alt="" aria-hidden="true" className="notif-item__icon-img" />
                    </span>
                    <div className="notif-item__header-content">
                      <span className="notif-item__title">{n.title}</span>
                      <span className="notif-item__time">{n.time}</span>
                    </div>
                    <div className="notif-item__meta">
                      {!n.read && <span className="notif-item__dot" aria-label="Não lida" />}
                      <img
                        src={IconeSeta}
                        alt=""
                        aria-hidden="true"
                        className={`notif-item__chevron ${isExpanded ? 'notif-item__chevron--open' : ''}`}
                      />
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="notif-item__expanded-body">
                      <p className="notif-item__message">{n.body}</p>
                      <div className="notif-item__actions">
                        <button
                          type="button"
                          className="notif-item__action-btn"
                          onClick={(e) => handleActionClick(e, action.path)}
                        >
                          {action.label} →
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
        <div className="notif-panel__footer">
          <button type="button" className="notif-panel__close-btn" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </>
  )
}

export function useNotificationCount() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      return
    }

    let active = true

    const fetchCount = async () => {
      try {
        const c = await NotificacoesService.count()
        if (active) setCount(c)
      } catch {
        // ignora se não autenticado
      }
    }

    void fetchCount()
    const interval = setInterval(() => { void fetchCount() }, 30_000)

    const handleUpdate = () => {
      void fetchCount()
    }
    window.addEventListener('aquisio:notif-update', handleUpdate)

    return () => {
      active = false
      clearInterval(interval)
      window.removeEventListener('aquisio:notif-update', handleUpdate)
    }
  }, [])

  return count
}

export default NotificationPanel

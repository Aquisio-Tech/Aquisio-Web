import { useEffect, useState, useCallback } from 'react'
import NotificationDetailModal from '../NotificationDetailModal'
import { NotificacoesService, type NotificacaoItem } from '../../services/apiServices'
import { authService } from '../../services/authService'
import IconeSolicitacoes from '../../assets/iconeSolicitacoes.svg'
import IconeCotacoes from '../../assets/iconeCotacoes.svg'
import IconeOrdensCompra from '../../assets/iconeOrdensCompra.svg'
import IconeNotas from '../../assets/iconeNotas.svg'
import IconeAlerta from '../../assets/iconeAlerta.svg'
import IconeNotificacao from '../../assets/iconeNotificacao.svg'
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

function NotificationPanel({ isOpen, onClose }: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [selectedNotif, setSelectedNotif] = useState<Notification | null>(null)
  const [loading, setLoading] = useState(false)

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
    }
  }, [isOpen, carregarNotificacoes])

  async function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    await NotificacoesService.marcarTodasLidas()
  }

  async function handleOpenDetail(n: Notification) {
    if (!n.read) {
      setNotifications((prev) => prev.map((item) => item.id === n.id ? { ...item, read: true } : item))
      await NotificacoesService.marcarLida(n.id)
    }
    setSelectedNotif({ ...n, read: true, icon: iconeDaNotificacao(n.categoria) })
  }

  if (!isOpen) return null

  return (
    <>
      <div className="notif-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="notif-panel" role="dialog" aria-modal="true" aria-labelledby="notification-panel-title">
        <div className="notif-panel__header">
          <h2 id="notification-panel-title" className="notif-panel__title">Notificações</h2>
          {notifications.some((n) => !n.read) && (
            <button type="button" className="notif-panel__mark-all" onClick={markAllRead}>
              Marcar todas como lidas
            </button>
          )}
        </div>
        <div className="notif-panel__list">
          {loading && notifications.length === 0 ? (
            <div className="notif-item__body" style={{ padding: '20px 16px', textAlign: 'center' }}>Carregando notificações...</div>
          ) : notifications.length === 0 ? (
            <div className="notif-item__body" style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--color-muted)' }}>
              Nenhuma notificação disponível no momento.
            </div>
          ) : (
            notifications.map((n) => (
              <button
                type="button"
                key={n.id}
                className={`notif-item notif-item--${n.type}${n.read ? ' notif-item--read' : ''}`}
                onClick={() => handleOpenDetail(n)}
              >
                <span className={`notif-item__icon notif-item__icon--${n.type}`} aria-hidden="true">
                  <img src={iconeDaNotificacao(n.categoria)} alt="" />
                </span>
                <div className="notif-item__content">
                  <span className="notif-item__title">{n.title}</span>
                  <span className="notif-item__body">{n.body}</span>
                  <span className="notif-item__time">{n.time}</span>
                </div>
                {!n.read && <span className="notif-item__dot" aria-label="Não lida" />}
              </button>
            ))
          )}
        </div>
        <div className="notif-panel__footer">
          <button type="button" className="notif-panel__close-btn" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
      
      {selectedNotif && (
        <NotificationDetailModal
          isOpen={!!selectedNotif}
          onClose={() => setSelectedNotif(null)}
          notification={selectedNotif}
        />
      )}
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

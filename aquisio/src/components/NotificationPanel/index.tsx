import { useState } from 'react'
import NotificationDetailModal from '../NotificationDetailModal'
import './style.css'

export type Notification = {
  id: string
  type: 'info' | 'warning' | 'error' | 'success'
  icon: string
  title: string
  body: string
  time: string
  read: boolean
}

export type NotificationPanelProps = {
  isOpen: boolean
  onClose: () => void
}

function NotificationPanel({ isOpen, onClose }: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [selectedNotif, setSelectedNotif] = useState<Notification | null>(null)

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  function handleOpenDetail(n: Notification) {
    if (!n.read) {
      setNotifications((prev) => prev.map((item) => item.id === n.id ? { ...item, read: true } : item))
    }
    setSelectedNotif({ ...n, read: true })
  }

  if (!isOpen) return null

  return (
    <>
      <div className="notif-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="notif-panel" role="dialog" aria-modal="true" aria-labelledby="notification-panel-title">
        <div className="notif-panel__header">
          <h2 id="notification-panel-title" className="notif-panel__title">Notificações</h2>
          <button type="button" className="notif-panel__mark-all" onClick={markAllRead}>
            Marcar todas como lidas
          </button>
        </div>
        <div className="notif-panel__list">
          {notifications.length === 0 ? <div className="notif-item__body">Nenhuma notificação disponível.</div> : notifications.map((n) => (
            <button
              type="button"
              key={n.id}
              className={`notif-item notif-item--${n.type}${n.read ? ' notif-item--read' : ''}`}
              onClick={() => handleOpenDetail(n)}
            >
              <span className="notif-item__icon">
                <img src={n.icon} alt="" aria-hidden="true" style={{ width: '20px', opacity: 0.7 }} />
              </span>
              <div className="notif-item__content">
                <span className="notif-item__title">{n.title}</span>
                <span className="notif-item__body">{n.body}</span>
                <span className="notif-item__time">{n.time}</span>
              </div>
              {!n.read && <span className="notif-item__dot" aria-label="Não lida" />}
            </button>
          ))}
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
  return 0
}

export default NotificationPanel

import Modal from '../Modal'
import { Notification } from '../NotificationPanel'

interface NotificationDetailModalProps {
  isOpen: boolean
  onClose: () => void
  notification: Notification | null
}

export default function NotificationDetailModal({ isOpen, onClose, notification }: NotificationDetailModalProps) {
  if (!isOpen || !notification) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Detalhes da Notificação"
      primaryLabel="Ir para o registro"
      onPrimary={() => {
        // Mock navigation
        alert(`Navegando para o registro relacionado a: ${notification.title}`)
        onClose()
      }}
      secondaryLabel="Fechar"
      onSecondary={onClose}
      width="500px"
      icon={notification.icon}
    >
      <div style={{ padding: '8px' }}>
        <h3 style={{ fontSize: '18px', margin: '0 0 16px 0', color: 'var(--text-primary)' }}>{notification.title}</h3>
        <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '16px', display: 'flex', gap: '16px' }}>
          <span>{notification.time}</span>
          <span>{notification.read ? 'Lida' : 'Não Lida'}</span>
        </div>
        <p style={{ fontSize: '15px', color: 'var(--text-secondary)', lineHeight: '1.5', margin: 0 }}>
          {notification.body}
        </p>
      </div>
    </Modal>
  )
}

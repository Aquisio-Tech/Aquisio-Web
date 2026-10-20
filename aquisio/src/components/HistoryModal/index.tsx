import { useEffect, useState } from 'react'
import Modal from '../Modal'
import { HistoricoService } from '../../services/apiServices'
import './style.css'

export interface HistoryEvent {
  id: string
  date: string
  user: string
  type?: 'creation' | 'edit' | 'status_change'
  description?: string
  actionLabel?: string
  changes?: {
    field: string
    oldValue: string
    newValue: string
  }[]
}

export interface HistoryModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  entity: string
  entityId: string
}

export default function HistoryModal({
  isOpen,
  onClose,
  title,
  entity,
  entityId,
}: HistoryModalProps) {
  const [events, setEvents] = useState<HistoryEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    if (isOpen && entityId) {
      setIsLoading(true)
      HistoricoService.list(entity, entityId)
        .then((items) => {
          if (!cancelled) {
            setEvents(items)
            setIsLoading(false)
          }
        })
        .catch(() => {
          if (!cancelled) {
            setEvents([])
            setIsLoading(false)
          }
        })
    } else if (isOpen) {
      setEvents([])
      setIsLoading(false)
    }

    return () => {
      cancelled = true
    }
  }, [isOpen, entity, entityId])

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      width="600px"
      className="ui-backdrop--history"
    >
      <div className="hm-container">
        {isLoading ? (
          <div className="hm-loading">Carregando histórico...</div>
        ) : events.length === 0 ? (
          <div className="hm-empty">Nenhum evento registrado.</div>
        ) : (
          <ul className="hm-timeline">
            {events.map((ev) => (
              <li key={ev.id} className={`hm-event hm-event--${ev.type || 'default'}`}>
                <div className="hm-event-dot" />
                <div className="hm-event-content">
                  <div className="hm-event-header">
                    <span className="hm-event-date">{ev.date}</span>
                    <span className="hm-event-dot-sep">•</span>
                    <span className="hm-event-user">{ev.user}</span>
                  </div>
                  
                  {ev.actionLabel && (
                    <div className="hm-action-label">
                      {ev.actionLabel}
                    </div>
                  )}

                  {ev.description && (
                    <div className="hm-event-desc">{ev.description}</div>
                  )}

                  {(() => {
                    const safeChanges = (ev.changes || []).filter(
                      (c) => !c.field.toLowerCase().includes('senha') && !c.field.toLowerCase().includes('password')
                    )
                    if (safeChanges.length === 0) return null
                    return (
                      <div className="hm-changes">
                        {safeChanges.map((change, idx) => (
                          <div key={idx} className="hm-change-item">
                            <span className="hm-change-field">{change.field}:</span>
                            <span className="hm-change-old">{change.oldValue}</span>
                            <span className="hm-change-arrow">→</span>
                            <span className="hm-change-new">{change.newValue}</span>
                          </div>
                        ))}
                      </div>
                    )
                  })()}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  )
}

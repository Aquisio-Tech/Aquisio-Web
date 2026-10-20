import React, { useEffect, useState } from 'react'
import './feedbackModal.css'

export interface SuccessFeedbackModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  message: string
  details?: {
    label: string
    value: string
  }[]
  durationSeconds?: number
}

export default function SuccessFeedbackModal({
  isOpen,
  onClose,
  title = 'Operação Realizada com Sucesso!',
  message,
  details,
  durationSeconds = 4,
}: SuccessFeedbackModalProps) {
  const [progress, setProgress] = useState(100)

  useEffect(() => {
    if (!isOpen) {
      setProgress(100)
      return
    }

    const startTime = Date.now()
    const totalMs = durationSeconds * 1000

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime
      const remainingPct = Math.max(0, 100 - (elapsed / totalMs) * 100)
      setProgress(remainingPct)

      if (elapsed >= totalMs) {
        clearInterval(interval)
        onClose()
      }
    }, 40)

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      clearInterval(interval)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, durationSeconds, onClose])

  if (!isOpen) return null

  return (
    <div className="feedback-modal-overlay" role="dialog" aria-modal="true">
      <div className="feedback-modal-card">
        {/* Top Close Button (X) */}
        <button
          type="button"
          className="feedback-modal-close-btn"
          onClick={onClose}
          aria-label="Fechar confirmação"
        >
          ✕
        </button>

        {/* Standard Success Icon */}
        <div className="feedback-modal-icon-wrap">
          <div className="feedback-modal-icon">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#15803d"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
        </div>

        {/* Content */}
        <div className="feedback-modal-content">
          <h3 className="feedback-modal-title">{title}</h3>
          <p className="feedback-modal-message">{message}</p>

          {/* Optional neutral metadata */}
          {details && details.length > 0 && (
            <div className="feedback-modal-details">
              {details.map((item, idx) => (
                <div key={idx} className="feedback-modal-detail-item">
                  <span className="feedback-modal-detail-label">{item.label}:</span>
                  <span className="feedback-modal-detail-value">{item.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="feedback-modal-actions">
          <button type="button" className="feedback-modal-btn-confirm" onClick={onClose}>
            Concluir
          </button>
        </div>

        {/* Countdown Progress Bar */}
        <div className="feedback-modal-progress-track">
          <div
            className="feedback-modal-progress-bar"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  )
}

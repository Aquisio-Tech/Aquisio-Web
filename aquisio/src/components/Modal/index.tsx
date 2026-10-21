import { ReactNode, useEffect, useId, useRef } from 'react'
import './style.css'

export interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  width?: string
  icon?: string
  primaryLabel?: string
  onPrimary?: () => void
  secondaryLabel?: string
  onSecondary?: () => void
  isLoading?: boolean
  isDestructive?: boolean
  hideCloseButton?: boolean
  className?: string
  onHistory?: () => void   // botão Histórico no header
  showPlusIcon?: boolean
}

// Global stack to keep track of open modals
export const activeModals: string[] = []

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer,
  width,
  icon,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
  isLoading,
  isDestructive,
  hideCloseButton,
  className,
  onHistory,
  showPlusIcon = false,
}: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const restoreFocusRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  // Handle ESC key
  useEffect(() => {
    const modalId = titleId
    
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        // Only close if this modal is the top-most one
        if (activeModals[activeModals.length - 1] === modalId) {
          onCloseRef.current()
        }
      }
      if (e.key === 'Tab' && activeModals[activeModals.length - 1] === modalId) {
        const focusable = modalRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
        if (!focusable?.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }

    if (isOpen) {
      activeModals.push(modalId)
      document.addEventListener('keydown', onKeyDown)
    }

    return () => {
      if (isOpen) {
        const index = activeModals.indexOf(modalId)
        if (index > -1) {
          activeModals.splice(index, 1)
        }
        document.removeEventListener('keydown', onKeyDown)
      }
    }
  }, [isOpen, titleId])

  useEffect(() => {
    if (!isOpen) {
      return
    }

    restoreFocusRef.current = document.activeElement as HTMLElement
    const focusFrame = requestAnimationFrame(() => {
      modalRef.current?.querySelector<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')?.focus()
    })

    return () => {
      cancelAnimationFrame(focusFrame)
      restoreFocusRef.current?.focus()
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div
      className={`ui-backdrop ${className || ''}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="ui-modal"
        ref={modalRef}
        tabIndex={-1}
        style={width ? { width, maxWidth: width } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="ui-modal__header">
          <div className="ui-modal__title-group">
            {icon && (
              <img
                src={icon}
                className="ui-modal__title-icon"
                alt=""
                aria-hidden="true"
              />
            )}
              <h2 id={titleId} className="ui-modal__title">{title}</h2>
          </div>
          <div className="ui-modal__header-actions">
            {onHistory && (
              <button
                type="button"
                className="ui-modal__history-btn"
                onClick={onHistory}
              >
                Histórico
              </button>
            )}
            {!hideCloseButton && (
              <button
                type="button"
                className="ui-modal__close"
                onClick={onClose}
                aria-label="Fechar"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="ui-modal__body">
          {children}
        </div>

        {/* Footer */}
        {footer ? (
          <div className="ui-modal__footer">
            {footer}
          </div>
        ) : (primaryLabel || secondaryLabel) ? (
          <div className="ui-modal__footer" style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            {secondaryLabel && (
              <button
                className="ui-modal__btn ui-modal__btn--secondary"
                onClick={onSecondary}
                disabled={isLoading}
              >
                {secondaryLabel}
              </button>
            )}
            {primaryLabel && (
              <button
                className="ui-modal__btn ui-modal__btn--primary"
                onClick={onPrimary}
                disabled={isLoading}
                style={isDestructive ? { backgroundColor: 'var(--color-error)', borderColor: 'var(--color-error)' } : {}}
              >
                {showPlusIcon && !isLoading && <span className="ui-modal__btn-plus">+</span>}
                {isLoading ? 'Aguarde...' : primaryLabel}
              </button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  )
}

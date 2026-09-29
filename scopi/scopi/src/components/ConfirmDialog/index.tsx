import React from 'react'
import Modal from '../Modal'

interface ConfirmDialogProps {
  isOpen: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void | Promise<void>
  onCancel: () => void
  isLoading?: boolean
  isDestructive?: boolean
  children?: React.ReactNode
}

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
  isLoading,
  isDestructive,
  children
}: ConfirmDialogProps) {
  if (!isOpen) return null

  const footer = (
    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', width: '100%' }}>
      <button 
        type="button" 
        className="btn-secondary" 
        onClick={onCancel}
        disabled={isLoading}
      >
        {cancelLabel}
      </button>
      <button 
        type="button" 
        className="btn-primary" 
        onClick={onConfirm}
        disabled={isLoading}
        style={isDestructive ? { backgroundColor: 'var(--error-color)', borderColor: 'var(--error-color)' } : {}}
      >
        {isLoading ? 'Aguarde...' : confirmLabel}
      </button>
    </div>
  )

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      footer={footer}
      width="400px"
    >
      <div style={{ fontSize: '15px', color: 'var(--text-primary)', marginBottom: children ? '20px' : '0' }}>
        {message}
      </div>
      {children}
    </Modal>
  )
}

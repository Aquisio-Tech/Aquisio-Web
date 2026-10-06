import { useState } from 'react'
import toast from 'react-hot-toast'
import IconeUsuario from '../../../../assets/iconeCadastroUsuario.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import type { UsuarioView as Usuario } from '../../../../services/viewMappers'

interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  usuario: Usuario | null
  departamentoNomeStr: string
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, usuario, departamentoNomeStr, onShowHistory }: VisualizacaoModalProps) {
    
  if (!isOpen || !usuario) return null



  return (
    <Modal
        isOpen={isOpen}
        onClose={onClose}
        icon={IconeUsuario} title="Visualizar Usuário"
        onHistory={onShowHistory}
        secondaryLabel="Fechar" onSecondary={onClose}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Matrícula" value={usuario.matricula} onChange={() => {}} disabled />
          <FormField label="Status" value={usuario.status} onChange={() => {}} disabled />
                    <FormField label="Nome" value={usuario.nome} onChange={() => {}} disabled />
          <FormField label="E-mail" value={usuario.email} onChange={() => {}} disabled />
          <FormField label="Departamento" value={departamentoNomeStr} onChange={() => {}} disabled />
          <FormField label="Perfil" value={usuario.perfil} onChange={() => {}} disabled />
          <FormField label="Data Cadastro" value={usuario.dataCadastro} onChange={() => {}} disabled />
        </div>
      </Modal>
  )
}

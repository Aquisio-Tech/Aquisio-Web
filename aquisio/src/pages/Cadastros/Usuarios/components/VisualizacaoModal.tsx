import IconeUsuario from '../../../../assets/iconeCadastroUsuario.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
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
      icon={IconeUsuario}
      title={`Visualização de Usuário - ${usuario.matricula}`}
      onHistory={onShowHistory}
      secondaryLabel="Fechar"
      onSecondary={onClose}
      width="680px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection title="1. Dados de Identificação" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', paddingTop: '6px' }}>
            <FormField label="Matrícula" value={usuario.matricula} onChange={() => {}} disabled />
            <FormField label="Status" value={usuario.status} onChange={() => {}} disabled />
            <FormField label="Nome" value={usuario.nome} onChange={() => {}} disabled />
            <FormField label="E-mail" value={usuario.email} onChange={() => {}} disabled />
            <FormField label="Data de Cadastro" value={usuario.dataCadastro} onChange={() => {}} disabled />
          </div>
        </AccordionSection>

        <AccordionSection title="2. Lotação e Perfil de Acesso" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', paddingTop: '6px' }}>
            <FormField label="Departamento" value={departamentoNomeStr} onChange={() => {}} disabled />
            <FormField label="Perfil" value={usuario.perfil} onChange={() => {}} disabled />
            <div style={{ gridColumn: '1 / -1' }}>
              <FormField label="Segurança de Acesso" value="Senha individual criptografada" disabled />
            </div>
          </div>
        </AccordionSection>
      </div>
    </Modal>
  )
}

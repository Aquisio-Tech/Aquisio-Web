import IconeFornecedores from '../../../../assets/iconeFornecedores.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'

interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  fornecedor: any
  onHistory?: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, fornecedor, onHistory }: VisualizacaoModalProps) {
  if (!isOpen || !fornecedor) return null

  const categorias = fornecedor.categorias || (fornecedor.categoria ? [{ id: 'cat-0', nome: fornecedor.categoria }] : [])

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeFornecedores} title="Visualização de Fornecedor"
      onPrimary={onClose}
      primaryLabel="Fechar"
      onHistory={onHistory}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <FormField label="Código" value={fornecedor.codigo} disabled />
        <FormField label="Status" value={fornecedor.status} disabled />

        <FormField label="Tipo de Empresa" value={fornecedor.tipoEmpresa || 'Matriz'} disabled />
        {fornecedor.tipoEmpresa === 'Filial' ? (
          <FormField label="Matriz Vinculada" value={fornecedor.matrizVinculadaNome || ''} disabled />
        ) : (
          <div />
        )}

        <div style={{ display: 'flex', gap: '8px' }}>
          <FormField style={{ flex: '0 0 100px' }} label="Doc." value={fornecedor.documentoTipo || 'CNPJ'} disabled />
          <FormField style={{ flex: 1 }} label="Documento" value={fornecedor.documento || fornecedor.cnpj} disabled />
        </div>
        <FormField label="Razão Social" value={fornecedor.razaoSocial} disabled />

        <FormField label="Nome Fantasia" value={fornecedor.nomeFantasia || ''} disabled />
        <FormField label="Inscrição Estadual" value={fornecedor.inscricaoEstadual || ''} disabled />

        <FormField label="E-mail" value={fornecedor.email} disabled />
        <FormField label="Telefone" value={fornecedor.telefone} disabled />
      </div>

      <h4 style={{ marginTop: '24px', marginBottom: '16px', color: '#1e293b', fontSize: '15px' }}>Categorias</h4>
      {categorias.length > 0 ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {categorias.map((cat: any) => (
            <span key={cat.id} style={{ background: '#e2e8f0', color: '#334155', padding: '4px 12px', borderRadius: '16px', fontSize: '13px' }}>
              {cat.nome}
            </span>
          ))}
        </div>
      ) : (
        <div style={{ color: '#64748b', fontSize: '14px' }}>Nenhuma categoria vinculada</div>
      )}

      <h4 style={{ marginTop: '24px', marginBottom: '16px', color: '#1e293b', fontSize: '15px' }}>Endereço</h4>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <FormField label="CEP" value={fornecedor.cep || ''} disabled />
        <FormField label="Logradouro" value={fornecedor.logradouro || ''} disabled />
        <FormField label="Número" value={fornecedor.numero || ''} disabled />
        <FormField label="Complemento" value={fornecedor.complemento || ''} disabled />
        <FormField label="Bairro" value={fornecedor.bairro || ''} disabled />
        <FormField label="País" value={fornecedor.pais || 'Brasil'} disabled />
        <FormField label="Estado (UF)" value={fornecedor.estado || ''} disabled />
        <FormField label="Cidade" value={fornecedor.cidade || ''} disabled />
      </div>
    </Modal>
  )
}

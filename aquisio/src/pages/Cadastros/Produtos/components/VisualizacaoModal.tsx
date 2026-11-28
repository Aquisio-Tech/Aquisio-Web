import IconeProdutos from '../../../../assets/iconeProdutos.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import type { ProdutoView as Produto } from '../../../../services/viewMappers'

interface VisualizacaoModalProps {
  isOpen: boolean
  onClose: () => void
  produto: Produto | null
  onShowHistory: () => void
}

export default function VisualizacaoModal({ isOpen, onClose, produto, onShowHistory }: VisualizacaoModalProps) {
  if (!isOpen || !produto) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeProdutos}
      title={`Visualização de Produto/Serviço - ${produto.codigo}`}
      onHistory={onShowHistory}
      secondaryLabel="Fechar"
      onSecondary={onClose}
      width="680px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection title="1. Identificação do Produto / Serviço" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
            <FormField label="Código" value={produto.codigo} onChange={() => {}} disabled />
            <FormField label="Status" value={produto.status} onChange={() => {}} disabled />
            <FormField label="Descrição" value={produto.descricao} onChange={() => {}} disabled />
            <FormField label="Categoria" value={produto.categoriaCodigo || (produto.categoriaId ? `CAT${String(produto.categoriaId).padStart(3, '0')}` : produto.categoria)} description={produto.categoriaId ? produto.categoria : undefined} disabled />
          </div>
        </AccordionSection>

        <AccordionSection title="2. Detalhes Fiscais & Preço Estimado" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
            <FormField label="Unidade de Medida" value={produto.unidade} lookupEntity="unidadesMedida" disabled />
            <FormField label="NCM" value={produto.ncm} onChange={() => {}} disabled />
            <FormField label="Preço Estimado" value={produto.precoEstimado || 'R$ 0,00'} onChange={() => {}} disabled />
          </div>
        </AccordionSection>
      </div>
    </Modal>
  )
}

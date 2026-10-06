import { useState, useEffect } from 'react'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import IconeCotacoes from '../../../../assets/iconeCotacoes.svg'
import '../../../Solicitacoes/Listagem/components/style.css'

interface PreenchimentoItemModalProps {
  isOpen: boolean
  onClose: () => void
  itemToEdit: any
  onSave: (item: any) => void
}

export default function PreenchimentoItemModal({ isOpen, onClose, itemToEdit, onSave }: PreenchimentoItemModalProps) {
  const [form, setForm] = useState<any>({})

  useEffect(() => {
    if (itemToEdit) {
      setForm({
        ...itemToEdit,
        disponibilidade: itemToEdit.disponibilidade || 'Sim',
        precoUnitario: itemToEdit.precoUnitario || '',
        icms: itemToEdit.icms || '0',
        ipi: itemToEdit.ipi || '0',
        pis: itemToEdit.pis || '0',
        cofins: itemToEdit.cofins || '0',
        desconto: itemToEdit.desconto || '0',
        taxas: itemToEdit.taxas || '0',
        prazoEntrega: itemToEdit.prazoEntrega || '',
      })
    }
  }, [itemToEdit])

  if (!isOpen || !itemToEdit) return null

  const handleSave = () => {
    onSave(form)
  }

  const isDisponivel = form.disponibilidade === 'Sim'

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeCotacoes} title={`Preencher Item - ${itemToEdit.produtoNome}`}
      primaryLabel="Salvar Valores"
      onPrimary={handleSave}
      secondaryLabel="Cancelar"
      onSecondary={onClose}
      className="solicitacao-modal"
    >
      <div className="form-section">
        <h3 className="section-title">Dados Solicitados</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Produto" value={itemToEdit.produtoNome} disabled />
          <FormField label="Quantidade Solicitada" value={itemToEdit.quantidade} disabled />
        </div>
      </div>

      <div className="form-section" style={{ marginTop: '24px' }}>
        <h3 className="section-title">Sua Proposta</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField
            label="Possui Disponibilidade?"
            type="select"
            value={form.disponibilidade}
            onChange={(v) => setForm({ ...form, disponibilidade: v })}
            options={[{ value: 'Sim', label: 'Sim' }, { value: 'Não', label: 'Não' }]}
          />
        </div>
        
        {isDisponivel && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px' }}>
            <FormField label="Preço Unitário (R$)" type="number" value={form.precoUnitario} onChange={(v) => setForm({ ...form, precoUnitario: v })} />
            <FormField label="Prazo de Entrega (Dias)" type="number" value={form.prazoEntrega} onChange={(v) => setForm({ ...form, prazoEntrega: v })} />
            
            <FormField label="ICMS (%)" type="number" value={form.icms} onChange={(v) => setForm({ ...form, icms: v })} />
            <FormField label="IPI (%)" type="number" value={form.ipi} onChange={(v) => setForm({ ...form, ipi: v })} />
            <FormField label="PIS (%)" type="number" value={form.pis} onChange={(v) => setForm({ ...form, pis: v })} />
            <FormField label="COFINS (%)" type="number" value={form.cofins} onChange={(v) => setForm({ ...form, cofins: v })} />
            
            <FormField label="Desconto (R$)" type="number" value={form.desconto} onChange={(v) => setForm({ ...form, desconto: v })} />
            <FormField label="Outras Taxas (R$)" type="number" value={form.taxas} onChange={(v) => setForm({ ...form, taxas: v })} />
          </div>
        )}
      </div>
    </Modal>
  )
}

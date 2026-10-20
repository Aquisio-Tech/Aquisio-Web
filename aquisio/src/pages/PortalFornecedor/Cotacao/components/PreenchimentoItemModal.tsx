import { useState, useEffect } from 'react'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import IconeCotacoes from '../../../../assets/iconeCotacoes.svg'

export interface PropostaItem {
  id: number
  produtoNome: string
  quantidadeSolicitada: number
  prazoSugerido?: string
  disponivel: boolean
  modeloOfertado: string
  quantidadeDisponivel: number
  precoUnitario: string
  prazoEntrega: string
  garantia: string
  observacao: string
  codigo?: string
  unidade?: string
  origem?: string
  status?: string
}

interface PreenchimentoItemModalProps {
  isOpen: boolean
  onClose: () => void
  itemToEdit: PropostaItem | null
  onSave: (item: PropostaItem) => void
}

export default function PreenchimentoItemModal({
  isOpen,
  onClose,
  itemToEdit,
  onSave,
}: PreenchimentoItemModalProps) {
  const [form, setForm] = useState<PropostaItem | null>(null)

  useEffect(() => {
    if (itemToEdit) {
      setForm({ ...itemToEdit })
    }
  }, [itemToEdit])

  if (!isOpen || !form) return null

  const handleSave = () => {
    onSave(form)
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeCotacoes}
      title={`Preencher Item - ${form.produtoNome}`}
      primaryLabel="Salvar Valores"
      onPrimary={handleSave}
      secondaryLabel="Cancelar"
      onSecondary={onClose}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
        <FormField label="Produto" value={form.produtoNome} disabled />
        <FormField label="Qtd Solicitada" value={String(form.quantidadeSolicitada)} disabled />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <FormField
          label="Possui Disponibilidade?"
          type="select"
          value={form.disponivel ? 'sim' : 'nao'}
          onChange={(v) => setForm({ ...form, disponivel: v === 'sim' })}
          options={[
            { value: 'sim', label: 'Sim, disponível para fornecimento' },
            { value: 'nao', label: 'Não possuo em estoque' },
          ]}
        />
        {form.disponivel && (
          <FormField
            label="Quantidade Ofertada"
            type="number"
            value={String(form.quantidadeDisponivel)}
            onChange={(v) => setForm({ ...form, quantidadeDisponivel: Number(v) || 0 })}
          />
        )}
      </div>

      {form.disponivel && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px' }}>
          <FormField
            label="Preço Unitário (R$)"
            type="text"
            placeholder="0,00"
            value={form.precoUnitario}
            onChange={(v) => setForm({ ...form, precoUnitario: v })}
          />
          <FormField
            label="Prazo de Entrega (Dias)"
            type="number"
            placeholder="Ex: 5"
            value={form.prazoEntrega}
            onChange={(v) => setForm({ ...form, prazoEntrega: v })}
          />
          <FormField
            label="Marca / Modelo Ofertado"
            placeholder="Ex: Marca XYZ - Mod 2026"
            value={form.modeloOfertado}
            onChange={(v) => setForm({ ...form, modeloOfertado: v })}
          />
          <FormField
            label="Garantia"
            placeholder="Ex: 12 meses"
            value={form.garantia}
            onChange={(v) => setForm({ ...form, garantia: v })}
          />
          <div style={{ gridColumn: '1 / -1' }}>
            <FormField
              label="Observação do Item"
              placeholder="Informações adicionais sobre o produto..."
              value={form.observacao}
              onChange={(v) => setForm({ ...form, observacao: v })}
            />
          </div>
        </div>
      )}
    </Modal>
  )
}

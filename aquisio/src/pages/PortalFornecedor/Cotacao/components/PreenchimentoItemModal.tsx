import { useState, useEffect } from 'react'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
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
  aliquotaIcms?: string
  aliquotaIpi?: string
  valorFrete?: string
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

  const handleClose = () => {
    if (itemToEdit) {
      setForm({ ...itemToEdit })
    }
    onClose()
  }

  const handleSave = () => {
    if (form) {
      onSave(form)
      onClose()
    }
  }

  const subtotalProd = form.disponivel
    ? (Number(form.precoUnitario.replace(',', '.')) || 0) * (Number(form.quantidadeDisponivel) || 0)
    : 0
  const aliqIcms = Number(form.aliquotaIcms?.replace(',', '.') || 0)
  const aliqIpi = Number(form.aliquotaIpi?.replace(',', '.') || 0)
  const impostoEstimado = roundToTwo(subtotalProd * ((aliqIcms + aliqIpi) / 100))
  const freteEstimado = Number(form.valorFrete?.replace(',', '.') || 0)
  const totalGeralItem = roundToTwo(subtotalProd + impostoEstimado + freteEstimado)

  function roundToTwo(num: number) {
    return Math.round((num + Number.EPSILON) * 100) / 100
  }

  const moeda = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      icon={IconeCotacoes}
      title={`Preencher Item - ${form.produtoNome}`}
      primaryLabel="Salvar Valores"
      onPrimary={handleSave}
      secondaryLabel="Cancelar"
      onSecondary={handleClose}
      width="780px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection title="1. Especificação do Produto Solicitado" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
            <FormField label="Produto" value={form.produtoNome} disabled />
            <FormField label="Qtd Solicitada" value={String(form.quantidadeSolicitada)} disabled />
          </div>
        </AccordionSection>

        <AccordionSection title="2. Oferta Comercial, Tributos & Prazos" defaultOpen={true}>
          <div style={{ paddingTop: '6px' }}>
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
              <>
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
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginTop: '16px' }}>
                  <FormField
                    label="Alíquota ICMS (%)"
                    type="text"
                    placeholder="0,00"
                    value={form.aliquotaIcms || ''}
                    onChange={(v) => setForm({ ...form, aliquotaIcms: v })}
                  />
                  <FormField
                    label="Alíquota IPI (%)"
                    type="text"
                    placeholder="0,00"
                    value={form.aliquotaIpi || ''}
                    onChange={(v) => setForm({ ...form, aliquotaIpi: v })}
                  />
                  <FormField
                    label="Frete Rateado (R$)"
                    type="text"
                    placeholder="0,00"
                    value={form.valorFrete || ''}
                    onChange={(v) => setForm({ ...form, valorFrete: v })}
                  />
                </div>

                {/* Resumo Fiscal do Item */}
                <div
                  style={{
                    marginTop: '16px',
                    padding: '12px 16px',
                    background: 'var(--color-surface-hover, #f8fafc)',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border, #e2e8f0)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '13px',
                  }}
                >
                  <span>Subtotal: <strong>{moeda(subtotalProd)}</strong></span>
                  <span>Impostos: <strong>{moeda(impostoEstimado)}</strong></span>
                  <span>Frete: <strong>{moeda(freteEstimado)}</strong></span>
                  <span style={{ fontWeight: 700, color: 'var(--color-primary, #2563eb)', fontSize: '14px' }}>
                    Total Item: {moeda(totalGeralItem)}
                  </span>
                </div>
              </>
            )}
          </div>
        </AccordionSection>

        {form.disponivel && (
          <AccordionSection title="3. Modelo Ofertado, Garantia & Observações" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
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
          </AccordionSection>
        )}
      </div>
    </Modal>
  )
}

import React, { useState, useEffect } from 'react'
import Modal from '../../../../../components/Modal'
import FormField from '../../../../../components/FormField'
import AccordionSection from '../../../../../components/AccordionSection'
import HistoryModal from '../../../../../components/HistoryModal'
import IconeOrdensCompra from '../../../../../assets/iconeOrdensCompra.svg'

export interface OrdemCompraItemData {
  id?: string
  produtoId?: string
  produtoNome: string
  unidade?: string
  quantidade: string | number
  precoUnitario: string | number
  aliquotaIcms?: string | number
  aliquotaIpi?: string | number
  valorImpostos?: string | number
  cfop?: string
  complemento?: string
  dataEntregaPrevista?: string
  prazoEntrega?: string | number
  status?: string
}

interface OrdemCompraItemFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (item: OrdemCompraItemData) => void
  initialData?: OrdemCompraItemData | null
  itemIndex?: number | null
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onHistory?: () => void
}

const DEFAULT_ITEM: OrdemCompraItemData = {
  produtoNome: '',
  unidade: 'UN',
  quantidade: '1',
  precoUnitario: '0.00',
  aliquotaIcms: '0.00',
  aliquotaIpi: '0.00',
  valorImpostos: '0.00',
  cfop: '',
  complemento: '',
  dataEntregaPrevista: '',
  prazoEntrega: '',
  status: 'Pendente',
}

export default function OrdemCompraItemFormModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  itemIndex,
  onOpenLookup,
  onHistory,
}: OrdemCompraItemFormModalProps) {
  const [form, setForm] = useState<OrdemCompraItemData>(DEFAULT_ITEM)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [historyOpen, setHistoryOpen] = useState(false)

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setForm({ ...DEFAULT_ITEM, ...initialData })
      } else {
        setForm({ ...DEFAULT_ITEM, id: Date.now().toString() })
      }
      setFieldErrors({})
    }
  }, [isOpen, initialData])

  if (!isOpen) return null

  const qtd = parseFloat(String(form.quantidade)) || 0
  const preco = parseFloat(String(form.precoUnitario)) || 0
  const subtotal = (qtd * preco).toFixed(2)

  const icmsPct = parseFloat(String(form.aliquotaIcms)) || 0
  const ipiPct = parseFloat(String(form.aliquotaIpi)) || 0
  const impostosCalc = ((qtd * preco) * ((icmsPct + ipiPct) / 100)).toFixed(2)

  const handleFieldChange = (field: keyof OrdemCompraItemData, value: any) => {
    setForm((prev) => {
      const updated = { ...prev, [field]: value }
      if (field === 'aliquotaIcms' || field === 'aliquotaIpi' || field === 'quantidade' || field === 'precoUnitario') {
        const q = parseFloat(String(updated.quantidade)) || 0
        const p = parseFloat(String(updated.precoUnitario)) || 0
        const i1 = parseFloat(String(updated.aliquotaIcms)) || 0
        const i2 = parseFloat(String(updated.aliquotaIpi)) || 0
        updated.valorImpostos = ((q * p) * ((i1 + i2) / 100)).toFixed(2)
      }
      return updated
    })
  }

  const handleSubmit = () => {
    const errors: Record<string, string> = {}
    if (!form.produtoNome?.trim()) errors.produtoNome = 'Campo obrigatório'
    if (!form.quantidade || parseFloat(String(form.quantidade)) <= 0) errors.quantidade = 'Quantidade inválida'
    if (form.precoUnitario === '' || parseFloat(String(form.precoUnitario)) < 0) errors.precoUnitario = 'Preço inválido'

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    onSave({
      ...form,
      valorImpostos: form.valorImpostos || impostosCalc,
    })
    onClose()
  }

  const handleClose = () => {
    setForm(DEFAULT_ITEM)
    setFieldErrors({})
    onClose()
  }

  const isEditing = itemIndex !== null && itemIndex !== undefined

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title={isEditing ? `Editar Item #${Number(itemIndex) + 1}` : 'Inserir Item na Ordem de Compra'}
        icon={IconeOrdensCompra}
        onHistory={isEditing ? (onHistory || (() => setHistoryOpen(true))) : undefined}
        primaryLabel="Salvar Item"
        onPrimary={handleSubmit}
        secondaryLabel="Cancelar"
        onSecondary={handleClose}
        width="780px"
      >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <AccordionSection title="1. Dados Principais do Item" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', paddingTop: '6px' }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <FormField
                label="Produto"
                required
                type="lookup"
                value={form.produtoNome}
                error={fieldErrors.produtoNome}
                placeholder="Buscar produto cadastrado..."
                lookupEntity="produtos"
                onLookup={() => {
                  onOpenLookup('produtos', (id, display) => {
                    handleFieldChange('produtoId', id)
                    handleFieldChange('produtoNome', display)
                  })
                }}
                onLookupMatch={(id, display) => {
                  handleFieldChange('produtoId', id)
                  handleFieldChange('produtoNome', display || form.produtoNome)
                }}
              />
            </div>

            <FormField
              label="Quantidade"
              required
              type="number"
              value={String(form.quantidade)}
              error={fieldErrors.quantidade}
              onChange={(v) => handleFieldChange('quantidade', v)}
            />

            <FormField
              label="Unidade de Medida"
              type="text"
              value={form.unidade || 'UN'}
              placeholder="Ex: UN, KG, CX"
              onChange={(v) => handleFieldChange('unidade', v)}
            />

            <FormField
              label="Preço Unitário (R$)"
              required
              type="number"
              step="0.01"
              value={String(form.precoUnitario)}
              error={fieldErrors.precoUnitario}
              onChange={(v) => handleFieldChange('precoUnitario', v)}
            />

            <FormField
              label="Subtotal Calculado"
              disabled
              value={`R$ ${subtotal}`}
              onChange={() => {}}
            />
          </div>
        </AccordionSection>

        <AccordionSection title="2. Tributos & Detalhes Fiscais" defaultOpen={true} badge={`Impostos: R$ ${impostosCalc}`}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', paddingTop: '6px' }}>
            <FormField
              label="Alíquota ICMS (%)"
              type="number"
              step="0.01"
              value={String(form.aliquotaIcms ?? '0.00')}
              placeholder="Ex: 18.00"
              onChange={(v) => handleFieldChange('aliquotaIcms', v)}
            />

            <FormField
              label="Alíquota IPI (%)"
              type="number"
              step="0.01"
              value={String(form.aliquotaIpi ?? '0.00')}
              placeholder="Ex: 5.00"
              onChange={(v) => handleFieldChange('aliquotaIpi', v)}
            />

            <FormField
              label="Impostos Estimados (R$)"
              disabled
              value={`R$ ${impostosCalc}`}
              onChange={() => {}}
            />

            <FormField
              label="CFOP Operacional"
              type="text"
              value={form.cfop || ''}
              placeholder="Ex: 1102, 2102"
              onChange={(v) => handleFieldChange('cfop', v)}
            />

            <div style={{ gridColumn: '1 / -1' }}>
              <FormField
                label="Complemento / Especificações Técnicas"
                type="text"
                value={form.complemento || ''}
                placeholder="Detalhes adicionais, cor, tamanho, lote específico..."
                onChange={(v) => handleFieldChange('complemento', v)}
              />
            </div>
          </div>
        </AccordionSection>

        <AccordionSection title="3. Prazos & Status de Atendimento" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', paddingTop: '6px' }}>
            <FormField
              label="Data Prevista de Entrega"
              type="date"
              value={form.dataEntregaPrevista || ''}
              onChange={(v) => handleFieldChange('dataEntregaPrevista', v)}
            />

            <FormField
              label="Prazo em Dias"
              type="number"
              value={String(form.prazoEntrega ?? '')}
              placeholder="Ex: 15"
              onChange={(v) => handleFieldChange('prazoEntrega', v)}
            />

            <FormField
              label="Status do Item"
              value={form.status || 'Pendente'}
              disabled
            />
          </div>
        </AccordionSection>
      </div>
    </Modal>

    {historyOpen && (
      <HistoryModal
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={`Histórico do Item da Ordem de Compra - ${form.produtoNome || `Item #${itemIndex !== null ? Number(itemIndex) + 1 : 1}`}`}
        entity="ordem_compra_item"
        entityId={String(form.id || (itemIndex !== null ? Number(itemIndex) + 1 : 1))}
      />
    )}
  </>
  )
}

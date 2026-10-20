import React, { useState, useEffect } from 'react'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import HistoryModal from '../../../../components/HistoryModal'
import IconeNotas from '../../../../assets/iconeNotas.svg'

export interface NotaEntradaItemData {
  id?: string
  numeroItemXml?: string | number
  produtoXml: string
  quantidadeXml: string | number
  valorUnitarioXml: string | number
  icms?: string | number
  ipi?: string | number
  valorImpostos?: string | number
  cfop?: string
  ocVinculada?: string
  itemOcVinculado?: string
  status?: string
}

interface NotaEntradaItemFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (item: NotaEntradaItemData) => void
  initialData?: NotaEntradaItemData | null
  itemIndex?: number | null
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onHistory?: () => void
}

const DEFAULT_ITEM: NotaEntradaItemData = {
  numeroItemXml: '1',
  produtoXml: '',
  quantidadeXml: '1',
  valorUnitarioXml: '0.00',
  icms: '0.00',
  ipi: '0.00',
  valorImpostos: '0.00',
  cfop: '',
  ocVinculada: '',
  itemOcVinculado: '',
  status: 'Não Lançado',
}

export default function NotaEntradaItemFormModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  itemIndex,
  onOpenLookup,
  onHistory,
}: NotaEntradaItemFormModalProps) {
  const [form, setForm] = useState<NotaEntradaItemData>(DEFAULT_ITEM)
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

  const qtd = parseFloat(String(form.quantidadeXml)) || 0
  const preco = parseFloat(String(form.valorUnitarioXml)) || 0
  const subtotal = (qtd * preco).toFixed(2)

  const icmsPct = parseFloat(String(form.icms)) || 0
  const ipiPct = parseFloat(String(form.ipi)) || 0
  const impostosCalc = ((qtd * preco) * ((icmsPct + ipiPct) / 100)).toFixed(2)

  const handleFieldChange = (field: keyof NotaEntradaItemData, value: any) => {
    setForm((prev) => {
      const updated = { ...prev, [field]: value }
      if (field === 'icms' || field === 'ipi' || field === 'quantidadeXml' || field === 'valorUnitarioXml') {
        const q = parseFloat(String(updated.quantidadeXml)) || 0
        const p = parseFloat(String(updated.valorUnitarioXml)) || 0
        const i1 = parseFloat(String(updated.icms)) || 0
        const i2 = parseFloat(String(updated.ipi)) || 0
        updated.valorImpostos = ((q * p) * ((i1 + i2) / 100)).toFixed(2)
      }
      return updated
    })
  }

  const handleSubmit = () => {
    const errors: Record<string, string> = {}
    if (!form.produtoXml?.trim()) errors.produtoXml = 'Campo obrigatório'
    if (!form.quantidadeXml || parseFloat(String(form.quantidadeXml)) <= 0) errors.quantidadeXml = 'Quantidade inválida'
    if (form.valorUnitarioXml === '' || parseFloat(String(form.valorUnitarioXml)) < 0) errors.valorUnitarioXml = 'Preço inválido'

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    onSave({
      ...form,
      valorImpostos: form.valorImpostos || impostosCalc,
      status: form.ocVinculada ? 'Lançado' : 'Não Lançado',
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
        title={isEditing ? `Editar Item #${Number(itemIndex) + 1} da NF-e` : 'Inserir Item na Nota Fiscal'}
        icon={IconeNotas}
        onHistory={isEditing ? (onHistory || (() => setHistoryOpen(true))) : undefined}
        primaryLabel="Salvar Item"
        onPrimary={handleSubmit}
        secondaryLabel="Cancelar"
        onSecondary={handleClose}
        width="780px"
      >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <AccordionSection title="1. Dados do Item no Documento Fiscal (XML)" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', paddingTop: '6px' }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <FormField
                label="Descrição do Produto (XML)"
                required
                type="text"
                value={form.produtoXml}
                error={fieldErrors.produtoXml}
                placeholder="Ex: Cartões de Visita 4x4"
                onChange={(v) => handleFieldChange('produtoXml', v)}
              />
            </div>

            <FormField
              label="Quantidade Comercial"
              required
              type="number"
              value={String(form.quantidadeXml)}
              error={fieldErrors.quantidadeXml}
              onChange={(v) => handleFieldChange('quantidadeXml', v)}
            />

            <FormField
              label="Preço Unitário (R$)"
              required
              type="number"
              step="0.0001"
              value={String(form.valorUnitarioXml)}
              error={fieldErrors.valorUnitarioXml}
              onChange={(v) => handleFieldChange('valorUnitarioXml', v)}
            />

            <FormField
              label="Subtotal Calculado"
              disabled
              value={`R$ ${subtotal}`}
              onChange={() => {}}
            />
          </div>
        </AccordionSection>

        <AccordionSection title="2. Tributos & Impostos Destacados" defaultOpen={true} badge={`Impostos: R$ ${impostosCalc}`}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', paddingTop: '6px' }}>
            <FormField
              label="Alíquota ICMS (%)"
              type="number"
              step="0.01"
              value={String(form.icms ?? '0.00')}
              placeholder="Ex: 18.00"
              onChange={(v) => handleFieldChange('icms', v)}
            />

            <FormField
              label="Alíquota IPI (%)"
              type="number"
              step="0.01"
              value={String(form.ipi ?? '0.00')}
              placeholder="Ex: 5.00"
              onChange={(v) => handleFieldChange('ipi', v)}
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
              placeholder="Ex: 5923, 1102"
              onChange={(v) => handleFieldChange('cfop', v)}
            />
          </div>
        </AccordionSection>

        <AccordionSection title="3. Vínculo De-Para com Ordem de Compra" defaultOpen={true} badge={form.ocVinculada ? 'Vinculado' : 'Pendente'}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', paddingTop: '6px' }}>
            <FormField
              label="Ordem de Compra"
              type="lookup"
              value={form.ocVinculada || ''}
              placeholder="Buscar OC autorizada..."
              lookupEntity="ordens"
              onLookup={() => {
                onOpenLookup('ordens', (_id, display) => {
                  handleFieldChange('ocVinculada', display)
                  handleFieldChange('status', 'Lançado')
                })
              }}
              onLookupMatch={(_id, display) => {
                handleFieldChange('ocVinculada', display || form.ocVinculada)
                handleFieldChange('status', 'Lançado')
              }}
            />

            <FormField
              label="Identificação do Item na OC"
              type="text"
              value={form.itemOcVinculado || ''}
              placeholder="Ex: Linha 1 - Cartão de Visita"
              onChange={(v) => handleFieldChange('itemOcVinculado', v)}
            />

            <FormField
              label="Status de Lançamento"
              value={form.status || (form.ocVinculada ? 'Lançado' : 'Não Lançado')}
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
        title={`Histórico do Item da Nota de Entrada - ${form.produtoXml || `Item #${itemIndex !== null ? Number(itemIndex) + 1 : 1}`}`}
        entity="nota_fiscal_item"
        entityId={String(form.id || (itemIndex !== null ? Number(itemIndex) + 1 : 1))}
      />
    )}
  </>
  )
}

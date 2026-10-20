import React, { useState, useEffect } from 'react'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import HistoryModal from '../../../../components/HistoryModal'
import IconeSolicitacoes from '../../../../assets/iconeSolicitacoes.svg'

export interface SolicitacaoItemData {
  id?: string
  produtoId?: string
  produtoNome: string
  quantidade: string | number
  observacao?: string
  unidade?: string
  status?: string
}

interface SolicitacaoItemFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (item: SolicitacaoItemData) => void
  initialData?: SolicitacaoItemData | null
  itemIndex?: number | null
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
  onHistory?: () => void
}

const DEFAULT_ITEM: SolicitacaoItemData = {
  produtoNome: '',
  quantidade: '1',
  observacao: '',
  unidade: 'UN',
  status: 'Aberto',
}

export default function SolicitacaoItemFormModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  itemIndex,
  onOpenLookup,
  onHistory,
}: SolicitacaoItemFormModalProps) {
  const [form, setForm] = useState<SolicitacaoItemData>(DEFAULT_ITEM)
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

  const handleFieldChange = (field: keyof SolicitacaoItemData, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = () => {
    const errors: Record<string, string> = {}
    if (!form.produtoNome?.trim()) errors.produtoNome = 'Campo obrigatório'
    if (!form.quantidade || parseFloat(String(form.quantidade)) <= 0) errors.quantidade = 'Quantidade inválida'

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    onSave(form)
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
        title={isEditing ? `Editar Item #${Number(itemIndex) + 1}` : 'Inserir Item na Solicitação'}
        icon={IconeSolicitacoes}
        onHistory={isEditing ? (onHistory || (() => setHistoryOpen(true))) : undefined}
        primaryLabel="Salvar Item"
        onPrimary={handleSubmit}
        secondaryLabel="Cancelar"
        onSecondary={handleClose}
        width="720px"
      >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <AccordionSection title="1. Especificação do Produto" defaultOpen={true}>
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
          </div>
        </AccordionSection>

        <AccordionSection title="2. Observações & Justificativa do Item" defaultOpen={true}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '14px', paddingTop: '6px' }}>
            <FormField
              label="Observação / Especificação Adicional"
              type="text"
              value={form.observacao || ''}
              placeholder="Ex: Urgência, marca de preferência ou detalhes técnicos..."
              onChange={(v) => handleFieldChange('observacao', v)}
            />

            <FormField
              label="Status do Item"
              value={form.status || 'Aberto'}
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
        title={`Histórico do Item da Solicitação - ${form.produtoNome || `Item #${itemIndex !== null ? Number(itemIndex) + 1 : 1}`}`}
        entity="solicitacao_produto_item"
        entityId={String(form.id || (itemIndex !== null ? Number(itemIndex) + 1 : 1))}
      />
    )}
  </>
  )
}

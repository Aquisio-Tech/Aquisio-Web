import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeOrdensCompra from '../../../../../assets/iconeOrdensCompra.svg'
import Modal from '../../../../../components/Modal'
import FormField from '../../../../../components/FormField'
import AccordionSection from '../../../../../components/AccordionSection'
import LookupModal from '../../../../../components/LookupModal'
import { lerNumero } from '../../../../../components/DocumentoModal/formatos'
import { criarOrdem, type DadosCapaOrdem } from '../documento/ordemAdapter'

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSalvo: (id: string) => void
}

export default function CadastroModal({
  isOpen,
  onClose,
  onSalvo,
}: CadastroModalProps) {
  const [form, setForm] = useState<DadosCapaOrdem>(() => ({
    fornecedorId: '',
    valorFrete: 0,
    observacao: '',
  }))

  const [fornecedorRotulo, setFornecedorRotulo] = useState('')
  const [frete, setFrete] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [salvando, setSalvando] = useState(false)
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [lookupOpen, setLookupOpen] = useState(false)

  const handleReset = () => {
    setForm({
      fornecedorId: '',
      valorFrete: 0,
      observacao: '',
    })
    setFornecedorRotulo('')
    setFrete('')
    setFieldErrors({})
    setErroGeral(null)
    setLookupOpen(false)
  }

  useEffect(() => {
    if (isOpen) {
      handleReset()
    }
  }, [isOpen])

  if (!isOpen) return null

  const validar = (): boolean => {
    const errors: Record<string, string> = {}

    if (!form.fornecedorId) {
      errors.fornecedorId = 'Selecione um fornecedor.'
    }

    const valorFrete = frete.trim() === '' ? 0 : lerNumero(frete)
    if (!Number.isFinite(valorFrete) || valorFrete < 0) {
      errors.frete = 'Informe um valor de frete válido (ex.: 120,00).'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async () => {
    setErroGeral(null)
    if (!validar()) return

    const valorFrete = frete.trim() === '' ? 0 : lerNumero(frete)
    setSalvando(true)
    try {
      const id = await criarOrdem({
        fornecedorId: form.fornecedorId,
        valorFrete,
        observacao: form.observacao,
      })
      toast.success('Ordem de compra criada. Inclua os itens a seguir.')
      if (id) onSalvo(id)
    } catch (err) {
      setErroGeral(err instanceof Error ? err.message : 'Não foi possível cadastrar a ordem de compra.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        icon={IconeOrdensCompra}
        title="Cadastro de Ordem de Compra"
        primaryLabel="Salvar e Incluir Itens"
        onPrimary={handleSubmit}
        secondaryLabel="Cancelar"
        onSecondary={onClose}
        isLoading={salvando}
        width="980px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <AccordionSection title="1. Dados Gerais da Ordem de Compra" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="Fornecedor"
                type="lookup"
                lookupEntity="fornecedores"
                required
                value={fornecedorRotulo}
                placeholder="Buscar fornecedor..."
                error={fieldErrors.fornecedorId}
                onChange={(v) => {
                  setFornecedorRotulo(v)
                  if (!v) setForm((f) => ({ ...f, fornecedorId: '' }))
                  if (fieldErrors.fornecedorId) {
                    setFieldErrors((prev) => {
                      const next = { ...prev }
                      delete next.fornecedorId
                      return next
                    })
                  }
                }}
                onLookup={() => setLookupOpen(true)}
                onLookupMatch={(id) => id && setForm((f) => ({ ...f, fornecedorId: id }))}
              />
              <FormField
                label="Frete (R$)"
                inputMode="decimal"
                value={frete}
                placeholder="0,00"
                error={fieldErrors.frete}
                onChange={(v) => {
                  setFrete(v)
                  if (fieldErrors.frete) {
                    setFieldErrors((prev) => {
                      const next = { ...prev }
                      delete next.frete
                      return next
                    })
                  }
                }}
              />
            </div>
            <div style={{ marginTop: '16px' }}>
              <FormField
                label="Observação"
                type="textarea"
                value={form.observacao}
                placeholder="Ex.: entregar na matriz, horário de recebimento..."
                onChange={(v) => setForm((f) => ({ ...f, observacao: v }))}
              />
            </div>
          </AccordionSection>

          {erroGeral && (
            <div
              role="alert"
              style={{
                padding: '12px 16px',
                border: '1px solid var(--color-error-border, #fca5a5)',
                borderRadius: '4px',
                background: 'var(--color-error-surface, #fef2f2)',
                color: 'var(--color-error, #dc2626)',
                fontSize: '13px',
              }}
            >
              {erroGeral}
            </div>
          )}
        </div>
      </Modal>

      {lookupOpen && (
        <LookupModal
          isOpen
          onClose={() => setLookupOpen(false)}
          onSelect={(id, display) => {
            setFornecedorRotulo(display)
            setForm((f) => ({ ...f, fornecedorId: id }))
            setLookupOpen(false)
          }}
          entity="fornecedores"
        />
      )}
    </>
  )
}

import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeCotacoes from '../../../../assets/iconeCotacoes.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import LookupModal from '../../../../components/LookupModal'
import { authService } from '../../../../services/authService'
import { formatSystemCode } from '../../../../components/LookupModal/entityRegistry'
import { hojeISO, somarDiasISO } from '../../../../components/DocumentoModal/formatos'
import { criarCotacao, type DadosCapa } from '../documento/cotacaoAdapter'

interface CadastroModalProps {
  isOpen: boolean
  podeEscolherComprador: boolean
  onClose: () => void
  onSalvo: (id: string) => void
}

export default function CadastroModal({
  isOpen,
  podeEscolherComprador,
  onClose,
  onSalvo,
}: CadastroModalProps) {
  const [form, setForm] = useState<DadosCapa>(() => ({
    dataAbertura: hojeISO(),
    dataEncerramento: somarDiasISO(hojeISO(), 10),
    observacao: '',
    compradorId: '',
  }))

  const [compradorRotulo, setCompradorRotulo] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [salvando, setSalvando] = useState(false)
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [lookupOpen, setLookupOpen] = useState(false)

  const handleReset = () => {
    const hoje = hojeISO()
    const usuario = authService.getUsuario()
    const usuarioId = usuario ? String(usuario.id) : ''
    const rotulo = usuario && podeEscolherComprador
      ? `${formatSystemCode('compradores', usuario as unknown as Record<string, unknown>)} - ${usuario.nome}`
      : ''

    setForm({
      dataAbertura: hoje,
      dataEncerramento: somarDiasISO(hoje, 10),
      observacao: '',
      compradorId: usuarioId,
    })
    setCompradorRotulo(rotulo)
    setFieldErrors({})
    setErroGeral(null)
    setLookupOpen(false)
  }

  useEffect(() => {
    if (isOpen) {
      handleReset()
    }
  }, [isOpen, podeEscolherComprador])

  if (!isOpen) return null

  const alterar = (campo: keyof DadosCapa, valor: string) => {
    setForm((f) => ({ ...f, [campo]: valor }))
    if (fieldErrors[campo]) {
      setFieldErrors((prev) => {
        const next = { ...prev }
        delete next[campo]
        return next
      })
    }
  }

  const validar = (): boolean => {
    const errors: Record<string, string> = {}
    const hoje = hojeISO()

    if (!form.dataAbertura) {
      errors.dataAbertura = 'Informe a data de abertura.'
    } else if (form.dataAbertura < hoje) {
      errors.dataAbertura = 'A abertura não pode ficar no passado.'
    }

    if (!form.dataEncerramento) {
      errors.dataEncerramento = 'Informe a data limite para receber propostas.'
    } else if (form.dataAbertura && form.dataEncerramento <= form.dataAbertura) {
      errors.dataEncerramento = 'O encerramento precisa ser posterior à abertura.'
    }

    if (podeEscolherComprador && !form.compradorId) {
      errors.compradorId = 'Selecione o comprador responsável.'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async () => {
    setErroGeral(null)
    if (!validar()) return

    setSalvando(true)
    try {
      const id = await criarCotacao(form)
      toast.success('Cotação criada. Inclua os itens a seguir.')
      if (id) onSalvo(id)
    } catch (err) {
      setErroGeral(err instanceof Error ? err.message : 'Não foi possível cadastrar a cotação.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        icon={IconeCotacoes}
        title="Cadastro de Cotação"
        primaryLabel="Salvar e Incluir Itens"
        onPrimary={handleSubmit}
        secondaryLabel="Cancelar"
        onSecondary={onClose}
        isLoading={salvando}
        width="980px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <AccordionSection title="1. Dados Gerais da Cotação" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="Abertura"
                type="date"
                required
                value={form.dataAbertura}
                onChange={(v) => alterar('dataAbertura', v)}
                error={fieldErrors.dataAbertura}
              />
              <FormField
                label="Recebe propostas até"
                type="date"
                required
                value={form.dataEncerramento}
                onChange={(v) => alterar('dataEncerramento', v)}
                error={fieldErrors.dataEncerramento}
              />
              {podeEscolherComprador && (
                <FormField
                  label="Comprador responsável"
                  type="lookup"
                  lookupEntity="compradores"
                  value={compradorRotulo}
                  placeholder="Buscar comprador..."
                  error={fieldErrors.compradorId}
                  onChange={(v) => {
                    setCompradorRotulo(v)
                    if (!v) alterar('compradorId', '')
                  }}
                  onLookup={() => setLookupOpen(true)}
                  onLookupMatch={(id) => id && alterar('compradorId', id)}
                />
              )}
            </div>
            <div style={{ marginTop: '16px' }}>
              <FormField
                label="Observação para os fornecedores"
                type="textarea"
                value={form.observacao}
                placeholder="Ex.: entregas parciais autorizadas, frete CIF preferencial..."
                onChange={(v) => alterar('observacao', v)}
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
            setCompradorRotulo(display)
            alterar('compradorId', id)
            setLookupOpen(false)
          }}
          entity="compradores"
        />
      )}
    </>
  )
}

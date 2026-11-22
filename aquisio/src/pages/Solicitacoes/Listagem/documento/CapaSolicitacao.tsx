import { useState } from 'react'
import toast from 'react-hot-toast'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import { AvisoDocumento, CamposLeitura, RodapeDocumento } from '../../../../components/DocumentoModal'
import { dataBR } from '../../../../components/DocumentoModal/formatos'
import {
  ROTULO_STATUS_SOL,
  cancelarSolicitacao,
  salvarCapaSolicitacao,
  type DadosCapaSolicitacao,
  type SolicitacaoDetalhe,
} from './solicitacaoAdapter'

interface AcoesSolicitacaoProps {
  doc: SolicitacaoDetalhe
  onEditar: () => void
  onCancelada: () => void
}

export function AcoesSolicitacao({ doc, onEditar, onCancelada }: AcoesSolicitacaoProps) {
  const [confirmarCancelar, setConfirmarCancelar] = useState<'confirmar' | 'enviando' | null>(null)
  const aberta = doc.status === 'aberto'

  if (!aberta) return null

  const confirmar = async () => {
    setConfirmarCancelar('enviando')
    try {
      await cancelarSolicitacao(doc.id)
      toast.success(`Solicitação ${doc.codigo} cancelada.`)
      setConfirmarCancelar(null)
      onCancelada()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível cancelar a solicitação.')
      setConfirmarCancelar('confirmar')
    }
  }

  return (
    <>
      <button type="button" className="btn-secondary doc-perigo" onClick={() => setConfirmarCancelar('confirmar')}>
        Cancelar solicitação
      </button>
      <button type="button" className="btn-secondary" onClick={onEditar}>
        Editar dados
      </button>

      <ConfirmDialog
        isOpen={confirmarCancelar !== null}
        title={`Cancelar a solicitação ${doc.codigo}?`}
        message="Após o cancelamento, a solicitação não poderá mais ser editada nem liberada para cotação."
        confirmLabel="Cancelar solicitação"
        cancelLabel="Voltar"
        isDestructive
        isLoading={confirmarCancelar === 'enviando'}
        onConfirm={() => void confirmar()}
        onCancel={() => setConfirmarCancelar(null)}
      />
    </>
  )
}

export function DadosSolicitacao({ doc }: { doc: SolicitacaoDetalhe }) {
  return (
    <CamposLeitura
      campos={[
        { rotulo: 'Número', valor: doc.codigo, numerico: true },
        { rotulo: 'Situação', valor: ROTULO_STATUS_SOL[doc.status] },
        { rotulo: 'Data da solicitação', valor: dataBR(doc.criadoEm), numerico: true },
        { rotulo: 'Departamento solicitante', valor: doc.departamentoNome },
        { rotulo: 'Solicitante', valor: doc.solicitanteNome },
        ...(doc.autorizadoPor || doc.dataAutorizacao
          ? [
              { rotulo: 'Autorizado por', valor: doc.autorizadoPor || '—' },
              { rotulo: 'Data da autorização', valor: dataBR(doc.dataAutorizacao), numerico: true },
            ]
          : []),
        { rotulo: 'Justificativa', valor: doc.justificativa, largo: true },
      ]}
    />
  )
}

interface FormularioCapaSolicitacaoProps {
  doc: SolicitacaoDetalhe
  podeDelegar: boolean
  abrirBusca: (entidade: string, aoEscolher: (id: string, display: string) => void) => void
  marcarSujo: (sujo: boolean) => void
  onCancelar: () => void
  onSalvo: () => void
}

type ErrosCapa = Partial<Record<'departamento' | 'solicitante' | 'justificativa' | 'geral', string>>

export default function FormularioCapaSolicitacao({
  doc,
  podeDelegar,
  abrirBusca,
  marcarSujo,
  onCancelar,
  onSalvo,
}: FormularioCapaSolicitacaoProps) {
  const [form, setForm] = useState<DadosCapaSolicitacao>({
    departamentoId: doc.departamentoId,
    departamentoNome: doc.departamentoNome,
    solicitanteId: doc.solicitanteId,
    solicitanteNome: doc.solicitanteNome,
    justificativa: doc.justificativa,
  })
  const [erros, setErros] = useState<ErrosCapa>({})
  const [salvando, setSalvando] = useState(false)

  const validar = (): ErrosCapa => {
    const e: ErrosCapa = {}
    if (!form.departamentoId) e.departamento = 'Selecione o departamento solicitante pela busca.'
    if (podeDelegar && !form.solicitanteId) e.solicitante = 'Selecione o solicitante pela busca.'
    if (!form.justificativa.trim()) e.justificativa = 'Informe a justificativa da solicitação.'
    return e
  }

  const salvar = async () => {
    const e = validar()
    setErros(e)
    if (Object.keys(e).length) return

    setSalvando(true)
    try {
      await salvarCapaSolicitacao(doc.id, form, podeDelegar)
      marcarSujo(false)
      onSalvo()
    } catch (err) {
      setErros({ geral: err instanceof Error ? err.message : 'Não foi possível salvar os dados da solicitação.' })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <div className="doc-grade">
        <FormField
          label="Departamento solicitante"
          required
          type="lookup"
          lookupEntity="departamentos"
          value={form.departamentoNome}
          placeholder="Buscar departamento..."
          error={erros.departamento}
          onChange={(v) => {
            setForm((prev) => ({ ...prev, departamentoNome: v, departamentoId: v ? prev.departamentoId : '' }))
            marcarSujo(true)
          }}
          onLookup={() =>
            abrirBusca('departamentos', (id, display) => {
              setForm((prev) => ({ ...prev, departamentoId: id, departamentoNome: display }))
              marcarSujo(true)
            })
          }
          onLookupMatch={(id, display) => {
            if (!id) return
            setForm((prev) => ({
              ...prev,
              departamentoId: id,
              departamentoNome: display || prev.departamentoNome,
            }))
          }}
        />

        <FormField
          label="Solicitante"
          required={podeDelegar}
          type="lookup"
          lookupEntity="usuarios"
          value={form.solicitanteNome}
          placeholder="Buscar usuário..."
          disabled={!podeDelegar}
          error={erros.solicitante}
          onChange={(v) => {
            if (!podeDelegar) return
            setForm((prev) => ({ ...prev, solicitanteNome: v, solicitanteId: v ? prev.solicitanteId : '' }))
            marcarSujo(true)
          }}
          onLookup={
            podeDelegar
              ? () =>
                  abrirBusca('usuarios', (id, display) => {
                    setForm((prev) => ({ ...prev, solicitanteId: id, solicitanteNome: display }))
                    marcarSujo(true)
                  })
              : undefined
          }
          onLookupMatch={
            podeDelegar
              ? (id, display) => {
                  if (!id) return
                  setForm((prev) => ({
                    ...prev,
                    solicitanteId: id,
                    solicitanteNome: display || prev.solicitanteNome,
                  }))
                }
              : undefined
          }
        />

        <FormField
          className="is-wide"
          label="Justificativa"
          required
          type="textarea"
          value={form.justificativa}
          placeholder="Descreva o motivo e a necessidade da compra..."
          error={erros.justificativa}
          onChange={(v) => {
            setForm((prev) => ({ ...prev, justificativa: v }))
            marcarSujo(true)
          }}
        />
      </div>

      {erros.geral && (
        <AvisoDocumento tipo="erro" titulo="Os dados não foram salvos.">
          {erros.geral}
        </AvisoDocumento>
      )}

      <RodapeDocumento>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-secondary" onClick={onCancelar} disabled={salvando}>
            Cancelar
          </button>
        </div>
        <button type="button" className="btn-primary" onClick={() => void salvar()} disabled={salvando}>
          {salvando ? 'Salvando...' : 'Salvar dados'}
        </button>
      </RodapeDocumento>
    </>
  )
}

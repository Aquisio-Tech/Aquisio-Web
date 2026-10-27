import { useEffect, useState } from 'react'
import FormField from '../../../../components/FormField'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import { authService } from '../../../../services/authService'
import { formatSystemCode } from '../../../../components/LookupModal/entityRegistry'
import {
  AvisoDocumento,
  CamposLeitura,
  RodapeDocumento,
  SecaoDocumento,
} from '../../../../components/DocumentoModal'
import { dataBR, hojeISO, somarDiasISO } from '../../../../components/DocumentoModal/formatos'
import {
  ROTULO_STATUS,
  alterarStatus,
  criarCotacao,
  salvarCapa,
  type CotacaoDetalhe,
  type DadosCapa,
} from './cotacaoAdapter'

interface DadosCotacaoProps {
  doc: CotacaoDetalhe
  onEditar?: () => void
  onStatusAlterado: () => void
}

interface FormularioCapaCotacaoProps {
  modo: 'editar' | 'criar'
  doc: CotacaoDetalhe | null
  podeEscolherComprador: boolean
  abrirBusca: (entidade: string, aoEscolher: (id: string, display: string) => void) => void
  marcarSujo: (sujo: boolean) => void
  onCancelar: () => void
  onSalvo: (id: string, criado: boolean) => void
}

type Erros = Partial<Record<'dataAbertura' | 'dataEncerramento' | 'geral', string>>

export default function FormularioCapaCotacao(props: FormularioCapaCotacaoProps) {
  return <CapaFormulario {...props} />
}

/* ───────────────────────────── Aba "Dados da cotação" ───────────────────────────── */

export function DadosCotacao({ doc, onEditar, onStatusAlterado }: DadosCotacaoProps) {
  const [confirmar, setConfirmar] = useState<null | 'fechado' | 'cancelado'>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const aberta = doc.status === 'aberto'

  const mudarStatus = async () => {
    if (!confirmar) return
    setSalvando(true)
    setErro(null)
    try {
      await alterarStatus(doc.id, confirmar)
      setConfirmar(null)
      onStatusAlterado()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível alterar a situação.')
      setConfirmar(null)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <SecaoDocumento
        titulo="Dados da cotação"
        acoes={
          onEditar && (
            <button type="button" className="btn-secondary" onClick={onEditar}>
              Editar dados
            </button>
          )
        }
      >
        <CamposLeitura
          campos={[
            { rotulo: 'Número', valor: doc.codigo, numerico: true },
            { rotulo: 'Situação', valor: ROTULO_STATUS[doc.status] },
            { rotulo: 'Comprador responsável', valor: doc.compradorNome },
            { rotulo: 'Abertura', valor: dataBR(doc.dataAbertura), numerico: true },
            { rotulo: 'Encerramento', valor: dataBR(doc.dataEncerramento), numerico: true },
            { rotulo: 'Empresa', valor: doc.empresa },
            { rotulo: 'Observação para os fornecedores', valor: doc.observacao, largo: true },
          ]}
        />
      </SecaoDocumento>

      {erro && (
        <AvisoDocumento tipo="erro" titulo="A situação não mudou.">
          {erro}
        </AvisoDocumento>
      )}

      {aberta && (
        <SecaoDocumento
          titulo="Situação"
          descricao={`Recebendo propostas até ${dataBR(doc.dataEncerramento)}. Encerrar o recebimento bloqueia os links dos fornecedores.`}
          acoes={
            <>
              <button type="button" className="btn-secondary" onClick={() => setConfirmar('fechado')}>
                Encerrar recebimento
              </button>
              <button type="button" className="btn-danger" onClick={() => setConfirmar('cancelado')}>
                Cancelar cotação
              </button>
            </>
          }
        />
      )}


      <ConfirmDialog
        isOpen={confirmar !== null}
        title={confirmar === 'cancelado' ? 'Cancelar esta cotação?' : 'Encerrar o recebimento de propostas?'}
        message={
          confirmar === 'cancelado'
            ? 'A cotação fica cancelada, os links dos fornecedores deixam de funcionar e não dá para reabrir.'
            : 'Os fornecedores não poderão mais enviar nem alterar propostas. Você continua podendo comparar e escolher o vencedor.'
        }
        confirmLabel={confirmar === 'cancelado' ? 'Cancelar cotação' : 'Encerrar recebimento'}
        cancelLabel="Voltar"
        isDestructive={confirmar === 'cancelado'}
        isLoading={salvando}
        onConfirm={() => void mudarStatus()}
        onCancel={() => setConfirmar(null)}
      />
    </>
  )
}

/* ─────────────────────────── Criar / editar ─────────────────────────── */

function CapaFormulario({ modo, doc, podeEscolherComprador, abrirBusca, marcarSujo, onCancelar, onSalvo }: FormularioCapaCotacaoProps) {
  const criando = modo === 'criar'
  const [form, setForm] = useState<DadosCapa>(() =>
    doc && !criando
      ? { dataAbertura: doc.dataAbertura, dataEncerramento: doc.dataEncerramento, observacao: doc.observacao, compradorId: doc.compradorId }
      : { dataAbertura: hojeISO(), dataEncerramento: somarDiasISO(hojeISO(), 10), observacao: '', compradorId: '' },
  )
  // Lookup: código no campo, nome embaixo (padrão do DESIGN.md).
  const [compradorRotulo, setCompradorRotulo] = useState(() => {
    if (doc && !criando) return doc.compradorId ? `${formatSystemCode('compradores', { id: doc.compradorId })} - ${doc.compradorNome}` : ''
    const usuario = authService.getUsuario()
    return podeEscolherComprador && usuario ? `${formatSystemCode('compradores', usuario as unknown as Record<string, unknown>)} - ${usuario.nome}` : ''
  })
  const [erros, setErros] = useState<Erros>({})
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (criando && podeEscolherComprador) {
      const usuario = authService.getUsuario()
      if (usuario) setForm((f) => ({ ...f, compradorId: String(usuario.id) }))
    }
  }, [criando, podeEscolherComprador])

  const alterar = (campo: keyof DadosCapa, valor: string) => {
    marcarSujo(true)
    setForm((f) => ({ ...f, [campo]: valor }))
  }

  const validar = (): Erros => {
    const e: Erros = {}
    if (!form.dataAbertura) e.dataAbertura = 'Informe a data de abertura.'
    else if ((criando || form.dataAbertura !== doc?.dataAbertura) && form.dataAbertura < hojeISO()) e.dataAbertura = 'A abertura não pode ficar no passado.'
    if (!form.dataEncerramento) e.dataEncerramento = 'Informe até quando a cotação recebe propostas.'
    else if (form.dataAbertura && form.dataEncerramento <= form.dataAbertura) e.dataEncerramento = 'O encerramento precisa ser depois da abertura.'
    return e
  }

  const salvar = async () => {
    const e = validar()
    setErros(e)
    if (Object.keys(e).length) return
    setSalvando(true)
    try {
      if (criando) {
        const id = await criarCotacao(form)
        marcarSujo(false)
        onSalvo(id, true)
      } else if (doc) {
        await salvarCapa(doc.id, form, doc.dataAbertura)
        marcarSujo(false)
        onSalvo(doc.id, false)
      }
    } catch (err) {
      setErros({ geral: err instanceof Error ? err.message : 'Não foi possível salvar a capa.' })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      {criando && (
        <p className="doc-intro">
          A capa guarda só os dados gerais. Depois de criar, você inclui os itens das solicitações autorizadas e convida os fornecedores.
        </p>
      )}

      <div className="doc-grade">
        <FormField
          label="Abertura"
          type="date"
          required
          value={form.dataAbertura}
          onChange={(v) => alterar('dataAbertura', v)}
          error={erros.dataAbertura}
        />
        <FormField
          label="Recebe propostas até"
          type="date"
          required
          value={form.dataEncerramento}
          onChange={(v) => alterar('dataEncerramento', v)}
          error={erros.dataEncerramento}
        />
        {podeEscolherComprador && (
          <FormField
            label="Comprador responsável"
            type="lookup"
            lookupEntity="compradores"
            value={compradorRotulo}
            placeholder="Buscar comprador..."
            onChange={(v) => {
              setCompradorRotulo(v)
              if (!v) alterar('compradorId', '')
            }}
            onLookup={() =>
              abrirBusca('compradores', (id, display) => {
                setCompradorRotulo(display)
                alterar('compradorId', id)
              })
            }
            // Só resolve o id do que já está no campo: não conta como alteração do usuário.
            onLookupMatch={(id) => id && setForm((f) => ({ ...f, compradorId: id }))}
          />
        )}
        <FormField
          className="is-wide"
          label="Observação para os fornecedores"
          type="textarea"
          value={form.observacao}
          placeholder="Ex.: entregas parciais autorizadas, frete CIF preferencial"
          onChange={(v) => alterar('observacao', v)}
        />
      </div>

      {erros.geral && (
        <AvisoDocumento tipo="erro" titulo="A capa não foi salva.">
          {erros.geral}
        </AvisoDocumento>
      )}

      <RodapeDocumento>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-secondary" onClick={onCancelar} disabled={salvando}>
            Cancelar
          </button>
        </div>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-primary" onClick={() => void salvar()} disabled={salvando}>
            {salvando ? 'Salvando...' : criando ? 'Criar e incluir itens' : 'Salvar dados'}
          </button>
        </div>
      </RodapeDocumento>
    </>
  )
}

import { useState } from 'react'
import toast from 'react-hot-toast'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import { AvisoDocumento, CamposLeitura, RodapeDocumento, SecaoDocumento } from '../../../../components/DocumentoModal'
import { dataBR, moeda } from '../../../../components/DocumentoModal/formatos'
import { baixarDanfe, baixarXml, chaveFormatada, excluirNota, salvarCapaNota, type NotaDetalhe } from './notaAdapter'

/* ───────────────────────────── Ações do cabeçalho ───────────────────────────── */

interface AcoesNotaProps {
  nota: NotaDetalhe
  onEditar: () => void
  onVerItens: () => void
  onExcluida: () => void
}

/** Baixar DANFE (PDF SEFAZ), baixar XML, excluir e editar dados: ficam no cabeçalho da janela. */
export function AcoesNota({ nota, onEditar, onVerItens, onExcluida }: AcoesNotaProps) {
  const [baixando, setBaixando] = useState(false)
  const [baixandoDanfe, setBaixandoDanfe] = useState(false)
  const [excluindo, setExcluindo] = useState<'confirmar' | 'enviando' | null>(null)
  const lancados = nota.itens.filter((i) => i.ocItemId).length
  const cancelada = nota.status === 'cancelada'

  const baixar = async () => {
    setBaixando(true)
    try {
      await baixarXml(nota)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível baixar o XML.')
    } finally {
      setBaixando(false)
    }
  }

  const baixarPdfDanfe = async () => {
    setBaixandoDanfe(true)
    try {
      await baixarDanfe(nota)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível gerar o DANFE em PDF.')
    } finally {
      setBaixandoDanfe(false)
    }
  }

  const excluir = async () => {
    setExcluindo('enviando')
    try {
      await excluirNota(nota.id)
      toast.success(`Nota ${nota.numero} excluída.`)
      onExcluida()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível excluir a nota.')
      setExcluindo(null)
    }
  }

  return (
    <>
      {!cancelada && (
        <button type="button" className="btn-secondary doc-perigo" onClick={() => setExcluindo('confirmar')}>
          Excluir nota
        </button>
      )}
      <button type="button" className="btn-secondary" onClick={() => void baixarPdfDanfe()} disabled={baixandoDanfe}>
        {baixandoDanfe ? 'Gerando DANFE...' : 'Baixar DANFE (PDF)'}
      </button>
      <button type="button" className="btn-secondary" onClick={() => void baixar()} disabled={baixando}>
        {baixando ? 'Baixando...' : 'Baixar XML'}
      </button>
      {!cancelada && (
        <button type="button" className="btn-secondary" onClick={onEditar}>
          Editar dados
        </button>
      )}

      <ConfirmDialog
        isOpen={excluindo !== null}
        title={lancados > 0 ? 'Desfaça os lançamentos antes' : `Excluir a nota ${nota.numero}?`}
        message={
          lancados > 0
            ? `${lancados} ${lancados === 1 ? 'item está lançado' : 'itens estão lançados'} em ordens de compra. Desfaça os lançamentos na lista de itens e depois exclua a nota.`
            : 'Use a exclusão para nota cancelada pelo emitente ou em desacordo fiscal. A nota e o XML deixam de aparecer no sistema.'
        }
        confirmLabel={lancados > 0 ? 'Ir para os itens' : 'Excluir nota'}
        cancelLabel="Voltar"
        isDestructive={lancados === 0}
        isLoading={excluindo === 'enviando'}
        onConfirm={() => {
          if (lancados > 0) {
            setExcluindo(null)
            onVerItens()
          } else {
            void excluir()
          }
        }}
        onCancel={() => setExcluindo(null)}
      />
    </>
  )
}

/* ───────────────────────────── Aba "Dados da nota" ───────────────────────────── */

export function DadosNota({ nota }: { nota: NotaDetalhe }) {
  return (
    <>
      <SecaoDocumento titulo="Identificação">
        <CamposLeitura
          colunas={4}
          campos={[
            { rotulo: 'Número', valor: nota.numero, numerico: true },
            { rotulo: 'Série', valor: nota.serie, numerico: true },
            { rotulo: 'Modelo', valor: nota.modelo, numerico: true },
            { rotulo: 'Natureza da operação', valor: nota.naturezaOperacao },
            { rotulo: 'Chave de acesso', valor: chaveFormatada(nota.chave), numerico: true, largo: true },
          ]}
        />
      </SecaoDocumento>
      <SecaoDocumento titulo="Emitente, transporte e entrada">
        <CamposLeitura
          campos={[
            { rotulo: 'Fornecedor', valor: nota.fornecedorNome },
            { rotulo: 'CNPJ', valor: nota.fornecedorCnpj, numerico: true },
            { rotulo: 'Ordens de compra', valor: nota.ordens.map((o) => o.codigo).join(', ') },
            { rotulo: 'Emissão', valor: dataBR(nota.dataEmissao), numerico: true },
            { rotulo: 'Entrada', valor: dataBR(nota.dataEntrada), numerico: true },
            { rotulo: 'Modalidade de frete', valor: nota.modalidadeFrete },
            { rotulo: 'Transportadora', valor: nota.transportadora },
            { rotulo: 'Desconto', valor: moeda(nota.valorDesconto), numerico: true },
            { rotulo: 'Outras despesas', valor: moeda(nota.taxas), numerico: true },
            { rotulo: 'Observação', valor: nota.observacao, largo: true },
          ]}
        />
      </SecaoDocumento>
    </>
  )
}

/* ───────────────────────────── Editar dados ───────────────────────────── */

interface FormularioCapaNotaProps {
  nota: NotaDetalhe
  marcarSujo: (sujo: boolean) => void
  onCancelar: () => void
  onSalvo: () => void
}

export default function FormularioCapaNota(props: FormularioCapaNotaProps) {
  return <CapaFormulario {...props} />
}

function CapaFormulario({ nota, marcarSujo, onCancelar, onSalvo }: FormularioCapaNotaProps) {
  const [dataEntrada, setDataEntrada] = useState(nota.dataEntrada)
  const [observacao, setObservacao] = useState(nota.observacao)
  const [erros, setErros] = useState<{ data?: string; geral?: string }>({})
  const [salvando, setSalvando] = useState(false)

  const salvar = async () => {
    const e: typeof erros = {}
    if (dataEntrada && nota.dataEmissao && dataEntrada < nota.dataEmissao) e.data = 'A entrada não pode ser anterior à emissão.'
    setErros(e)
    if (Object.keys(e).length) return
    setSalvando(true)
    try {
      await salvarCapaNota(nota, { dataEntrada, observacao })
      marcarSujo(false)
      onSalvo()
    } catch (err) {
      setErros({ geral: err instanceof Error ? err.message : 'Não foi possível salvar os dados.' })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <CamposLeitura
        colunas={4}
        campos={[
          { rotulo: 'Número', valor: nota.numero, numerico: true },
          { rotulo: 'Série', valor: nota.serie, numerico: true },
          { rotulo: 'Emissão', valor: dataBR(nota.dataEmissao), numerico: true },
          { rotulo: 'Fornecedor', valor: nota.fornecedorNome },
        ]}
      />
      <div className="doc-grade">
        <FormField
          label="Data de entrada"
          type="date"
          value={dataEntrada}
          error={erros.data}
          onChange={(v) => {
            setDataEntrada(v)
            marcarSujo(true)
          }}
        />
        <FormField
          className="is-wide"
          label="Observação"
          type="textarea"
          value={observacao}
          placeholder="Ex.: mercadoria conferida no recebimento, volume 2 com avaria"
          onChange={(v) => {
            setObservacao(v)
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

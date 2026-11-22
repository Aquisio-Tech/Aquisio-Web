import { useState } from 'react'
import FormField from '../../../../components/FormField'
import HistoryModal from '../../../../components/HistoryModal'
import { AvisoDocumento, CamposLeitura, RodapeDocumento } from '../../../../components/DocumentoModal'
import { lerNumero, numero, paraCampo } from '../../../../components/DocumentoModal/formatos'
import {
  salvarItensSolicitacao,
  travaSolicitacao,
  type ItemSolicitacao as Item,
  type SolicitacaoDetalhe,
} from './solicitacaoAdapter'

interface ItemSolicitacaoProps {
  doc: SolicitacaoDetalhe
  item: Item | null
  numeroItem: number
  modo: 'ver' | 'editar' | 'criar'
  abrirBusca: (
    entidade: string,
    aoEscolher: (id: string, display: string, dados?: Record<string, unknown>) => void,
  ) => void
  marcarSujo: (sujo: boolean) => void
  onEditar: () => void
  onVoltar: () => void
  onSalvo: (mensagem: string) => void
}

export default function ItemSolicitacao(props: ItemSolicitacaoProps) {
  if (props.modo === 'ver' && props.item) {
    return <ItemLeitura {...props} item={props.item} />
  }
  return <ItemFormulario {...props} />
}

function ItemLeitura({
  doc,
  item,
  numeroItem,
  onEditar,
  onVoltar,
}: ItemSolicitacaoProps & { item: Item }) {
  const [historico, setHistorico] = useState(false)
  const trava = travaSolicitacao(doc)

  return (
    <>
      <CamposLeitura
        colunas={2}
        campos={[
          { rotulo: 'Produto', valor: item.produtoNome, largo: true },
          { rotulo: 'Código do produto', valor: item.produtoCodigo, numerico: true },
          { rotulo: 'Categoria', valor: item.categoria },
          { rotulo: 'Quantidade', valor: `${numero(item.quantidade)} ${item.unidade || 'UN'}`, numerico: true },
          { rotulo: 'Observação', valor: item.observacao, largo: true },
        ]}
      />

      <RodapeDocumento>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-secondary" onClick={onVoltar}>
            Fechar
          </button>
          <button type="button" className="btn-secondary" onClick={() => setHistorico(true)}>
            Histórico do item
          </button>
        </div>
        {!trava && (
          <button type="button" className="btn-primary" onClick={onEditar}>
            Editar item
          </button>
        )}
      </RodapeDocumento>

      {historico && (
        <HistoryModal
          isOpen
          onClose={() => setHistorico(false)}
          title={`Histórico do item ${numeroItem} da ${doc.codigo}`}
          entity="solicitacao_produto_item"
          entityId={item.id}
        />
      )}
    </>
  )
}

function ItemFormulario({
  doc,
  item,
  modo,
  abrirBusca,
  marcarSujo,
  onVoltar,
  onSalvo,
}: ItemSolicitacaoProps) {
  const criando = modo === 'criar' || !item
  const [produtoId, setProdutoId] = useState(item?.produtoId ?? '')
  const [produtoCodigo, setProdutoCodigo] = useState(item?.produtoCodigo ?? '')
  const [produtoNome, setProdutoNome] = useState(item?.produtoNome ?? '')
  const [unidade, setUnidade] = useState(item?.unidade ?? 'UN')
  const [categoria, setCategoria] = useState(item?.categoria ?? '')
  const [quantidade, setQuantidade] = useState(item ? paraCampo(item.quantidade) : '1')
  const [observacao, setObservacao] = useState(item?.observacao ?? '')
  const [erros, setErros] = useState<Partial<Record<'produto' | 'quantidade' | 'geral', string>>>({})
  const [salvando, setSalvando] = useState(false)

  const sujar = () => marcarSujo(true)

  const aplicarProduto = (id: string, display: string, dados?: Record<string, unknown>) => {
    const unidadeMedida = (dados?.unidade_medida ?? dados?.unidade) as Record<string, unknown> | undefined
    const cat = dados?.categoria as Record<string, unknown> | undefined
    setProdutoId(id)
    setProdutoCodigo(typeof dados?.codigo === 'string' ? dados.codigo : produtoCodigo)
    setProdutoNome(typeof dados?.nome === 'string' ? dados.nome : display)
    setUnidade(
      typeof dados?.unidade_sigla === 'string'
        ? dados.unidade_sigla
        : typeof unidadeMedida?.sigla === 'string'
          ? unidadeMedida.sigla
          : 'UN',
    )
    setCategoria(
      typeof dados?.categoria_nome === 'string'
        ? dados.categoria_nome
        : typeof cat?.nome === 'string'
          ? cat.nome
          : '',
    )
    sujar()
  }

  const salvar = async () => {
    const e: typeof erros = {}
    if (!produtoId) e.produto = 'Selecione o produto pela busca.'
    const qtd = lerNumero(quantidade)
    if (!Number.isFinite(qtd) || qtd <= 0) e.quantidade = 'Informe uma quantidade maior que zero.'
    setErros(e)
    if (Object.keys(e).length) return

    const itemAtualizado: Item = {
      id: item?.id ?? `novo-${Date.now()}`,
      produtoId,
      produtoCodigo,
      produtoNome,
      unidade: unidade || 'UN',
      categoria,
      quantidade: qtd,
      observacao,
    }

    const listaFinal = criando
      ? [...doc.itens, itemAtualizado]
      : doc.itens.map((i) => (i.id === item.id ? itemAtualizado : i))

    setSalvando(true)
    try {
      await salvarItensSolicitacao(doc.id, listaFinal)
      marcarSujo(false)
      onSalvo(criando ? 'Item incluído na solicitação.' : 'Item atualizado.')
    } catch (err) {
      setErros({ geral: err instanceof Error ? err.message : 'Não foi possível salvar o item.' })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <div className="doc-grade">
        <FormField
          className="is-wide"
          label="Produto"
          required
          type="lookup"
          lookupEntity="produtos"
          value={produtoNome}
          placeholder="Buscar produto..."
          error={erros.produto}
          onChange={(v) => {
            setProdutoNome(v)
            if (!v) {
              setProdutoId('')
              setProdutoCodigo('')
            }
            sujar()
          }}
          onLookup={() => abrirBusca('produtos', aplicarProduto)}
          onLookupMatch={(id, display) => {
            if (!id) return
            setProdutoId(id)
            if (display && !produtoNome) setProdutoNome(display)
          }}
        />

        <FormField
          label={`Quantidade (${unidade || 'UN'})`}
          required
          inputMode="decimal"
          value={quantidade}
          onChange={(v) => {
            setQuantidade(v)
            sujar()
          }}
          error={erros.quantidade}
        />

        <FormField
          className="is-wide"
          label="Observação"
          type="textarea"
          value={observacao}
          placeholder="Especificações técnicas ou observações opcionais..."
          onChange={(v) => {
            setObservacao(v)
            sujar()
          }}
        />
      </div>

      {erros.geral && (
        <AvisoDocumento tipo="erro" titulo="O item não foi salvo.">
          {erros.geral}
        </AvisoDocumento>
      )}

      <RodapeDocumento>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-secondary" onClick={onVoltar} disabled={salvando}>
            Cancelar
          </button>
        </div>
        <button type="button" className="btn-primary" onClick={() => void salvar()} disabled={salvando}>
          {salvando ? 'Salvando...' : criando ? 'Adicionar item' : 'Salvar item'}
        </button>
      </RodapeDocumento>
    </>
  )
}

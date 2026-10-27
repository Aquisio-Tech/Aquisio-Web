import { useState } from 'react'
import FormField from '../../../../components/FormField'
import HistoryModal from '../../../../components/HistoryModal'
import { AvisoDocumento, CamposLeitura, RodapeDocumento, SecaoDocumento } from '../../../../components/DocumentoModal'
import { lerNumero, numero, paraCampo } from '../../../../components/DocumentoModal/formatos'
import { salvarItens, type CotacaoDetalhe, type ItemCotacao as Item } from './cotacaoAdapter'
import { travaItensCotacao } from './ItensCotacao'

interface ItemCotacaoProps {
  doc: CotacaoDetalhe
  item: Item
  numeroItem: number
  modo: 'ver' | 'editar'
  abrirBusca: (entidade: string, aoEscolher: (id: string, display: string) => void) => void
  marcarSujo: (sujo: boolean) => void
  onEditar: () => void
  onVoltar: () => void
  onSalvo: () => void
}

export default function ItemCotacao(props: ItemCotacaoProps) {
  return props.modo === 'ver' ? <ItemLeitura {...props} /> : <ItemFormulario {...props} />
}

function Origens({ item }: { item: Item }) {
  if (item.origens.length <= 1) return null
  return (
    <SecaoDocumento titulo="Origem da quantidade" descricao="Este item soma pedidos de mais de uma solicitação.">
      <table className="doc-compara">
        <thead>
          <tr>
            <th>Item de solicitação</th>
            <th className="doc-num">Quantidade</th>
          </tr>
        </thead>
        <tbody>
          {item.origens.map((o) => (
            <tr key={o.solicitacaoItemId}>
              <td className="doc-num">#{o.solicitacaoItemId}</td>
              <td className="doc-num">
                {numero(o.quantidade)} {item.unidade}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </SecaoDocumento>
  )
}

function ItemLeitura({ doc, item, numeroItem, onEditar, onVoltar }: ItemCotacaoProps) {
  const [historico, setHistorico] = useState(false)
  const trava = travaItensCotacao(doc)
  return (
    <>
      <CamposLeitura
        campos={[
          { rotulo: 'Solicitação de origem', valor: item.solicitacaoNumero },
          { rotulo: 'Quantidade', valor: `${numero(item.quantidade)} ${item.unidade}`, numerico: true },
          { rotulo: 'Condição sugerida', valor: item.condicaoRotulo },
          { rotulo: 'Prazo sugerido', valor: item.prazo === null ? '' : `${item.prazo} dias`, numerico: true },
        ]}
      />
      <p className="doc-nota">Condição e prazo sugeridos são referência para o fornecedor; na comparação valem os que ele ofertar.</p>
      <Origens item={item} />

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
          entity="cotacao_item"
          entityId={item.id}
        />
      )}
    </>
  )
}

function ItemFormulario({ doc, item, abrirBusca, marcarSujo, onVoltar, onSalvo }: ItemCotacaoProps) {
  const origemUnica = item.origens.length <= 1
  const [quantidade, setQuantidade] = useState(paraCampo(item.quantidade))
  const [condicaoId, setCondicaoId] = useState(item.condicaoId)
  const [condicaoRotulo, setCondicaoRotulo] = useState(item.condicaoBusca || item.condicaoRotulo)
  const [prazo, setPrazo] = useState(item.prazo === null ? '' : String(item.prazo))
  const [erros, setErros] = useState<Partial<Record<'quantidade' | 'prazo' | 'geral', string>>>({})
  const [salvando, setSalvando] = useState(false)

  const sujar = () => marcarSujo(true)

  const salvar = async () => {
    const e: typeof erros = {}
    const qtd = lerNumero(quantidade)
    if (origemUnica && (!Number.isFinite(qtd) || qtd <= 0)) e.quantidade = 'Informe uma quantidade maior que zero.'
    const prazoNum = prazo.trim() === '' ? null : Number(prazo)
    if (prazoNum !== null && (!Number.isInteger(prazoNum) || prazoNum < 0)) e.prazo = 'Use um número inteiro de dias.'
    setErros(e)
    if (Object.keys(e).length) return

    const atualizado: Item = {
      ...item,
      condicaoId,
      condicaoRotulo,
      prazo: prazoNum,
      origens: origemUnica ? [{ ...item.origens[0], quantidade: qtd }] : item.origens,
      quantidade: origemUnica ? qtd : item.quantidade,
    }
    setSalvando(true)
    try {
      await salvarItens(doc.id, doc.itens.map((i) => (i.id === item.id ? atualizado : i)))
      marcarSujo(false)
      onSalvo()
    } catch (err) {
      setErros({ geral: err instanceof Error ? err.message : 'Não foi possível salvar o item.' })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <CamposLeitura colunas={2} campos={[{ rotulo: 'Solicitação de origem', valor: item.solicitacaoNumero }]} />

      <div className="doc-grade doc-grade--3">
        {origemUnica ? (
          <FormField
            label={`Quantidade (${item.unidade})`}
            required
            inputMode="decimal"
            value={quantidade}
            onChange={(v) => {
              setQuantidade(v)
              sujar()
            }}
            error={erros.quantidade}
          />
        ) : (
          <FormField label={`Quantidade (${item.unidade})`} value={numero(item.quantidade)} disabled description="Soma das solicitações de origem" />
        )}
        <FormField
          label="Condição sugerida"
          type="lookup"
          lookupEntity="condicoesPagamento"
          value={condicaoRotulo}
          placeholder="Buscar condição..."
          onChange={(v) => {
            setCondicaoRotulo(v)
            if (!v) setCondicaoId('')
            sujar()
          }}
          onLookup={() =>
            abrirBusca('condicoesPagamento', (id, display) => {
              setCondicaoId(id)
              setCondicaoRotulo(display)
              sujar()
            })
          }
          onLookupMatch={(id) => id && setCondicaoId(id)}
        />
        <FormField
          label="Prazo sugerido (dias)"
          inputMode="numeric"
          value={prazo}
          onChange={(v) => {
            setPrazo(v.replace(/\D/g, ''))
            sujar()
          }}
          error={erros.prazo}
        />
      </div>

      <Origens item={item} />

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
          {salvando ? 'Salvando...' : 'Salvar item'}
        </button>
      </RodapeDocumento>
    </>
  )
}

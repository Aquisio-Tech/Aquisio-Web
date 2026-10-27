import { useState } from 'react'
import FormField from '../../../../components/FormField'
import HistoryModal from '../../../../components/HistoryModal'
import StatusPill from '../../../../components/StatusPill'
import { AvisoDocumento, CamposLeitura, RodapeDocumento, SecaoDocumento } from '../../../../components/DocumentoModal'
import { moeda, numero, percentual } from '../../../../components/DocumentoModal/formatos'
import { ordensDosItens } from './ItensNota'
import { salvarItensNota, type ContextoLancamento, type ItemNota as Item, type NotaDetalhe } from './notaAdapter'

interface ItemNotaProps {
  nota: NotaDetalhe
  item: Item
  contexto: ContextoLancamento | null
  modo: 'ver' | 'identificar'
  abrirBusca: (entidade: string, aoEscolher: (id: string, display: string) => void) => void
  marcarSujo: (sujo: boolean) => void
  onIdentificar: () => void
  onLancar: () => void
  onVoltar: () => void
  onSalvo: () => void
}

export default function ItemNota(props: ItemNotaProps) {
  return props.modo === 'ver' ? <ItemLeitura {...props} /> : <IdentificarProduto {...props} />
}

function DadosXml({ item }: { item: Item }) {
  return (
    <CamposLeitura
      colunas={4}
      campos={[
        { rotulo: 'Descrição na nota', valor: item.descricao, largo: true },
        { rotulo: 'Quantidade', valor: `${numero(item.quantidade)} ${item.unidade}`, numerico: true },
        { rotulo: 'Valor unitário', valor: moeda(item.precoUnitario), numerico: true },
        { rotulo: 'Subtotal', valor: moeda(item.subtotal), numerico: true },
        { rotulo: 'Impostos destacados', valor: moeda(item.valorImpostos), numerico: true },
        { rotulo: 'ICMS', valor: percentual(item.aliquotaIcms), numerico: true },
        { rotulo: 'IPI', valor: percentual(item.aliquotaIpi), numerico: true },
        { rotulo: 'NCM', valor: item.ncm, numerico: true },
        { rotulo: 'CFOP / CST', valor: [item.cfop, item.cst].filter(Boolean).join(' / '), numerico: true },
      ]}
    />
  )
}

function ItemLeitura({ nota, item, contexto, onIdentificar, onLancar, onVoltar }: ItemNotaProps) {
  const [historico, setHistorico] = useState(false)
  const ref = item.ocItemId ? contexto?.referencias[item.ocItemId] : undefined
  const podeAlterar = nota.status !== 'cancelada' && !item.ocItemId

  return (
    <>
      <SecaoDocumento titulo="Dados do XML" descricao="Vêm da nota emitida pelo fornecedor e não são alterados no sistema.">
        <DadosXml item={item} />
      </SecaoDocumento>

      <SecaoDocumento titulo="Conferência">
        <CamposLeitura
          campos={[
            {
              rotulo: 'Produto do cadastro',
              valor: item.produtoId ? `${item.produtoCodigo} ${item.produtoNome}`.trim() : <span className="doc-falta">Não identificado</span>,
            },
            {
              rotulo: 'Situação',
              valor: <StatusPill label={item.ocItemId ? 'Lançado' : 'Não lançado'} type={item.ocItemId ? 'success' : 'warning'} />,
            },
            {
              rotulo: 'Item da ordem de compra',
              valor: ref
                ? `${ref.ordemCodigo}, item ${ref.numeroNaOrdem} (${ref.produtoCodigo} ${ref.produtoNome})`
                : item.ocItemId
                  ? `#${item.ocItemId}`
                  : '',
            },
          ]}
        />
      </SecaoDocumento>

      <RodapeDocumento>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-secondary" onClick={onVoltar}>
            Fechar
          </button>
          <button type="button" className="btn-secondary" onClick={() => setHistorico(true)}>
            Histórico do item
          </button>
          {podeAlterar && !item.produtoId && (
            <button type="button" className="btn-secondary" onClick={onIdentificar}>
              Identificar produto
            </button>
          )}
        </div>
        {podeAlterar && (
          <button type="button" className="btn-primary" onClick={onLancar} disabled={!contexto}>
            Lançar na ordem
          </button>
        )}
      </RodapeDocumento>

      {historico && (
        <HistoryModal
          isOpen
          onClose={() => setHistorico(false)}
          title={`Histórico do item ${item.numeroXml} da nota ${nota.numero}`}
          entity="nota_fiscal_item"
          entityId={item.id}
        />
      )}
    </>
  )
}

function IdentificarProduto({ nota, item, contexto, abrirBusca, marcarSujo, onVoltar, onSalvo }: ItemNotaProps) {
  const [produtoId, setProdutoId] = useState(item.produtoId)
  const [rotulo, setRotulo] = useState(item.produtoId ? `${item.produtoCodigo} - ${item.produtoNome}` : '')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  const salvar = async () => {
    if (!produtoId) {
      setErro('Escolha o produto do cadastro que corresponde a este item.')
      return
    }
    if (!contexto) return
    setSalvando(true)
    setErro(null)
    try {
      const itens = nota.itens.map((i) => (i.id === item.id ? { ...i, produtoId } : i))
      await salvarItensNota(nota, itens, ordensDosItens(itens, contexto))
      marcarSujo(false)
      onSalvo()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar o item.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <p className="doc-intro">
        O XML traz a descrição do fornecedor. Diga qual produto do cadastro ela representa; isso permite o lançamento automático e a comparação com a
        ordem de compra.
      </p>
      <DadosXml item={item} />
      <div className="doc-grade">
        <FormField
          label="Produto do cadastro"
          type="lookup"
          lookupEntity="produtos"
          required
          value={rotulo}
          placeholder="Buscar produto..."
          error={erro ?? undefined}
          onChange={(v) => {
            setRotulo(v)
            if (!v) setProdutoId('')
            marcarSujo(true)
          }}
          onLookup={() =>
            abrirBusca('produtos', (id, display) => {
              setProdutoId(id)
              setRotulo(display)
              marcarSujo(true)
            })
          }
          onLookupMatch={(id) => id && setProdutoId(id)}
        />
      </div>
      {!contexto && <AvisoDocumento tipo="aviso">Aguardando as ordens de compra para poder salvar.</AvisoDocumento>}
      <RodapeDocumento>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-secondary" onClick={onVoltar} disabled={salvando}>
            Cancelar
          </button>
        </div>
        <button type="button" className="btn-primary" onClick={() => void salvar()} disabled={salvando || !contexto}>
          {salvando ? 'Salvando...' : 'Salvar produto'}
        </button>
      </RodapeDocumento>
    </>
  )
}

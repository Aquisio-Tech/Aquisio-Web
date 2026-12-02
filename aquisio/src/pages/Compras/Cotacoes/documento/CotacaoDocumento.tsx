import { useCallback, useEffect, useState, type ReactNode } from 'react'
import toast from 'react-hot-toast'
import IconeCotacoes from '../../../../assets/iconeCotacoes.svg'
import HistoryModal from '../../../../components/HistoryModal'
import AccordionSection from '../../../../components/AccordionSection'
import JanelaDocumento, {
  AvisoDocumento,
  EstadoCarregando,
  PainelLateral,
  useEdicaoDocumento,
  useLookupDocumento,
} from '../../../../components/DocumentoModal'
import { dataBR, numero } from '../../../../components/DocumentoModal/formatos'
import ImportarItensSolicitacao from '../../shared/ImportarItensSolicitacao'
import LoteCondicaoPrazo from '../../shared/LoteCondicaoPrazo'
import FormularioCapaCotacao, { DadosCotacao } from './CapaCotacao'
import ConvitesCotacao from './ConvitesCotacao'
import ItemCotacao from './ItemCotacao'
import ItensCotacao from './ItensCotacao'
import CadastroModal from '../components/CadastroModal'
import { ROTULO_STATUS, TIPO_STATUS, carregarCotacao, salvarItens, type CotacaoDetalhe, type ItemCotacao as Item } from './cotacaoAdapter'

type PainelCotacao =
  | { tipo: 'item'; itemId: string; modo: 'ver' | 'editar'; deVer?: boolean }
  | { tipo: 'capa' }
  | { tipo: 'importar' }
  | { tipo: 'lote'; ids: string[] }

type AbaCotacao = 'itens' | 'convites' | 'dados'

/** Como a listagem pede para abrir o documento. */
export type AberturaCotacao = { acao: 'criar' } | { acao: 'ver' | 'editar' | 'itens' | 'convites'; id: string }

interface CotacaoDocumentoProps {
  abertura: AberturaCotacao | null
  podeEscolherComprador: boolean
  onFechar: () => void
  /** Algo foi gravado: a listagem recarrega. */
  onAlterado: () => void
  onComparar?: (id: string) => void
}

/** Dias corridos de hoje até a data (negativo = já passou). */
function diasAte(iso: string): number | null {
  if (!iso) return null
  const [a, m, d] = iso.split('-').map(Number)
  const hoje = new Date()
  const alvo = new Date(a, m - 1, d)
  return Math.round((alvo.getTime() - new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime()) / 864e5)
}

/** Cotação (RF09 a RF12): cabeçalho com convites e propostas, abas Itens, Convites e Dados, edição em painel lateral. */
export default function CotacaoDocumento({ abertura, podeEscolherComprador, onFechar, onAlterado, onComparar }: CotacaoDocumentoProps) {
  const edicao = useEdicaoDocumento<PainelCotacao>()
  const busca = useLookupDocumento()
  const [aberto, setAberto] = useState(false)
  const [criando, setCriando] = useState(false)
  const [aba, setAba] = useState<AbaCotacao>('itens')
  const [docId, setDocId] = useState<string | null>(null)
  const [doc, setDoc] = useState<CotacaoDetalhe | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [historico, setHistorico] = useState(false)

  const carregar = useCallback(async (id: string) => {
    setErro(null)
    try {
      setDoc(await carregarCotacao(id))
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar a cotação.')
    }
  }, [])

  useEffect(() => {
    if (!abertura) return
    edicao.fecharPainelSemConfirmar()
    setAberto(true)
    setDoc(null)
    if (abertura.acao === 'criar') {
      setCriando(true)
      setDocId(null)
      setAba('itens')
      return
    }
    setCriando(false)
    setDocId(abertura.id)
    setAba(abertura.acao === 'convites' ? 'convites' : 'itens')
    void carregar(abertura.id)
    if (abertura.acao === 'editar') edicao.abrirPainelSemConfirmar({ tipo: 'capa' })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reage só a um novo pedido de abertura
  }, [abertura])

  const fechar = () =>
    edicao.proteger(() => {
      edicao.fecharPainelSemConfirmar()
      setAberto(false)
      setDoc(null)
      onFechar()
    })

  const recarregar = async () => {
    onAlterado()
    if (docId) await carregar(docId)
  }

  if (!aberto) return null

  /* ── Criação: modal padronizado de cadastro ── */
  if (criando) {
    return (
      <CadastroModal
        isOpen={aberto}
        podeEscolherComprador={podeEscolherComprador}
        onClose={fechar}
        onSalvo={(id) => {
          toast.success('Cotação criada com sucesso! Agora inclua os itens.')
          edicao.marcarSujo(false)
          setCriando(false)
          setDocId(id)
          onAlterado()
          void carregar(id)
          edicao.abrirPainelSemConfirmar({ tipo: 'importar' })
        }}
      />
    )
  }

  const aberta = doc?.status === 'aberto'
  const respondidos = doc?.convites.filter((c) => c.status === 'respondido').length ?? 0
  const dias = doc ? diasAte(doc.dataEncerramento) : null
  const prazo = dias === null ? '' : dias < 0 ? 'prazo encerrado' : dias === 0 ? 'encerra hoje' : dias === 1 ? 'falta 1 dia' : `faltam ${dias} dias`

  /* ── Conteúdo da aba ── */
  let conteudo: ReactNode
  if (erro) {
    conteudo = (
      <AvisoDocumento
        tipo="erro"
        titulo="Não foi possível abrir a cotação."
        acao={
          docId && (
            <button type="button" className="btn-secondary" onClick={() => void carregar(docId)}>
              Tentar novamente
            </button>
          )
        }
      >
        {erro}
      </AvisoDocumento>
    )
  } else if (!doc) {
    conteudo = <EstadoCarregando texto="Carregando a cotação..." />
  } else {
    conteudo = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection
          title="1. Dados da Cotação"
          defaultOpen={true}
        >
          <DadosCotacao
            doc={doc}
            onStatusAlterado={() => {
              toast.success('Situação da cotação atualizada.')
              void recarregar()
            }}
          />
        </AccordionSection>

        <AccordionSection
          title="2. Itens da Cotação"
          defaultOpen={true}
          badge={`${doc.itens.length} item(ns)`}
        >
          <ItensCotacao
            doc={doc}
            onAbrirItem={(itemId, modo) => edicao.abrirPainel({ tipo: 'item', itemId, modo })}
            onImportar={() => edicao.abrirPainel({ tipo: 'importar' })}
            onAlterarEmLote={(ids) => edicao.abrirPainel({ tipo: 'lote', ids })}
            onAlterado={() => {
              toast.success('Itens atualizados.')
              void recarregar()
            }}
          />
        </AccordionSection>

        <AccordionSection
          title="3. Fornecedores Convidados"
          defaultOpen={true}
          badge={`${doc.convites.length} convidado(s)`}
        >
          <ConvitesCotacao doc={doc} abrirBuscaVarios={busca.abrirBuscaVarios} onAlterado={() => void recarregar()} />
        </AccordionSection>
      </div>
    )
  }

  /* ── Painel lateral ── */
  const painelAtual = edicao.painel
  const fecharPainel = () => edicao.fecharPainel()
  let painel: ReactNode = null
  if (doc && painelAtual) {
    if (painelAtual.tipo === 'item') {
      const indice = doc.itens.findIndex((i) => i.id === painelAtual.itemId)
      const item = doc.itens[indice]
      painel = (
        <PainelLateral titulo={item ? `Item ${indice + 1}: ${item.nome}` : 'Item'} subtitulo={item?.codigo} onFechar={fecharPainel}>
          {item ? (
            <ItemCotacao
              key={`${item.id}-${painelAtual.modo}`}
              doc={doc}
              item={item}
              numeroItem={indice + 1}
              modo={painelAtual.modo}
              abrirBusca={busca.abrirBusca}
              marcarSujo={edicao.marcarSujo}
              onEditar={() => edicao.abrirPainel({ tipo: 'item', itemId: item.id, modo: 'editar', deVer: true })}
              // Cancelar a edição volta para a visualização só quando ela veio de lá; aberta pela lista, fecha.
              onVoltar={() =>
                painelAtual.modo === 'editar' && painelAtual.deVer
                  ? edicao.abrirPainel({ tipo: 'item', itemId: item.id, modo: 'ver' })
                  : fecharPainel()
              }
              onSalvo={() => {
                // A API recria os itens a cada gravação (ids novos): o painel fecha.
                toast.success('Item salvo.')
                void recarregar()
                edicao.fecharPainelSemConfirmar()
              }}
            />
          ) : (
            <AvisoDocumento tipo="aviso" titulo="Este item não existe mais.">
              Ele pode ter sido removido ou recriado por outra alteração.
            </AvisoDocumento>
          )}
        </PainelLateral>
      )
    } else if (painelAtual.tipo === 'capa') {
      painel = (
        <PainelLateral titulo="Editar dados da cotação" subtitulo={doc.codigo} largura="estreito" onFechar={fecharPainel}>
          <FormularioCapaCotacao
            modo="editar"
            doc={doc}
            podeEscolherComprador={podeEscolherComprador}
            abrirBusca={busca.abrirBusca}
            marcarSujo={edicao.marcarSujo}
            onCancelar={fecharPainel}
            onSalvo={() => {
              toast.success('Dados salvos.')
              void recarregar()
              edicao.fecharPainelSemConfirmar()
            }}
          />
        </PainelLateral>
      )
    } else if (painelAtual.tipo === 'importar') {
      painel = (
        <PainelLateral
          titulo="Importar itens de solicitações"
          largura="largo"
          onFechar={fecharPainel}
        >
          <ImportarItensSolicitacao
            idsJaIncluidos={doc.itens.flatMap((i) => i.origens.map((o) => o.solicitacaoItemId))}
            rotuloConfirmar="Adicionar à cotação"
            onVoltar={fecharPainel}
            onAdicionar={async (novos) => {
              const adicionados: Item[] = novos.map((n) => ({
                id: `novo-${n.solicitacaoItemId}`,
                produtoId: n.produtoId,
                codigo: n.produtoCodigo,
                nome: n.produtoNome,
                categoria: n.categoria,
                unidade: n.unidade,
                quantidade: n.quantidade,
                condicaoId: '',
                condicaoRotulo: '',
                condicaoBusca: '',
                prazo: null,
                solicitacaoNumero: n.solicitacaoCodigo,
                origens: [{ solicitacaoItemId: n.solicitacaoItemId, quantidade: n.quantidade }],
              }))
              await salvarItens(doc.id, [...doc.itens, ...adicionados])
              toast.success(`${novos.length} ${novos.length === 1 ? 'item incluído' : 'itens incluídos'} na cotação.`)
              await recarregar()
              setAba('itens')
              edicao.fecharPainelSemConfirmar()
            }}
          />
        </PainelLateral>
      )
    } else {
      const ids = painelAtual.ids
      painel = (
        <PainelLateral titulo={`Condição e prazo de ${ids.length} ${ids.length === 1 ? 'item' : 'itens'}`} largura="estreito" onFechar={fecharPainel}>
          <LoteCondicaoPrazo
            itens={doc.itens
              .filter((i) => ids.includes(i.id))
              .map((i) => ({ id: i.id, descricao: `${i.nome} (${numero(i.quantidade)} ${i.unidade})` }))}
            rotuloCondicao="Condição sugerida"
            rotuloPrazo="Prazo sugerido (dias)"
            abrirBusca={busca.abrirBusca}
            marcarSujo={edicao.marcarSujo}
            onVoltar={fecharPainel}
            onAplicar={async ({ condicaoId, condicaoRotulo, prazo: novoPrazo }) => {
              await salvarItens(
                doc.id,
                doc.itens.map((i) =>
                  ids.includes(i.id)
                    ? {
                        ...i,
                        condicaoId: condicaoId || i.condicaoId,
                        condicaoRotulo: condicaoId ? condicaoRotulo : i.condicaoRotulo,
                        prazo: novoPrazo ?? i.prazo,
                      }
                    : i,
                ),
              )
              toast.success('Condição e prazo aplicados.')
              void recarregar()
              edicao.fecharPainelSemConfirmar()
            }}
          />
        </PainelLateral>
      )
    }
  }

  return (
    <>
      <JanelaDocumento
        aberto
        icone={IconeCotacoes}
        tipo="Cotação"
        codigo={doc?.codigo ?? ''}
        situacao={doc ? { rotulo: ROTULO_STATUS[doc.status], tipo: TIPO_STATUS[doc.status] } : undefined}
        fatos={
          doc
            ? [
                { rotulo: 'Comprador', valor: doc.compradorNome },
                { rotulo: 'Abertura', valor: dataBR(doc.dataAbertura) },
                { rotulo: 'Recebe propostas até', valor: `${dataBR(doc.dataEncerramento)}${aberta && prazo ? ` (${prazo})` : ''}` },
                { rotulo: 'Empresa', valor: doc.empresa },
              ]
            : []
        }
        numeros={
          doc
            ? [
                { rotulo: 'Itens', valor: doc.itens.length },
                { rotulo: 'Fornecedores convidados', valor: doc.convites.length },
                { rotulo: 'Propostas recebidas', valor: `${respondidos} de ${doc.convites.length}` },
                { rotulo: 'Vencedor', valor: doc.vencedorNome || 'A definir', total: Boolean(doc.vencedorNome) },
              ]
            : []
        }
        acoes={
          doc && (
            <>
              {aberta && (
                <button type="button" className="btn-secondary" onClick={() => edicao.abrirPainel({ tipo: 'capa' })}>
                  Editar dados
                </button>
              )}
              {onComparar && respondidos > 0 && (
                <button type="button" className="btn-primary" onClick={() => edicao.proteger(() => onComparar(doc.id))}>
                  Comparar propostas
                </button>
              )}
              {aberta && (
                <button
                  type="button"
                  className={onComparar && respondidos > 0 ? 'btn-secondary' : 'btn-primary'}
                  onClick={() =>
                    edicao.proteger(() => {
                      toast.success(
                        doc.itens.length === 0
                          ? `Cotação ${doc.codigo} salva. Inclua ao menos um produto antes de enviar convites aos fornecedores.`
                          : `Cotação ${doc.codigo} salva com sucesso.`,
                      )
                      onAlterado()
                      fechar()
                    })
                  }
                >
                  Salvar
                </button>
              )}
            </>
          )
        }
        abas={[]}
        painel={painel}
        onFecharPainel={fecharPainel}
        onFechar={fechar}
        onHistorico={doc ? () => setHistorico(true) : undefined}
        confirmacao={edicao.confirmacao}
      >
        {conteudo}
      </JanelaDocumento>
      {busca.elemento}
      {historico && doc && (
        <HistoryModal isOpen onClose={() => setHistorico(false)} title={`Histórico da ${doc.codigo}`} entity="Cotacoes" entityId={doc.id} />
      )}
    </>
  )
}

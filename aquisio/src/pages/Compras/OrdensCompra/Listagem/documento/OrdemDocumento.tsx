import { useCallback, useEffect, useState, type ReactNode } from 'react'
import toast from 'react-hot-toast'
import IconeOrdensCompra from '../../../../../assets/iconeOrdensCompra.svg'
import ConfirmDialog from '../../../../../components/ConfirmDialog'
import HistoryModal from '../../../../../components/HistoryModal'
import AccordionSection from '../../../../../components/AccordionSection'
import JanelaDocumento, {
  AvisoDocumento,
  EstadoCarregando,
  PainelLateral,
  useEdicaoDocumento,
  useLookupDocumento,
} from '../../../../../components/DocumentoModal'
import { dataBR, moeda, numero } from '../../../../../components/DocumentoModal/formatos'
import type { OrdemCompra } from '../../../../../services/apiServices'
import ImportarItensSolicitacao from '../../../shared/ImportarItensSolicitacao'
import LoteCondicaoPrazo from '../../../shared/LoteCondicaoPrazo'
import FormularioCapaOrdem, { DadosOrdem } from './CapaOrdem'
import ItensOrdem from './ItensOrdem'
import ItemOrdem from './ItemOrdem'
import CadastroModal from '../components/CadastroModal'
import {
  ROTULO_STATUS_OC,
  TIPO_STATUS_OC,
  calcularItem,
  carregarOrdem,
  enviarOrdemAoFornecedor,
  exportarOrdemPdf,
  reenviarEmailOrdem,
  registrarAceiteFornecedor,
  salvarItensOrdem,
  type ItemOrdem as Item,
  type OrdemDetalhe,
} from './ordemAdapter'

type PainelOrdem =
  { tipo: 'item'; itemId: string; modo: 'ver' | 'editar'; deVer?: boolean } | { tipo: 'capa' } | { tipo: 'incluir' } | { tipo: 'lote'; ids: string[] }

type AbaOrdem = 'itens' | 'dados'

export type AberturaOrdem = { acao: 'criar' } | { acao: 'ver' | 'editar' | 'itens'; id: string; base?: OrdemCompra | null }

interface OrdemDocumentoProps {
  abertura: AberturaOrdem | null
  onFechar: () => void
  onAlterado: () => void
}

/** Ordem de compra (RF13): cabeçalho com totais, abas Itens e Dados, edição em painel lateral. */
export default function OrdemDocumento({ abertura, onFechar, onAlterado }: OrdemDocumentoProps) {
  const edicao = useEdicaoDocumento<PainelOrdem>()
  const busca = useLookupDocumento()
  const [aberto, setAberto] = useState(false)
  const [criando, setCriando] = useState(false)
  const [aba, setAba] = useState<AbaOrdem>('itens')
  const [ordemId, setOrdemId] = useState<string | null>(null)
  const [base, setBase] = useState<OrdemCompra | null>(null)
  const [ordem, setOrdem] = useState<OrdemDetalhe | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [historico, setHistorico] = useState(false)
  const [confirmacaoAcao, setConfirmacaoAcao] = useState<{
    tipo: 'enviar' | 'reenviar' | 'aceite' | 'recusar'
    enviando?: boolean
  } | null>(null)

  const carregar = useCallback(async (id: string, baseLista?: OrdemCompra | null) => {
    setErro(null)
    try {
      setOrdem(await carregarOrdem(id, baseLista))
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar a ordem de compra.')
    }
  }, [])

  useEffect(() => {
    if (!abertura) return
    edicao.fecharPainelSemConfirmar()
    setAberto(true)
    setOrdem(null)
    setAba('itens')
    if (abertura.acao === 'criar') {
      setCriando(true)
      setOrdemId(null)
      return
    }
    setCriando(false)
    setOrdemId(abertura.id)
    setBase(abertura.base ?? null)
    void carregar(abertura.id, abertura.base)
    if (abertura.acao === 'editar') edicao.abrirPainelSemConfirmar({ tipo: 'capa' })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reage só a um novo pedido de abertura
  }, [abertura])

  const fechar = () =>
    edicao.proteger(() => {
      edicao.fecharPainelSemConfirmar()
      setAberto(false)
      setOrdem(null)
      onFechar()
    })

  const recarregar = async () => {
    onAlterado()
    if (ordemId) await carregar(ordemId, base)
  }

  if (!aberto) return null

  /* ── Criação: modal padronizado de cadastro ── */
  if (criando) {
    return (
      <CadastroModal
        isOpen={aberto}
        onClose={fechar}
        onSalvo={(id) => {
          toast.success('Ordem de compra criada com sucesso! Agora inclua os itens.')
          edicao.marcarSujo(false)
          setCriando(false)
          setOrdemId(id)
          onAlterado()
          void carregar(id)
          edicao.abrirPainelSemConfirmar({ tipo: 'incluir' })
        }}
      />
    )
  }

  /* ── Cabeçalho ── */
  const ativos = ordem?.itens.filter((i) => i.status !== 'cancelado') ?? []
  const produtos = ativos.reduce((a, i) => a + calcularItem(i).bruto, 0)
  const ipi = ativos.reduce((a, i) => a + calcularItem(i).ipi, 0)
  const editavel = ordem?.status === 'aberto'

  /* ── Conteúdo da aba ── */
  let conteudo: ReactNode
  if (erro) {
    conteudo = (
      <AvisoDocumento
        tipo="erro"
        titulo="Não foi possível abrir a ordem."
        acao={
          ordemId && (
            <button type="button" className="btn-secondary" onClick={() => void carregar(ordemId, base)}>
              Tentar novamente
            </button>
          )
        }
      >
        {erro}
      </AvisoDocumento>
    )
  } else if (!ordem) {
    conteudo = <EstadoCarregando texto="Carregando a ordem de compra..." />
  } else {
    conteudo = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {ordem.status === 'aberto' && ativos.length === 0 && (
          <AvisoDocumento tipo="aviso">
            Inclua ao menos um produto para que esta ordem de compra fique disponível para autorização.
          </AvisoDocumento>
        )}
        <AccordionSection
          title="1. Dados da Ordem"
          defaultOpen={true}
        >
          <DadosOrdem ordem={ordem} />
        </AccordionSection>

        <AccordionSection
          title="2. Itens da Ordem de Compra"
          defaultOpen={true}
          badge={`${ativos.length} item(ns)`}
        >
          <ItensOrdem
            ordem={ordem}
            onAbrirItem={(itemId, modo) => edicao.abrirPainel({ tipo: 'item', itemId, modo })}
            onIncluir={() => edicao.abrirPainel({ tipo: 'incluir' })}
            onAlterarEmLote={(ids) => edicao.abrirPainel({ tipo: 'lote', ids })}
            onAlterado={(mensagem) => {
              toast.success(mensagem)
              void recarregar()
            }}
          />
        </AccordionSection>
      </div>
    )
  }

  /* ── Painel lateral ── */
  const painelAtual = edicao.painel
  const fecharPainel = () => edicao.fecharPainel()
  let painel: ReactNode = null
  if (ordem && painelAtual) {
    if (painelAtual.tipo === 'item') {
      const indice = ordem.itens.findIndex((i) => i.id === painelAtual.itemId)
      const item = ordem.itens[indice]
      painel = (
        <PainelLateral titulo={item ? `Item ${indice + 1}: ${item.nome}` : 'Item'} subtitulo={item?.codigo} onFechar={fecharPainel}>
          {item ? (
            <ItemOrdem
              key={`${item.id}-${painelAtual.modo}`}
              ordem={ordem}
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
              Ele pode ter sido recriado por outra alteração. Feche o painel e abra o item de novo.
            </AvisoDocumento>
          )}
        </PainelLateral>
      )
    } else if (painelAtual.tipo === 'capa') {
      painel = (
        <PainelLateral titulo="Editar dados da ordem" subtitulo={ordem.codigo} largura="estreito" onFechar={fecharPainel}>
          <FormularioCapaOrdem
            modo="editar"
            ordem={ordem}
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
    } else if (painelAtual.tipo === 'incluir') {
      painel = (
        <PainelLateral
          titulo="Incluir itens de solicitações"
          largura="largo"
          onFechar={fecharPainel}
        >
          <ImportarItensSolicitacao
            idsJaIncluidos={[]}
            rotuloConfirmar="Incluir na ordem"
            onVoltar={fecharPainel}
            onAdicionar={async (novos) => {
              const adicionados: Item[] = novos.map((n) => ({
                id: `novo-${n.solicitacaoItemId}`,
                produtoId: n.produtoId,
                codigo: n.produtoCodigo,
                nome: n.produtoNome,
                quantidade: n.quantidade,
                precoUnitario: 0,
                aliquotaIcms: 0,
                aliquotaIpi: 0,
                cfop: '',
                complemento: `Origem: ${n.solicitacaoCodigo}`,
                condicaoId: '',
                condicaoRotulo: '',
                condicaoBusca: '',
                prazo: null,
                dataEntregaPrevista: '',
                status: 'pendente',
              }))
              await salvarItensOrdem(ordem.id, [...ordem.itens, ...adicionados])
              toast.success(`${novos.length} ${novos.length === 1 ? 'item incluído' : 'itens incluídos'}. Informe os preços.`)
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
            itens={ordem.itens.filter((i) => ids.includes(i.id)).map((i) => ({ id: i.id, descricao: `${i.nome} (${numero(i.quantidade)})` }))}
            rotuloCondicao="Condição de pagamento"
            rotuloPrazo="Prazo de entrega (dias)"
            abrirBusca={busca.abrirBusca}
            marcarSujo={edicao.marcarSujo}
            onVoltar={fecharPainel}
            onAplicar={async ({ condicaoId, condicaoRotulo, prazo }) => {
              await salvarItensOrdem(
                ordem.id,
                ordem.itens.map((i) =>
                  ids.includes(i.id)
                    ? {
                        ...i,
                        condicaoId: condicaoId || i.condicaoId,
                        condicaoRotulo: condicaoId ? condicaoRotulo : i.condicaoRotulo,
                        prazo: prazo ?? i.prazo,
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
        icone={IconeOrdensCompra}
        tipo="Ordem de compra"
        codigo={ordem?.codigo ?? ''}
        situacao={ordem ? { rotulo: ROTULO_STATUS_OC[ordem.status], tipo: TIPO_STATUS_OC[ordem.status] } : undefined}
        fatos={
          ordem
            ? [
                { rotulo: 'Fornecedor', valor: ordem.fornecedorNome },
                { rotulo: 'Emissão', valor: dataBR(ordem.dataEmissao) },
                { rotulo: 'Cotação de origem', valor: ordem.cotacaoCodigo || 'Compra direta' },
                { rotulo: 'Comprador', valor: ordem.compradorNome },
              ]
            : []
        }
        numeros={
          ordem
            ? [
                { rotulo: 'Itens ativos', valor: ativos.length },
                { rotulo: 'Produtos', valor: moeda(produtos) },
                { rotulo: 'IPI', valor: moeda(ipi) },
                { rotulo: 'Frete', valor: moeda(ordem.valorFrete) },
                { rotulo: 'Total da ordem', valor: moeda(produtos + ipi + ordem.valorFrete), total: true },
              ]
            : []
        }
        acoes={
          ordem && (
            <>
              {['enviado', 'parcialmente_atendido', 'concluido'].includes(ordem.status) && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setConfirmacaoAcao({ tipo: 'reenviar' })}
                >
                  Reenviar e-mail
                </button>
              )}
              {ordem.status === 'enviado' && ordem.aceiteFornecedor !== true && (
                <button
                  type="button"
                  className="btn-secondary doc-perigo"
                  onClick={() => setConfirmacaoAcao({ tipo: 'recusar' })}
                >
                  Recusar pelo fornecedor
                </button>
              )}
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  const tid = toast.loading('Gerando PDF da ordem...')
                  void exportarOrdemPdf(ordem)
                    .then(() => toast.success('PDF gerado com sucesso.', { id: tid }))
                    .catch((e) => toast.error(e instanceof Error ? e.message : 'Falha ao gerar PDF.', { id: tid }))
                }}
              >
                Exportar PDF
              </button>
              {editavel && (
                <button type="button" className="btn-secondary" onClick={() => edicao.abrirPainel({ tipo: 'capa' })}>
                  Editar dados
                </button>
              )}
              {editavel && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() =>
                    edicao.proteger(() => {
                      toast.success(
                        ativos.length === 0
                          ? `Ordem de compra ${ordem.codigo} salva. Inclua ao menos um produto para liberá-la para autorização.`
                          : `Ordem de compra ${ordem.codigo} salva com sucesso.`,
                      )
                      onAlterado()
                      fechar()
                    })
                  }
                >
                  Salvar
                </button>
              )}
              {ordem.status === 'autorizado' && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setConfirmacaoAcao({ tipo: 'enviar' })}
                >
                  Enviar ao fornecedor
                </button>
              )}
              {ordem.status === 'enviado' && ordem.aceiteFornecedor !== true && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setConfirmacaoAcao({ tipo: 'aceite' })}
                >
                  Confirmar aceite
                </button>
              )}
            </>
          )
        }
        abas={[]}
        painel={painel}
        onFecharPainel={fecharPainel}
        onFechar={fechar}
        onHistorico={ordem ? () => setHistorico(true) : undefined}
        confirmacao={edicao.confirmacao}
      >
        {conteudo}
      </JanelaDocumento>
      {busca.elemento}
      {ordem && confirmacaoAcao && (() => {
        const fornecedor = ordem.fornecedorNome || 'o fornecedor'
        const valorOrdem = moeda(produtos + ipi + ordem.valorFrete)
        const configs = {
          enviar: {
            title: `Enviar a ${ordem.codigo} ao fornecedor?`,
            message: `A ordem de compra (${valorOrdem}) será marcada como Enviada e encaminhada por e-mail com PDF em anexo para ${fornecedor}.`,
            confirmLabel: 'Enviar ao fornecedor',
            isDestructive: false,
            executar: async () => {
              const tid = toast.loading('Enviando ordem de compra ao fornecedor...')
              try {
                await enviarOrdemAoFornecedor(ordem.id)
                toast.success('Ordem de compra enviada ao fornecedor.', { id: tid })
                await recarregar()
              } catch (e) {
                toast.error(e instanceof Error ? e.message : 'Falha ao enviar ordem.', { id: tid })
              }
            },
          },
          reenviar: {
            title: `Reenviar e-mail da ${ordem.codigo}?`,
            message: `Uma nova cópia da ordem de compra em PDF será enviada para o e-mail de ${fornecedor}.`,
            confirmLabel: 'Reenviar e-mail',
            isDestructive: false,
            executar: async () => {
              const tid = toast.loading('Enviando ordem de compra por e-mail...')
              try {
                const res = await reenviarEmailOrdem(ordem.id)
                toast.success(res.message || 'E-mail enviado ao fornecedor.', { id: tid })
              } catch (e) {
                toast.error(e instanceof Error ? e.message : 'Falha ao enviar e-mail.', { id: tid })
              }
            },
          },
          aceite: {
            title: `Confirmar aceite da ${ordem.codigo}?`,
            message: `Confirma que ${fornecedor} aceitou atender esta ordem de compra (${valorOrdem})?`,
            confirmLabel: 'Confirmar aceite',
            isDestructive: false,
            executar: async () => {
              const tid = toast.loading('Confirmando aceite do fornecedor...')
              try {
                await registrarAceiteFornecedor(ordem.id, true)
                toast.success('Aceite do fornecedor registrado.', { id: tid })
                await recarregar()
              } catch (e) {
                toast.error(e instanceof Error ? e.message : 'Falha ao registrar aceite.', { id: tid })
              }
            },
          },
          recusar: {
            title: `Registrar recusa da ${ordem.codigo}?`,
            message: 'Ao confirmar a recusa do fornecedor, a ordem de compra será cancelada e os itens retornarão para nova negociação.',
            confirmLabel: 'Confirmar recusa',
            isDestructive: true,
            executar: async () => {
              try {
                await registrarAceiteFornecedor(ordem.id, false)
                toast.success('Recusa registrada e ordem cancelada.')
                await recarregar()
              } catch (e) {
                toast.error(e instanceof Error ? e.message : 'Falha ao registrar recusa.')
              }
            },
          },
        } as const
        const cfg = configs[confirmacaoAcao.tipo]
        return (
          <ConfirmDialog
            isOpen
            title={cfg.title}
            message={cfg.message}
            confirmLabel={cfg.confirmLabel}
            cancelLabel="Voltar"
            isDestructive={cfg.isDestructive}
            isLoading={Boolean(confirmacaoAcao.enviando)}
            onConfirm={async () => {
              setConfirmacaoAcao({ tipo: confirmacaoAcao.tipo, enviando: true })
              await cfg.executar()
              setConfirmacaoAcao(null)
            }}
            onCancel={() => !confirmacaoAcao.enviando && setConfirmacaoAcao(null)}
          />
        )
      })()}
      {historico && ordem && (
        <HistoryModal isOpen onClose={() => setHistorico(false)} title={`Histórico da ${ordem.codigo}`} entity="OrdensCompra" entityId={ordem.id} />
      )}
    </>
  )
}

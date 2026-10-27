import { useCallback, useEffect, useState, type ReactNode } from 'react'
import toast from 'react-hot-toast'
import IconeNotas from '../../../../assets/iconeNotas.svg'
import HistoryModal from '../../../../components/HistoryModal'
import AccordionSection from '../../../../components/AccordionSection'
import JanelaDocumento, {
  AvisoDocumento,
  EstadoCarregando,
  PainelLateral,
  useEdicaoDocumento,
  useLookupDocumento,
} from '../../../../components/DocumentoModal'
import { dataBR, moeda } from '../../../../components/DocumentoModal/formatos'
import type { NotaFiscal } from '../../../../services/apiServices'
import FormularioCapaNota, { AcoesNota, DadosNota } from './CapaNota'
import ItemNota from './ItemNota'
import ItensNota from './ItensNota'
import LancamentoAutomatico from './LancamentoAutomatico'
import LancarItem from './LancarItem'
import {
  ROTULO_SITUACAO,
  TIPO_SITUACAO,
  carregarContextoLancamento,
  carregarNota,
  situacaoNota,
  type ContextoLancamento,
  type NotaDetalhe,
} from './notaAdapter'

type PainelNota =
  | { tipo: 'item'; itemId: string; modo: 'ver' | 'identificar' }
  | { tipo: 'lancar'; itemId: string }
  | { tipo: 'automatico' }
  | { tipo: 'capa' }

type AbaNota = 'itens' | 'dados'

export type AberturaNota = { acao: 'ver' | 'editar' | 'itens'; id: string; base?: NotaFiscal | null }

interface NotaDocumentoProps {
  abertura: AberturaNota | null
  onFechar: () => void
  onAlterado: () => void
}

/** Nota fiscal de entrada (RF14): cabeçalho com totais, abas Itens e Dados, lançamento em painel lateral. */
export default function NotaDocumento({ abertura, onFechar, onAlterado }: NotaDocumentoProps) {
  const edicao = useEdicaoDocumento<PainelNota>()
  const busca = useLookupDocumento()
  const [aberto, setAberto] = useState(false)
  const [aba, setAba] = useState<AbaNota>('itens')
  const [notaId, setNotaId] = useState<string | null>(null)
  const [base, setBase] = useState<NotaFiscal | null>(null)
  const [nota, setNota] = useState<NotaDetalhe | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [contexto, setContexto] = useState<ContextoLancamento | null>(null)
  const [erroContexto, setErroContexto] = useState<string | null>(null)
  const [historico, setHistorico] = useState(false)

  const carregarContexto = useCallback(async (detalhe: NotaDetalhe) => {
    setErroContexto(null)
    try {
      setContexto(await carregarContextoLancamento(detalhe))
    } catch (e) {
      setErroContexto(e instanceof Error ? e.message : 'Falha ao carregar as ordens de compra.')
    }
  }, [])

  const carregar = useCallback(
    async (id: string, baseLista?: NotaFiscal | null) => {
      setErro(null)
      try {
        const detalhe = await carregarNota(id, baseLista)
        setNota(detalhe)
        // Ordens, saldos e nomes dos itens vinculados vêm em seguida, sem travar a janela.
        void carregarContexto(detalhe)
      } catch (e) {
        setErro(e instanceof Error ? e.message : 'Não foi possível carregar a nota fiscal.')
      }
    },
    [carregarContexto],
  )

  useEffect(() => {
    if (!abertura) return
    edicao.fecharPainelSemConfirmar()
    setAberto(true)
    setAba('itens')
    setNotaId(abertura.id)
    setBase(abertura.base ?? null)
    setNota(null)
    setContexto(null)
    void carregar(abertura.id, abertura.base)
    if (abertura.acao === 'editar') edicao.abrirPainelSemConfirmar({ tipo: 'capa' })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reage só a um novo pedido de abertura
  }, [abertura])

  const fechar = () =>
    edicao.proteger(() => {
      edicao.fecharPainelSemConfirmar()
      setAberto(false)
      setNota(null)
      onFechar()
    })

  const recarregar = async () => {
    onAlterado()
    if (notaId) await carregar(notaId, base)
  }

  if (!aberto) return null

  const situacao = nota ? situacaoNota(nota) : null
  const lancados = nota?.itens.filter((i) => i.ocItemId).length ?? 0
  const itemPorId = (id: string) => nota?.itens.find((i) => i.id === id)

  /* ── Conteúdo da aba ── */
  let conteudo: ReactNode
  if (erro) {
    conteudo = (
      <AvisoDocumento
        tipo="erro"
        titulo="Não foi possível abrir a nota."
        acao={
          notaId && (
            <button type="button" className="btn-secondary" onClick={() => void carregar(notaId, base)}>
              Tentar novamente
            </button>
          )
        }
      >
        {erro}
      </AvisoDocumento>
    )
  } else if (!nota) {
    conteudo = <EstadoCarregando texto="Carregando a nota fiscal..." />
  } else {
    conteudo = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection
          title="1. Dados da Nota Fiscal"
          defaultOpen={true}
        >
          <DadosNota nota={nota} />
        </AccordionSection>

        <AccordionSection
          title="2. Itens e Lançamento na OC"
          defaultOpen={true}
          badge={`${nota.itens.length} item(ns)`}
        >
          <ItensNota
            nota={nota}
            contexto={contexto}
            erroContexto={erroContexto}
            onTentarContexto={() => void carregarContexto(nota)}
            onAbrirItem={(itemId, modo) => edicao.abrirPainel({ tipo: 'item', itemId, modo })}
            onLancar={(itemId) => edicao.abrirPainel({ tipo: 'lancar', itemId })}
            onAutomatico={() => edicao.abrirPainel({ tipo: 'automatico' })}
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
  const aguardandoOrdens = <EstadoCarregando texto={erroContexto ? 'Não foi possível carregar as ordens de compra.' : 'Carregando ordens de compra e saldos...'} />
  let painel: ReactNode = null
  if (nota && painelAtual) {
    if (painelAtual.tipo === 'item' || painelAtual.tipo === 'lancar') {
      const item = itemPorId(painelAtual.itemId)
      if (!item) {
        painel = (
          <PainelLateral titulo="Item" onFechar={fecharPainel}>
            <AvisoDocumento tipo="aviso" titulo="Este item não existe mais na nota." />
          </PainelLateral>
        )
      } else if (painelAtual.tipo === 'item') {
        painel = (
          <PainelLateral
            titulo={painelAtual.modo === 'identificar' ? `Identificar produto do item ${item.numeroXml}` : `Item ${item.numeroXml}: ${item.descricao}`}
            subtitulo={item.produtoId ? `${item.produtoCodigo} ${item.produtoNome}` : 'Produto do cadastro ainda não identificado'}
            onFechar={fecharPainel}
          >
            <ItemNota
              key={`${item.id}-${painelAtual.modo}`}
              nota={nota}
              item={item}
              contexto={contexto}
              modo={painelAtual.modo}
              abrirBusca={busca.abrirBusca}
              marcarSujo={edicao.marcarSujo}
              onIdentificar={() => edicao.abrirPainel({ tipo: 'item', itemId: item.id, modo: 'identificar' })}
              onLancar={() => edicao.abrirPainel({ tipo: 'lancar', itemId: item.id })}
              onVoltar={() => (painelAtual.modo === 'identificar' ? edicao.abrirPainel({ tipo: 'item', itemId: item.id, modo: 'ver' }) : fecharPainel())}
              onSalvo={() => {
                toast.success('Produto identificado.')
                void recarregar()
                edicao.abrirPainelSemConfirmar({ tipo: 'item', itemId: item.id, modo: 'ver' })
              }}
            />
          </PainelLateral>
        )
      } else {
        painel = (
          <PainelLateral titulo={`Lançar o item ${item.numeroXml} na ordem de compra`} subtitulo={`${nota.fornecedorNome}, NF ${nota.numero}`} largura="largo" onFechar={fecharPainel}>
            {contexto ? (
              <LancarItem
                key={item.id}
                nota={nota}
                item={item}
                contexto={contexto}
                marcarSujo={edicao.marcarSujo}
                onVoltar={fecharPainel}
                onLancado={(mensagem) => {
                  toast.success(mensagem)
                  void recarregar()
                  edicao.fecharPainelSemConfirmar()
                }}
              />
            ) : (
              aguardandoOrdens
            )}
          </PainelLateral>
        )
      }
    } else if (painelAtual.tipo === 'automatico') {
      painel = (
        <PainelLateral titulo="Lançamento automático" largura="largo" onFechar={fecharPainel}>
          {contexto ? (
            <LancamentoAutomatico
              nota={nota}
              contexto={contexto}
              onVoltar={fecharPainel}
              onLancado={(mensagem) => {
                toast.success(mensagem)
                void recarregar()
                edicao.fecharPainelSemConfirmar()
              }}
            />
          ) : (
            aguardandoOrdens
          )}
        </PainelLateral>
      )
    } else {
      painel = (
        <PainelLateral titulo="Editar dados da nota" subtitulo={`NF ${nota.numero}`} largura="estreito" onFechar={fecharPainel}>
          <FormularioCapaNota
            nota={nota}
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
    }
  }

  return (
    <>
      <JanelaDocumento
        aberto
        icone={IconeNotas}
        tipo="Nota fiscal"
        codigo={nota ? `${nota.numero}` : ''}
        situacao={situacao ? { rotulo: ROTULO_SITUACAO[situacao], tipo: TIPO_SITUACAO[situacao] } : undefined}
        fatos={
          nota
            ? [
                { rotulo: 'Fornecedor', valor: nota.fornecedorNome },
                { rotulo: 'Emissão', valor: dataBR(nota.dataEmissao) },
                { rotulo: 'Entrada', valor: dataBR(nota.dataEntrada) },
                { rotulo: 'Ordens de compra', valor: nota.ordens.map((o) => o.codigo).join(', ') },
              ]
            : []
        }
        numeros={
          nota
            ? [
                { rotulo: 'Itens lançados', valor: `${lancados} de ${nota.itens.length}` },
                { rotulo: 'Produtos', valor: moeda(nota.valorProdutos) },
                { rotulo: 'Impostos', valor: moeda(nota.valorImpostos) },
                { rotulo: 'Frete', valor: moeda(nota.valorFrete) },
                { rotulo: 'Total da nota', valor: moeda(nota.valorTotal), total: true },
              ]
            : []
        }
        acoes={
          nota && (
            <AcoesNota
              nota={nota}
              onEditar={() => edicao.abrirPainel({ tipo: 'capa' })}
              onVerItens={() => setAba('itens')}
              onExcluida={() => {
                onAlterado()
                edicao.fecharPainelSemConfirmar()
                setAberto(false)
                setNota(null)
                onFechar()
              }}
            />
          )
        }
        abas={[]}
        painel={painel}
        onFecharPainel={fecharPainel}
        onFechar={fechar}
        onHistorico={nota ? () => setHistorico(true) : undefined}
        confirmacao={edicao.confirmacao}
      >
        {conteudo}
      </JanelaDocumento>
      {busca.elemento}
      {historico && nota && <HistoryModal isOpen onClose={() => setHistorico(false)} title={`Histórico da nota ${nota.numero}`} entity="NotasEntrada" entityId={nota.id} />}
    </>
  )
}

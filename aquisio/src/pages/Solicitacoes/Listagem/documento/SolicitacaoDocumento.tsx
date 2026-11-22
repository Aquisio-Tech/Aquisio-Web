import { useCallback, useEffect, useState, type ReactNode } from 'react'
import toast from 'react-hot-toast'
import IconeSolicitacoes from '../../../../assets/iconeSolicitacoes.svg'
import AccordionSection from '../../../../components/AccordionSection'
import HistoryModal from '../../../../components/HistoryModal'
import JanelaDocumento, {
  AvisoDocumento,
  EstadoCarregando,
  PainelLateral,
  useEdicaoDocumento,
  useLookupDocumento,
} from '../../../../components/DocumentoModal'
import { dataBR, numero } from '../../../../components/DocumentoModal/formatos'
import type { SolicitacaoProduto } from '../../../../services/apiServices'
import { authService } from '../../../../services/authService'
import FormularioCapaSolicitacao, { AcoesSolicitacao, DadosSolicitacao } from './CapaSolicitacao'
import ItemSolicitacao from './ItemSolicitacao'
import ItensSolicitacao from './ItensSolicitacao'
import {
  ROTULO_STATUS_SOL,
  TIPO_STATUS_SOL,
  carregarSolicitacao,
  type SolicitacaoDetalhe,
} from './solicitacaoAdapter'

type PainelSolicitacao =
  | { tipo: 'capa' }
  | { tipo: 'item'; itemId: string; modo: 'ver' | 'editar'; deVer?: boolean }
  | { tipo: 'novo_item' }

export interface AberturaSolicitacao {
  acao: 'ver' | 'editar' | 'itens'
  id: string
  base?: SolicitacaoProduto | null
}

interface SolicitacaoDocumentoProps {
  abertura: AberturaSolicitacao | null
  onFechar: () => void
  onAlterado: () => void
}

export default function SolicitacaoDocumento({ abertura, onFechar, onAlterado }: SolicitacaoDocumentoProps) {
  const edicao = useEdicaoDocumento<PainelSolicitacao>()
  const busca = useLookupDocumento()
  const [aberto, setAberto] = useState(false)
  const [docId, setDocId] = useState<string | null>(null)
  const [baseDoc, setBaseDoc] = useState<SolicitacaoProduto | null>(null)
  const [doc, setDoc] = useState<SolicitacaoDetalhe | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [historico, setHistorico] = useState(false)

  const podeDelegar = authService.getUsuario()?.permissions?.includes('solicitacoes.create.delegated') ?? false

  const carregar = useCallback(async (id: string, base?: SolicitacaoProduto | null) => {
    setErro(null)
    try {
      setDoc(await carregarSolicitacao(id, base))
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar a solicitação.')
    }
  }, [])

  useEffect(() => {
    if (!abertura) return
    edicao.fecharPainelSemConfirmar()
    setAberto(true)
    setDoc(null)
    setDocId(abertura.id)
    setBaseDoc(abertura.base ?? null)
    void carregar(abertura.id, abertura.base)
    if (abertura.acao === 'editar') {
      edicao.abrirPainelSemConfirmar({ tipo: 'capa' })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reage somente a novo pedido de abertura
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
    if (docId) await carregar(docId, baseDoc)
  }

  if (!aberto) return null

  const qtdTotal = doc ? doc.itens.reduce((soma, item) => soma + item.quantidade, 0) : 0

  let conteudo: ReactNode
  if (erro) {
    conteudo = (
      <AvisoDocumento
        tipo="erro"
        titulo="Não foi possível abrir a solicitação."
        acao={
          docId && (
            <button type="button" className="btn-secondary" onClick={() => void carregar(docId, baseDoc)}>
              Tentar novamente
            </button>
          )
        }
      >
        {erro}
      </AvisoDocumento>
    )
  } else if (!doc) {
    conteudo = <EstadoCarregando texto="Carregando a solicitação..." />
  } else {
    conteudo = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection title="1. Dados Gerais da Solicitação" defaultOpen={abertura?.acao !== 'itens'}>
          <DadosSolicitacao doc={doc} />
        </AccordionSection>

        <AccordionSection title="2. Itens da Solicitação" defaultOpen badge={`${doc.itens.length} item(ns)`}>
          <ItensSolicitacao
            doc={doc}
            onAbrirItem={(itemId, modo) => edicao.abrirPainel({ tipo: 'item', itemId, modo })}
            onAdicionarItem={() => edicao.abrirPainel({ tipo: 'novo_item' })}
            onAlterado={(mensagem) => {
              toast.success(mensagem)
              void recarregar()
            }}
          />
        </AccordionSection>
      </div>
    )
  }

  const painelAtual = edicao.painel
  const fecharPainel = () => edicao.fecharPainel()
  let painel: ReactNode = null
  if (doc && painelAtual) {
    if (painelAtual.tipo === 'capa') {
      painel = (
        <PainelLateral titulo="Editar dados da solicitação" subtitulo={doc.codigo} largura="estreito" onFechar={fecharPainel}>
          <FormularioCapaSolicitacao
            doc={doc}
            podeDelegar={podeDelegar}
            abrirBusca={busca.abrirBusca}
            marcarSujo={edicao.marcarSujo}
            onCancelar={fecharPainel}
            onSalvo={() => {
              toast.success('Dados da solicitação salvos.')
              void recarregar()
              edicao.fecharPainelSemConfirmar()
            }}
          />
        </PainelLateral>
      )
    } else if (painelAtual.tipo === 'novo_item') {
      painel = (
        <PainelLateral titulo="Adicionar item" subtitulo={doc.codigo} largura="estreito" onFechar={fecharPainel}>
          <ItemSolicitacao
            doc={doc}
            item={null}
            numeroItem={doc.itens.length + 1}
            modo="criar"
            abrirBusca={busca.abrirBusca}
            marcarSujo={edicao.marcarSujo}
            onEditar={() => undefined}
            onVoltar={fecharPainel}
            onSalvo={(mensagem) => {
              toast.success(mensagem)
              void recarregar()
              edicao.fecharPainelSemConfirmar()
            }}
          />
        </PainelLateral>
      )
    } else {
      const indice = doc.itens.findIndex((i) => i.id === painelAtual.itemId)
      const item = doc.itens[indice] ?? null
      painel = (
        <PainelLateral titulo={item ? `Item ${indice + 1}: ${item.produtoNome}` : 'Item'} subtitulo={item?.produtoCodigo} onFechar={fecharPainel}>
          {item ? (
            <ItemSolicitacao
              key={`${item.id}-${painelAtual.modo}`}
              doc={doc}
              item={item}
              numeroItem={indice + 1}
              modo={painelAtual.modo}
              abrirBusca={busca.abrirBusca}
              marcarSujo={edicao.marcarSujo}
              onEditar={() => edicao.abrirPainel({ tipo: 'item', itemId: item.id, modo: 'editar', deVer: true })}
              onVoltar={() =>
                painelAtual.modo === 'editar' && painelAtual.deVer
                  ? edicao.abrirPainel({ tipo: 'item', itemId: item.id, modo: 'ver' })
                  : fecharPainel()
              }
              onSalvo={(mensagem) => {
                toast.success(mensagem)
                void recarregar()
                edicao.fecharPainelSemConfirmar()
              }}
            />
          ) : (
            <AvisoDocumento tipo="aviso" titulo="Este item não existe mais.">
              Ele pode ter sido removido ou atualizado em outra alteração.
            </AvisoDocumento>
          )}
        </PainelLateral>
      )
    }
  }

  return (
    <>
      <JanelaDocumento
        aberto
        icone={IconeSolicitacoes}
        tipo="Solicitação de compra"
        codigo={doc?.codigo ?? ''}
        situacao={doc ? { rotulo: ROTULO_STATUS_SOL[doc.status], tipo: TIPO_STATUS_SOL[doc.status] } : undefined}
        fatos={
          doc
            ? [
                { rotulo: 'Departamento', valor: doc.departamentoNome },
                { rotulo: 'Solicitante', valor: doc.solicitanteNome },
                { rotulo: 'Data', valor: dataBR(doc.criadoEm) },
              ]
            : []
        }
        numeros={
          doc
            ? [
                { rotulo: 'Itens', valor: doc.itens.length },
                { rotulo: 'Quantidade total', valor: numero(qtdTotal), total: true },
              ]
            : []
        }
        acoes={
          doc && (
            <AcoesSolicitacao
              doc={doc}
              onEditar={() => edicao.abrirPainel({ tipo: 'capa' })}
              onCancelada={() => void recarregar()}
            />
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
        <HistoryModal
          isOpen
          onClose={() => setHistorico(false)}
          title={`Histórico da solicitação ${doc.codigo}`}
          entity="solicitacao_produto"
          entityId={doc.id}
        />
      )}
    </>
  )
}

import { useState } from 'react'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import StatusPill, { type StatusPillType } from '../../../../components/StatusPill'
import { AvisoDocumento, ListaFilha, type OpcoesLookupTravado } from '../../../../components/DocumentoModal'
import { dataHoraBR } from '../../../../components/DocumentoModal/formatos'
import { reenviarConvite, salvarConvites, type ConviteCotacao, type CotacaoDetalhe } from './cotacaoAdapter'

interface ConvitesCotacaoProps {
  doc: CotacaoDetalhe
  abrirBuscaVarios: (
    entidade: string,
    selecionados: { id: string; display: string }[],
    aoEscolher: (itens: { id: string; display: string }[]) => void,
    filtrosIniciais?: Record<string, string>,
    opcoesTravadas?: OpcoesLookupTravado,
  ) => void
  onAlterado: () => void
}

const STATUS: Record<string, { rotulo: string; tipo: StatusPillType }> = {
  pendente: { rotulo: 'Enviado', tipo: 'neutral' },
  enviado: { rotulo: 'Enviado', tipo: 'neutral' },
  visualizado: { rotulo: 'Visualizado', tipo: 'info' },
  respondido: { rotulo: 'Respondido', tipo: 'success' },
  expirado: { rotulo: 'Expirado', tipo: 'error' },
}

/** Convites da cotação (RF10): quem foi chamado, se abriu o link, se respondeu, quantas vezes recebeu. */
export default function ConvitesCotacao({ doc, abrirBuscaVarios, onAlterado }: ConvitesCotacaoProps) {
  const aberta = doc.status === 'aberto'
  const semItens = doc.itens.length === 0
  const [removendo, setRemovendo] = useState<ConviteCotacao[] | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [link, setLink] = useState<{ nome: string; url: string } | null>(null)
  const [copiado, setCopiado] = useState(false)

  const convidar = () => {
    if (doc.itens.length === 0) {
      setErro('Inclua ao menos um item na cotação antes de convidar fornecedores (o filtro obrigatório de categoria depende dos itens).')
      return
    }

    // Filtro obrigatório: só fornecedores ativos vinculados às categorias dos produtos da cotação
    const categoriasProdutos = Array.from(new Set(doc.itens.map((i) => i.categoria?.trim()).filter(Boolean) as string[]))
    const categoriasSet = new Set(categoriasProdutos.map((c) => c.toLowerCase()))
    const filtrosIniciais: Record<string, string> = { status: 'ativo' }
    if (categoriasProdutos.length === 1) {
      filtrosIniciais.categoria = categoriasProdutos[0]
    }

    const opcoesTravadas: OpcoesLookupTravado = {
      filtroObrigatorio: (row) => {
        const statusOk = String(row.data?.status ?? '').toLowerCase() === 'ativo'
        if (!statusOk) return false
        if (categoriasSet.size === 0) return true
        const catsForn: string[] = Array.isArray(row.data?.categorias)
          ? row.data.categorias.map((c: unknown) => String(c ?? '').trim().toLowerCase())
          : String(row.data?.categoria ?? '')
              .split(',')
              .map((c) => c.trim().toLowerCase())
              .filter(Boolean)
        return catsForn.some((c) => categoriasSet.has(c))
      },
      avisoFiltroObrigatorio:
        categoriasProdutos.length > 0
          ? `Filtro obrigatório ativo: exibindo apenas fornecedores ativos da(s) categoria(s) desta cotação (${categoriasProdutos.join(', ')}).`
          : 'Exibindo apenas fornecedores ativos.',
    }

    abrirBuscaVarios(
      'fornecedores_convite',
      doc.convites.map((c) => ({ id: String(c.fornecedorId), display: c.nome })),
      async (escolhidos) => {
        setOcupado(true)
        setErro(null)
        try {
          await salvarConvites(
            doc.id,
            escolhidos.map((e) => Number(e.id)),
          )
          onAlterado()
        } catch (e) {
          setErro(e instanceof Error ? e.message : 'Não foi possível atualizar os convites.')
        } finally {
          setOcupado(false)
        }
      },
      filtrosIniciais,
      opcoesTravadas,
    )
  }

  const reenviar = async (convite: ConviteCotacao) => {
    if (semItens) {
      setErro('Inclua ao menos um produto na cotação antes de enviar o convite ao fornecedor.')
      return
    }
    setOcupado(true)
    setErro(null)
    setCopiado(false)
    try {
      const url = await reenviarConvite(doc.id, convite.fornecedorId)
      setLink({ nome: convite.nome, url })
      onAlterado()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível reenviar o convite.')
    } finally {
      setOcupado(false)
    }
  }

  const remover = async () => {
    if (!removendo) return
    const fora = new Set(removendo.map((c) => c.fornecedorId))
    setOcupado(true)
    setErro(null)
    try {
      await salvarConvites(
        doc.id,
        doc.convites.filter((c) => !fora.has(c.fornecedorId)).map((c) => c.fornecedorId),
      )
      setRemovendo(null)
      onAlterado()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível remover o convite.')
      setRemovendo(null)
    } finally {
      setOcupado(false)
    }
  }

  const copiar = async () => {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link.url)
      setCopiado(true)
    } catch {
      setCopiado(false)
    }
  }

  return (
    <>
      {!aberta && <AvisoDocumento tipo="aviso">A cotação não está aberta: não dá para convidar nem reenviar links.</AvisoDocumento>}
      {aberta && semItens && (
        <AvisoDocumento tipo="aviso">
          Inclua ao menos um produto na cotação antes de convidar ou enviar o link para os fornecedores.
        </AvisoDocumento>
      )}
      {erro && (
        <AvisoDocumento tipo="erro" titulo="Nada mudou.">
          {erro}
        </AvisoDocumento>
      )}
      {link && (
        <AvisoDocumento
          tipo="sucesso"
          titulo={`Novo link enviado para ${link.nome}.`}
          acao={
            link.url ? (
              <button type="button" className="btn-secondary" onClick={() => void copiar()}>
                {copiado ? 'Link copiado' : 'Copiar link'}
              </button>
            ) : undefined
          }
        >
          O link anterior deixou de funcionar.
          {link.url && <code className="doc-link">{link.url}</code>}
        </AvisoDocumento>
      )}

      <ListaFilha
        linhas={doc.convites}
        obterId={(c) => String(c.fornecedorId)}
        somenteLeitura={!aberta || ocupado}
        descreverLinha={(c) => `convite de ${c.nome}`}
        ferramentas={
          aberta && (
            <button type="button" className="btn-primary" onClick={convidar} disabled={ocupado || semItens}>
              Convidar fornecedores
            </button>
          )
        }
        colunas={[
          {
            chave: 'fornecedor',
            titulo: 'Fornecedor',
            render: (c) => (
              <>
                {c.nome}
                {c.email && <span className="doc-lista__sub">{c.email}</span>}
              </>
            ),
          },
          {
            chave: 'status',
            titulo: 'Situação',
            render: (c) => {
              const s = STATUS[c.status] ?? { rotulo: c.status, tipo: 'neutral' as const }
              return <StatusPill label={s.rotulo} type={s.tipo} />
            },
          },
          { chave: 'envio', titulo: 'Último envio', render: (c) => dataHoraBR(c.dataEnvio) || '—' },
          { chave: 'visto', titulo: 'Abriu o link', render: (c) => dataHoraBR(c.dataVisualizacao) || '—' },
          { chave: 'resposta', titulo: 'Respondeu', render: (c) => dataHoraBR(c.dataResposta) || '—' },
          { chave: 'envios', titulo: 'Reenvios', alinhar: 'right', render: (c) => c.envios },
        ]}
        acoesLinha={[
          { rotulo: 'Reenviar link', altera: true, visivel: () => !semItens, onClick: (c) => void reenviar(c) },
          { rotulo: 'Remover', destrutiva: true, onClick: (c) => setRemovendo([c]) },
        ]}
        acoesLote={[{ rotulo: 'Remover convites', destrutiva: true, onClick: (ids) => setRemovendo(doc.convites.filter((c) => ids.includes(String(c.fornecedorId)))) }]}
        vazio={
          aberta ? (
            <div className="doc-vazio-acao">
              <p>
                {semItens
                  ? 'Inclua ao menos um produto na cotação para liberar o envio de convites aos fornecedores.'
                  : 'Ninguém foi convidado ainda. Cada fornecedor recebe um link individual por e-mail.'}
              </p>
              <button type="button" className="btn-primary" onClick={convidar} disabled={semItens}>
                Convidar fornecedores
              </button>
            </div>
          ) : (
            'Esta cotação não tem convites.'
          )
        }
      />

      <ConfirmDialog
        isOpen={removendo !== null}
        title={removendo && removendo.length > 1 ? `Remover ${removendo.length} convites?` : 'Remover este convite?'}
        message="O link do fornecedor deixa de funcionar e a proposta dele, se houver, sai da comparação."
        confirmLabel="Remover convite"
        cancelLabel="Voltar"
        isDestructive
        isLoading={ocupado}
        onConfirm={() => void remover()}
        onCancel={() => setRemovendo(null)}
      >
        {removendo && (
          <ul className="doc-confirma-lista">
            {removendo.map((c) => (
              <li key={c.fornecedorId}>{c.nome}</li>
            ))}
          </ul>
        )}
      </ConfirmDialog>
    </>
  )
}

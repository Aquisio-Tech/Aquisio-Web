import { useEffect, useMemo, useState } from 'react'
import { AvisoDocumento, EstadoCarregando, ListaFilha, RodapeDocumento } from '../../../components/DocumentoModal'
import { codigoDocumento, numero } from '../../../components/DocumentoModal/formatos'
import { SolicitacoesService } from '../../../services/apiServices'

export interface ItemOrigemSelecionado {
  solicitacaoId: string
  solicitacaoCodigo: string
  solicitacaoItemId: number
  produtoId: number
  produtoCodigo: string
  produtoNome: string
  categoria: string
  unidade: string
  quantidade: number
  departamento: string
}

interface ImportarItensSolicitacaoProps {
  /** Itens de solicitação que já estão no documento (não aparecem de novo). */
  idsJaIncluidos: number[]
  onAdicionar: (itens: ItemOrigemSelecionado[]) => Promise<void>
  onVoltar: () => void
  /** Texto do botão final, ex.: "Adicionar à cotação". */
  rotuloConfirmar: string
}

type Raw = Record<string, unknown>

/**
 * Lista os itens de solicitações AUTORIZADAS para incluir num documento (RF10, RF13).
 * Usado pela cotação e pela ordem de compra direta (sem cotação).
 */
export default function ImportarItensSolicitacao({ idsJaIncluidos, onAdicionar, onVoltar, rotuloConfirmar }: ImportarItensSolicitacaoProps) {
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [disponiveis, setDisponiveis] = useState<ItemOrigemSelecionado[]>([])
  const [busca, setBusca] = useState('')
  const [categoria, setCategoria] = useState('')
  const [marcados, setMarcados] = useState<Set<number>>(new Set())
  const [salvando, setSalvando] = useState(false)
  const [erroSalvar, setErroSalvar] = useState<string | null>(null)

  useEffect(() => {
    let cancelado = false
    ;(async () => {
      setCarregando(true)
      setErro(null)
      try {
        const lista = await SolicitacoesService.list()
        const autorizadas = lista.filter((s) => ['autorizado', 'autorizada'].includes(String(s.status).toLowerCase()))
        const detalhes = await Promise.all(autorizadas.map((s) => SolicitacoesService.getById(s.id).catch(() => s)))
        if (cancelado) return
        const ja = new Set(idsJaIncluidos)
        const itens: ItemOrigemSelecionado[] = []
        for (const sol of detalhes) {
          const codigo = codigoDocumento('SOL', sol.numero, sol.criado_em)
          for (const it of (sol.itens ?? []) as Raw[]) {
            const itemId = Number(it.id)
            if (!itemId || ja.has(itemId)) continue
            const status = String(it.status ?? 'autorizado').toLowerCase()
            if (['cancelado', 'em_cotacao', 'em_ordem', 'concluido'].includes(status)) continue
            itens.push({
              solicitacaoId: String(sol.id),
              solicitacaoCodigo: codigo,
              solicitacaoItemId: itemId,
              produtoId: Number(it.produto_id),
              produtoCodigo: String(it.produto_codigo ?? ''),
              produtoNome: String(it.produto_nome ?? 'Produto'),
              categoria: String(it.categoria_nome ?? it.categoria ?? 'Sem categoria'),
              unidade: String(it.unidade_sigla ?? it.unidade ?? 'UN'),
              quantidade: Number(it.quantidade ?? 0),
              departamento: String(sol.departamento_nome ?? ''),
            })
          }
        }
        setDisponiveis(itens)
      } catch (e) {
        if (!cancelado) setErro(e instanceof Error ? e.message : 'Não foi possível carregar as solicitações autorizadas.')
      } finally {
        if (!cancelado) setCarregando(false)
      }
    })()
    return () => {
      cancelado = true
    }
  }, [idsJaIncluidos])

  const categorias = useMemo(() => [...new Set(disponiveis.map((i) => i.categoria))].sort(), [disponiveis])

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return disponiveis.filter((i) => {
      if (categoria && i.categoria !== categoria) return false
      if (!termo) return true
      return [i.produtoNome, i.produtoCodigo, i.solicitacaoCodigo, i.departamento].some((t) => t.toLowerCase().includes(termo))
    })
  }, [disponiveis, busca, categoria])

  const selecionados = disponiveis.filter((i) => marcados.has(i.solicitacaoItemId))

  const confirmar = async () => {
    if (!selecionados.length) return
    setSalvando(true)
    setErroSalvar(null)
    try {
      await onAdicionar(selecionados)
    } catch (e) {
      setErroSalvar(e instanceof Error ? e.message : 'Não foi possível incluir os itens.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <p className="doc-intro">
        Só aparecem itens de solicitações autorizadas que ainda não estão em outra cotação ou ordem. Itens do mesmo produto, de
        solicitações diferentes, são somados numa linha só.
      </p>

      {erro ? (
        <AvisoDocumento tipo="erro" titulo="Não foi possível carregar.">
          {erro}
        </AvisoDocumento>
      ) : carregando ? (
        <EstadoCarregando texto="Carregando solicitações autorizadas..." />
      ) : (
        <>
          <div className="doc-filtros">
            <label className="doc-filtros__campo">
              <span>Buscar</span>
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Produto, código, solicitação ou departamento"
              />
            </label>
            <label className="doc-filtros__campo doc-filtros__campo--estreito">
              <span>Categoria</span>
              <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                <option value="">Todas</option>
                {categorias.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <ListaFilha
            linhas={filtrados}
            obterId={(i) => String(i.solicitacaoItemId)}
            descreverLinha={(i) => `${i.produtoNome} da ${i.solicitacaoCodigo}`}
            colunas={[
              {
                chave: 'sel',
                titulo: '',
                largura: '40px',
                render: (i) => (
                  <input
                    type="checkbox"
                    className="doc-check"
                    aria-label={`Selecionar ${i.produtoNome} da ${i.solicitacaoCodigo}`}
                    checked={marcados.has(i.solicitacaoItemId)}
                    onChange={() =>
                      setMarcados((atual) => {
                        const novo = new Set(atual)
                        if (novo.has(i.solicitacaoItemId)) novo.delete(i.solicitacaoItemId)
                        else novo.add(i.solicitacaoItemId)
                        return novo
                      })
                    }
                  />
                ),
              },
              {
                chave: 'produto',
                titulo: 'Produto',
                render: (i) => (
                  <>
                    {i.produtoNome}
                    <span className="doc-lista__sub">
                      {[i.produtoCodigo, i.categoria].filter(Boolean).join(', ')}
                    </span>
                  </>
                ),
              },
              {
                chave: 'origem',
                titulo: 'Solicitação',
                render: (i) => (
                  <>
                    {i.solicitacaoCodigo}
                    <span className="doc-lista__sub">{i.departamento}</span>
                  </>
                ),
              },
              { chave: 'qtd', titulo: 'Quantidade', alinhar: 'right', render: (i) => `${numero(i.quantidade)} ${i.unidade}` },
            ]}
            vazio={
              disponiveis.length === 0
                ? 'Nenhum item autorizado disponível. Os itens aparecem aqui depois que o gerente autoriza a solicitação.'
                : 'Nenhum item corresponde à busca.'
            }
          />
        </>
      )}

      {erroSalvar && (
        <AvisoDocumento tipo="erro" titulo="Os itens não foram incluídos.">
          {erroSalvar}
        </AvisoDocumento>
      )}

      <RodapeDocumento>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-secondary" onClick={onVoltar} disabled={salvando}>
            Cancelar
          </button>
        </div>
        <div className="doc-rodape__lado">
          {selecionados.length > 0 && (
            <span className="doc-rodape__nota doc-num">
              {selecionados.length} {selecionados.length === 1 ? 'item selecionado' : 'itens selecionados'}
            </span>
          )}
          <button type="button" className="btn-primary" onClick={() => void confirmar()} disabled={!selecionados.length || salvando}>
            {salvando ? 'Incluindo...' : rotuloConfirmar}
          </button>
        </div>
      </RodapeDocumento>
    </>
  )
}

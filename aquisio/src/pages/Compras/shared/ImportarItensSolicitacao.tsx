import { useEffect, useMemo, useState } from 'react'
import IconeLupa from '../../../assets/iconeLupa.svg'
import LookupModal from '../../../components/LookupModal'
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

type CampoFiltro = 'produto' | 'departamento' | 'solicitacao' | 'categoria'

/**
 * Lista os itens de solicitações AUTORIZADAS para incluir num documento (RF10, RF13).
 * Usado pela cotação e pela ordem de compra direta (sem cotação).
 * Possui 4 filtros individuais com busca aninhada (LookupModal) e persistência de itens marcados.
 */
export default function ImportarItensSolicitacao({
  idsJaIncluidos,
  onAdicionar,
  onVoltar,
  rotuloConfirmar,
}: ImportarItensSolicitacaoProps) {
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [disponiveis, setDisponiveis] = useState<ItemOrigemSelecionado[]>([])

  // 4 campos específicos de filtros
  const [filtroProduto, setFiltroProduto] = useState('')
  const [filtroDepartamento, setFiltroDepartamento] = useState('')
  const [filtroSolicitacao, setFiltroSolicitacao] = useState('')
  const [filtroCategoria, setFiltroCategoria] = useState('')

  // Alternador de visualização para conferência dos marcados
  const [abaVisualizacao, setAbaVisualizacao] = useState<'todos' | 'selecionados'>('todos')

  // Estado da busca aninhada (LookupModal)
  const [lookup, setLookup] = useState<{
    aberto: boolean
    entidade: string
    campo: CampoFiltro
  }>({
    aberto: false,
    entidade: '',
    campo: 'produto',
  })

  // Itens checados persistem mesmo se saírem da visualização por filtros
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
          const codigo = sol.codigo ? sol.codigo.replace(/-/g, '') : codigoDocumento('SOL', sol.numero, sol.exercicio, sol.criado_em)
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

  const temFiltros = Boolean(
    filtroProduto.trim() || filtroDepartamento.trim() || filtroSolicitacao.trim() || filtroCategoria.trim()
  )

  const limparFiltros = () => {
    setFiltroProduto('')
    setFiltroDepartamento('')
    setFiltroSolicitacao('')
    setFiltroCategoria('')
  }

  const filtrados = useMemo(() => {
    const pLower = filtroProduto.trim().toLowerCase()
    const dLower = filtroDepartamento.trim().toLowerCase()
    const sLower = filtroSolicitacao.trim().toLowerCase()
    const cLower = filtroCategoria.trim().toLowerCase()

    return disponiveis.filter((i) => {
      if (abaVisualizacao === 'selecionados' && !marcados.has(i.solicitacaoItemId)) {
        return false
      }
      if (pLower && !`${i.produtoNome} ${i.produtoCodigo}`.toLowerCase().includes(pLower)) {
        return false
      }
      if (dLower && !i.departamento.toLowerCase().includes(dLower)) {
        return false
      }
      if (sLower && !i.solicitacaoCodigo.toLowerCase().includes(sLower)) {
        return false
      }
      if (cLower && !i.categoria.toLowerCase().includes(cLower)) {
        return false
      }
      return true
    })
  }, [disponiveis, filtroProduto, filtroDepartamento, filtroSolicitacao, filtroCategoria, abaVisualizacao, marcados])

  const selecionados = useMemo(
    () => disponiveis.filter((i) => marcados.has(i.solicitacaoItemId)),
    [disponiveis, marcados]
  )

  const todosVisiveisMarcados = filtrados.length > 0 && filtrados.every((i) => marcados.has(i.solicitacaoItemId))

  const alternarTodosVisiveis = () => {
    setMarcados((prev) => {
      const next = new Set(prev)
      if (todosVisiveisMarcados) {
        filtrados.forEach((i) => next.delete(i.solicitacaoItemId))
      } else {
        filtrados.forEach((i) => next.add(i.solicitacaoItemId))
      }
      return next
    })
  }

  const abrirBuscaAninhada = (campo: CampoFiltro, entidade: string) => {
    setLookup({ aberto: true, entidade, campo })
  }

  const fecharLookup = () => {
    setLookup((prev) => ({ ...prev, aberto: false }))
  }

  const handleSelectLookup = (_id: string, display: string, row?: { data?: Record<string, unknown> }) => {
    const data = row?.data
    if (lookup.campo === 'produto') {
      const texto = String(data?.descricao ?? data?.nome ?? display)
      setFiltroProduto(texto.includes(' - ') ? texto.split(' - ').slice(1).join(' - ') : texto)
    } else if (lookup.campo === 'departamento') {
      const texto = String(data?.nome ?? display)
      setFiltroDepartamento(texto.includes(' - ') ? texto.split(' - ').slice(1).join(' - ') : texto)
    } else if (lookup.campo === 'solicitacao') {
      const texto = String(data?.numero ?? data?.codigo ?? display)
      setFiltroSolicitacao(texto)
    } else if (lookup.campo === 'categoria') {
      const texto = String(data?.descricao ?? data?.nome ?? display)
      setFiltroCategoria(texto.includes(' - ') ? texto.split(' - ').slice(1).join(' - ') : texto)
    }
    fecharLookup()
  }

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
      {erro ? (
        <AvisoDocumento tipo="erro" titulo="Não foi possível carregar.">
          {erro}
        </AvisoDocumento>
      ) : carregando ? (
        <EstadoCarregando texto="Carregando solicitações autorizadas..." />
      ) : (
        <>
          {/* Grid de 4 filtros específicos com busca aninhada */}
          <div className="doc-filtros-grid">
            <div>
              <label className="doc-filtros__label" htmlFor="filtro-produto">
                Produto
              </label>
              <div className="doc-filtros__lookup-wrap">
                <input
                  id="filtro-produto"
                  type="search"
                  value={filtroProduto}
                  onChange={(e) => setFiltroProduto(e.target.value)}
                  placeholder="Nome ou código..."
                />
                <button
                  type="button"
                  className="doc-filtros__btn-lupa"
                  onClick={() => abrirBuscaAninhada('produto', 'produtos')}
                  title="Buscar Produto"
                  aria-label="Buscar Produto"
                >
                  <img src={IconeLupa} alt="Buscar" />
                </button>
              </div>
            </div>

            <div>
              <label className="doc-filtros__label" htmlFor="filtro-departamento">
                Departamento
              </label>
              <div className="doc-filtros__lookup-wrap">
                <input
                  id="filtro-departamento"
                  type="search"
                  value={filtroDepartamento}
                  onChange={(e) => setFiltroDepartamento(e.target.value)}
                  placeholder="Departamento..."
                />
                <button
                  type="button"
                  className="doc-filtros__btn-lupa"
                  onClick={() => abrirBuscaAninhada('departamento', 'departamentos')}
                  title="Buscar Departamento"
                  aria-label="Buscar Departamento"
                >
                  <img src={IconeLupa} alt="Buscar" />
                </button>
              </div>
            </div>

            <div>
              <label className="doc-filtros__label" htmlFor="filtro-solicitacao">
                Solicitação
              </label>
              <div className="doc-filtros__lookup-wrap">
                <input
                  id="filtro-solicitacao"
                  type="search"
                  value={filtroSolicitacao}
                  onChange={(e) => setFiltroSolicitacao(e.target.value)}
                  placeholder="Ex: SOL20260001..."
                />
                <button
                  type="button"
                  className="doc-filtros__btn-lupa"
                  onClick={() => abrirBuscaAninhada('solicitacao', 'solicitacoes_aprovadas')}
                  title="Buscar Solicitação"
                  aria-label="Buscar Solicitação"
                >
                  <img src={IconeLupa} alt="Buscar" />
                </button>
              </div>
            </div>

            <div>
              <label className="doc-filtros__label" htmlFor="filtro-categoria">
                Categoria
              </label>
              <div className="doc-filtros__lookup-wrap">
                <input
                  id="filtro-categoria"
                  type="search"
                  value={filtroCategoria}
                  onChange={(e) => setFiltroCategoria(e.target.value)}
                  placeholder="Categoria..."
                />
                <button
                  type="button"
                  className="doc-filtros__btn-lupa"
                  onClick={() => abrirBuscaAninhada('categoria', 'categorias')}
                  title="Buscar Categoria"
                  aria-label="Buscar Categoria"
                >
                  <img src={IconeLupa} alt="Buscar" />
                </button>
              </div>
            </div>
          </div>

          {/* Barra de alternância de abas e feedback de seleção persistente */}
          <div className="doc-filtros__bar">
            <div className="doc-filtros__tabs">
              <button
                type="button"
                className={`doc-filtros__tab-btn${abaVisualizacao === 'todos' ? ' is-active' : ''}`}
                onClick={() => setAbaVisualizacao('todos')}
              >
                Todos ({disponiveis.length})
              </button>
              <button
                type="button"
                className={`doc-filtros__tab-btn${abaVisualizacao === 'selecionados' ? ' is-active' : ''}`}
                onClick={() => setAbaVisualizacao('selecionados')}
              >
                Selecionados ({marcados.size})
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {marcados.size > 0 && (
                <span className="doc-filtros__badge-mantidos">
                  {marcados.size} {marcados.size === 1 ? 'item mantido na seleção' : 'itens mantidos na seleção'}
                </span>
              )}
              {temFiltros && (
                <button type="button" className="doc-filtros__limpar-btn" onClick={limparFiltros}>
                  Limpar filtros
                </button>
              )}
            </div>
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
              abaVisualizacao === 'selecionados' && marcados.size === 0
                ? 'Nenhum item marcado ainda. Selecione os itens na aba "Todos".'
                : disponiveis.length === 0
                ? 'Nenhum item autorizado disponível. Os itens aparecem aqui depois que o gerente autoriza a solicitação.'
                : 'Nenhum item corresponde aos filtros selecionados.'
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
            {salvando ? 'Incluindo...' : `${rotuloConfirmar}${selecionados.length ? ` (${selecionados.length})` : ''}`}
          </button>
        </div>
      </RodapeDocumento>

      {/* Modal de busca aninhada para os filtros */}
      {lookup.aberto && (
        <LookupModal
          isOpen
          entity={lookup.entidade}
          onClose={fecharLookup}
          onSelect={handleSelectLookup}
        />
      )}
    </>
  )
}

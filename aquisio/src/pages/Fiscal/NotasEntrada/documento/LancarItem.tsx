import { useMemo, useState, type ReactNode } from 'react'
import IconeLupa from '../../../../assets/iconeLupa.svg'
import LookupModal from '../../../../components/LookupModal'
import { AvisoDocumento, RodapeDocumento } from '../../../../components/DocumentoModal'
import { moeda, numero, percentual } from '../../../../components/DocumentoModal/formatos'
import { ordensDosItens } from './ItensNota'
import { compararItens, salvarItensNota, type ContextoLancamento, type ItemNota, type ItemOrdemCandidato, type NotaDetalhe } from './notaAdapter'

interface LancarItemProps {
  nota: NotaDetalhe
  item: ItemNota
  contexto: ContextoLancamento
  marcarSujo: (sujo: boolean) => void
  onVoltar: () => void
  onLancado: (mensagem: string) => void
}

const FMT = { moeda, numero: (n: number) => numero(n), percentual }

/**
 * Lançamento de UM item da nota contra um item de ordem de compra (RF14):
 * mostra o saldo, as divergências e só confirma depois da conferência.
 */
export default function LancarItem({ nota, item, contexto, marcarSujo, onVoltar, onLancado }: LancarItemProps) {
  const [filtroOrdem, setFiltroOrdem] = useState('')
  const [filtroProduto, setFiltroProduto] = useState('')
  const [lookup, setLookup] = useState<{ aberto: boolean; entidade: string; campo: 'ordem' | 'produto' }>({
    aberto: false,
    entidade: '',
    campo: 'ordem',
  })
  const [alvoId, setAlvoId] = useState('')
  const [conferido, setConferido] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const candidatos = useMemo(() => {
    const oLower = filtroOrdem.trim().toLowerCase()
    const pLower = filtroProduto.trim().toLowerCase()
    const peso = (c: ItemOrdemCandidato) => (item.produtoId && c.produtoId === item.produtoId ? 2 : 0) + (c.ordemDaNota ? 1 : 0)
    return contexto.candidatos
      .filter((c) => c.saldo > 0)
      .filter((c) => !oLower || c.ordemCodigo.toLowerCase().includes(oLower))
      .filter((c) => !pLower || `${c.produtoCodigo} ${c.produtoNome}`.toLowerCase().includes(pLower))
      .sort((a, b) => peso(b) - peso(a))
  }, [contexto.candidatos, filtroOrdem, filtroProduto, item.produtoId])

  const alvo = contexto.candidatos.find((c) => c.id === alvoId) ?? null
  const divergencias = alvo ? compararItens(item, alvo, FMT) : []
  const acimaDoSaldo = alvo ? item.quantidade > alvo.saldo + 1e-6 : false
  const podeConfirmar = Boolean(alvo) && !acimaDoSaldo && (divergencias.length === 0 || conferido) && !salvando

  const escolher = (id: string) => {
    setAlvoId(id)
    setConferido(false)
    setErro(null)
    marcarSujo(true)
  }

  const confirmar = async () => {
    if (!alvo || !podeConfirmar) return
    setSalvando(true)
    setErro(null)
    try {
      const itens = nota.itens.map((i) =>
        // Item sem produto identificado passa a ser o produto da ordem.
        i.id === item.id ? { ...i, ocItemId: alvo.id, produtoId: i.produtoId || alvo.produtoId } : i,
      )
      await salvarItensNota(nota, itens, ordensDosItens(itens, contexto))
      marcarSujo(false)
      const faltam = itens.filter((i) => !i.ocItemId).length
      onLancado(faltam === 0 ? 'Item lançado. Todos os itens estão lançados: a nota foi lançada.' : `Item lançado. Faltam ${faltam}.`)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível lançar o item.')
    } finally {
      setSalvando(false)
    }
  }

  const diverge = new Set(divergencias.map((d) => d.chave))
  const linhas: { campo: string; nota: ReactNode; ordem: ReactNode; diferente: boolean; neutro?: string }[] = [
    {
      campo: 'Produto',
      nota: item.produtoId ? `${item.produtoCodigo} ${item.produtoNome}`.trim() : <span className="doc-falta">Não identificado</span>,
      ordem: alvo ? `${alvo.produtoCodigo} ${alvo.produtoNome}`.trim() : null,
      diferente: diverge.has('produto'),
      // Sem produto na nota não há o que comparar: o item passa a ser o da ordem.
      neutro: item.produtoId ? undefined : 'Vincula',
    },
    { campo: 'NCM', nota: item.ncm || '—', ordem: alvo ? alvo.produtoNcm || '—' : null, diferente: diverge.has('ncm') },
    {
      campo: 'Quantidade',
      nota: `${numero(item.quantidade)} ${item.unidade}`,
      ordem: alvo ? `saldo ${numero(alvo.saldo)} de ${numero(alvo.quantidade)}` : null,
      diferente: diverge.has('quantidade'),
    },
    { campo: 'Preço unitário', nota: moeda(item.precoUnitario), ordem: alvo ? moeda(alvo.precoUnitario) : null, diferente: diverge.has('preco') },
    { campo: 'IPI', nota: percentual(item.aliquotaIpi), ordem: alvo ? percentual(alvo.aliquotaIpi) : null, diferente: diverge.has('ipi') },
    { campo: 'ICMS', nota: percentual(item.aliquotaIcms), ordem: alvo ? percentual(alvo.aliquotaIcms) : null, diferente: diverge.has('icms') },
    {
      campo: 'Subtotal',
      nota: moeda(item.subtotal),
      ordem: alvo ? moeda(Math.round(alvo.precoUnitario * item.quantidade * 100) / 100) : null,
      diferente: diverge.has('preco'),
    },
  ]

  return (
    <>
      <div className="doc-lancar">
        <section className="doc-lancar__escolha" aria-labelledby="lancar-escolha">
          <h4 id="lancar-escolha">Item da ordem de compra</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '8px', marginBottom: '8px' }}>
            <div style={{ minWidth: 0 }}>
              <label className="doc-filtros__label" htmlFor="lancar-filtro-ordem">
                Ordem de Compra
              </label>
              <div className="doc-filtros__lookup-wrap">
                <input
                  id="lancar-filtro-ordem"
                  type="search"
                  value={filtroOrdem}
                  placeholder="Filtrar por OC..."
                  aria-label="Filtrar por ordem de compra"
                  onChange={(e) => setFiltroOrdem(e.target.value)}
                />
                <button
                  type="button"
                  className="doc-filtros__btn-lupa"
                  onClick={() => setLookup({ aberto: true, entidade: 'ordens', campo: 'ordem' })}
                  title="Buscar Ordem de Compra"
                  aria-label="Buscar Ordem de Compra"
                >
                  <img src={IconeLupa} alt="Buscar" />
                </button>
              </div>
            </div>

            <div style={{ minWidth: 0 }}>
              <label className="doc-filtros__label" htmlFor="lancar-filtro-produto">
                Produto
              </label>
              <div className="doc-filtros__lookup-wrap">
                <input
                  id="lancar-filtro-produto"
                  type="search"
                  value={filtroProduto}
                  placeholder="Filtrar por produto..."
                  aria-label="Filtrar por produto"
                  onChange={(e) => setFiltroProduto(e.target.value)}
                />
                <button
                  type="button"
                  className="doc-filtros__btn-lupa"
                  onClick={() => setLookup({ aberto: true, entidade: 'produtos', campo: 'produto' })}
                  title="Buscar Produto"
                  aria-label="Buscar Produto"
                >
                  <img src={IconeLupa} alt="Buscar" />
                </button>
              </div>
            </div>
          </div>

          {(filtroOrdem || filtroProduto) && (
            <div style={{ marginBottom: '8px', textAlign: 'right' }}>
              <button
                type="button"
                className="doc-filtros__limpar-btn"
                onClick={() => {
                  setFiltroOrdem('')
                  setFiltroProduto('')
                }}
              >
                Limpar filtros
              </button>
            </div>
          )}
          {candidatos.length === 0 ? (
            <div className="doc-lista__vazio">Nenhum item de ordem com saldo para {nota.fornecedorNome || 'este fornecedor'}.</div>
          ) : (
            <div className="doc-lancar__opcoes" role="radiogroup" aria-labelledby="lancar-escolha">
              {candidatos.map((c) => {
                const mesmo = Boolean(item.produtoId) && c.produtoId === item.produtoId
                return (
                  <label key={c.id} className={c.id === alvoId ? 'doc-cand is-escolhido' : 'doc-cand'}>
                    <input type="radio" name="item-ordem" className="doc-check" checked={c.id === alvoId} onChange={() => escolher(c.id)} />
                    <span className="doc-cand__texto">
                      <span className="doc-cand__ordem">
                        {c.ordemCodigo}, item {c.numeroNaOrdem}
                        {mesmo && <span className="doc-cand__marca">mesmo produto</span>}
                        {c.vinculoMatrizFilial && <span className="doc-cand__marca">matriz/filial</span>}
                      </span>
                      <span className="doc-cand__produto">{c.produtoNome}</span>
                      <span className="doc-cand__meta doc-num">
                        Saldo {numero(c.saldo)} de {numero(c.quantidade)} · {moeda(c.precoUnitario)}
                      </span>
                    </span>
                  </label>
                )
              })}
            </div>
          )}
        </section>

        <section className="doc-lancar__conferencia" aria-labelledby="lancar-conferencia">
          <h4 id="lancar-conferencia">Conferência</h4>
          <table className="doc-lado">
            <thead>
              <tr>
                <th scope="col">Campo</th>
                <th scope="col">Na nota</th>
                <th scope="col">Na ordem</th>
                <th scope="col">
                  <span className="doc-sr">Resultado</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.campo} className={alvo && l.diferente ? 'is-diferente' : undefined}>
                  <th scope="row">{l.campo}</th>
                  <td className="doc-num">{l.nota}</td>
                  <td className="doc-num">{alvo ? l.ordem : <span className="doc-lado__vazio">escolha um item</span>}</td>
                  <td className={l.neutro ? 'doc-lado__resultado is-neutro' : 'doc-lado__resultado'}>{alvo ? (l.neutro ?? (l.diferente ? 'Diferente' : 'Igual')) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {alvo &&
            (acimaDoSaldo ? (
              <AvisoDocumento tipo="erro" titulo="Acima do saldo.">
                A nota traz {numero(item.quantidade)} e o item da ordem só tem {numero(alvo.saldo)} a atender. Escolha outro item ou trate a diferença com o
                comprador.
              </AvisoDocumento>
            ) : divergencias.length === 0 ? (
              <AvisoDocumento tipo="sucesso">Item compatível com a ordem selecionada.</AvisoDocumento>
            ) : (
              <label className="doc-confere">
                <input type="checkbox" className="doc-check" checked={conferido} onChange={(e) => setConferido(e.target.checked)} />
                Conferi {divergencias.length === 1 ? 'a diferença' : `as ${divergencias.length} diferenças`} e quero lançar assim mesmo.
              </label>
            ))}
        </section>
      </div>

      {erro && (
        <AvisoDocumento tipo="erro" titulo="O item não foi lançado.">
          {erro}
        </AvisoDocumento>
      )}

      <RodapeDocumento>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-secondary" onClick={onVoltar} disabled={salvando}>
            Cancelar
          </button>
        </div>
        <button type="button" className="btn-primary" onClick={() => void confirmar()} disabled={!podeConfirmar}>
          {salvando ? 'Lançando...' : 'Confirmar lançamento'}
        </button>
      </RodapeDocumento>
      {/* Modal de busca aninhada */}
      {lookup.aberto && (
        <LookupModal
          isOpen
          entity={lookup.entidade}
          onClose={() => setLookup((prev) => ({ ...prev, aberto: false }))}
          onSelect={(_id, display, row) => {
            const data = row?.data
            if (lookup.campo === 'ordem') {
              const cod = String(data?.numero || data?.codigo || display)
              setFiltroOrdem(cod.includes(' - ') ? cod.split(' - ')[0] : cod)
            } else {
              const prod = String(data?.descricao || data?.nome || display)
              setFiltroProduto(prod.includes(' - ') ? prod.split(' - ').slice(1).join(' - ') : prod)
            }
            setLookup((prev) => ({ ...prev, aberto: false }))
          }}
        />
      )}
    </>
  )
}

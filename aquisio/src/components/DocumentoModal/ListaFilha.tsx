import { useMemo, useState, type ReactNode } from 'react'
import IconeEditar from '../../assets/iconeEditar.svg'
import IconeExcluir from '../../assets/iconeExcluir.svg'
import IconeEmail from '../../assets/iconeEmail.svg'
import IconeVisualizar from '../../assets/iconeVisualizar.svg'
import IconeAtualizar from '../../assets/iconeAtualizar.svg'
import BotaoExportar from '../BotaoExportar'
import { exportarTabelaXlsx, type ValorCelulaPlanilha } from '../../utils/exportarPlanilha'

export interface ExportarListaConfig<T> {
  nomeArquivo: string
  nomeAba?: string
  rotulo?: string
  cabecalho: string[]
  linha: (linha: T, indice: number) => ValorCelulaPlanilha[]
}

export interface ColunaLista<T> {
  chave: string
  titulo: ReactNode
  alinhar?: 'left' | 'right' | 'center'
  largura?: string
  render: (linha: T, indice: number) => ReactNode
}

export interface AcaoLinha<T> {
  rotulo: string
  icone?: string
  onClick: (linha: T) => void
  /** Esconde a ação nesta linha (ex.: "Cancelar" num item já cancelado). */
  visivel?: (linha: T) => boolean
  destrutiva?: boolean
  /** Ação que altera o documento: some quando a lista está só para leitura. */
  altera?: boolean
}

export interface AcaoLote {
  rotulo: string
  onClick: (ids: string[]) => void
  destrutiva?: boolean
}

interface ListaFilhaProps<T> {
  linhas: T[]
  obterId: (linha: T) => string
  colunas: ColunaLista<T>[]
  /** Nome curto da linha para leitores de tela ("Item 2, Notebook..."). */
  descreverLinha: (linha: T, indice: number) => string
  /** A primeira coluna vira um link que abre a linha (visualizar). */
  onAbrir?: (linha: T) => void
  acoesLinha?: AcaoLinha<T>[]
  acoesLote?: AcaoLote[]
  /** Linhas canceladas ficam escondidas por padrão, com um filtro para mostrar. */
  estaCancelada?: (linha: T) => boolean
  ferramentas?: ReactNode
  /** Quando informado, exibe o botão Exportar para baixar as linhas visíveis em .xlsx. */
  exportar?: ExportarListaConfig<T>
  vazio?: ReactNode
  /** Desliga seleção e ações de alteração (documento travado). */
  somenteLeitura?: boolean
}

function resolverIconeAcao(rotulo: string, destrutiva?: boolean, icone?: string): string {
  if (icone) return icone
  const r = rotulo.toLowerCase()
  if (r.includes('edit')) return IconeEditar
  if (r.includes('remov') || r.includes('exclui') || r.includes('cancel') || r.includes('apagar') || destrutiva) {
    return IconeExcluir
  }
  if (r.includes('email') || r.includes('reenvi') || r.includes('enviar') || r.includes('convid')) {
    return IconeEmail
  }
  if (r.includes('reativ') || r.includes('restaur')) {
    return IconeAtualizar
  }
  if (r.includes('ver') || r.includes('visualiz') || r.includes('detalh') || r.includes('identific')) {
    return IconeVisualizar
  }
  return IconeEditar
}

/**
 * Lista filha de um documento (itens, convites). É o ÚNICO lugar onde item
 * é incluído, alterado ou cancelado — a capa só mostra o resumo.
 */
export default function ListaFilha<T>({
  linhas,
  obterId,
  colunas,
  descreverLinha,
  onAbrir,
  acoesLinha = [],
  acoesLote = [],
  estaCancelada,
  ferramentas,
  exportar,
  vazio,
  somenteLeitura = false,
}: ListaFilhaProps<T>) {
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set())
  const [mostrarCancelados, setMostrarCancelados] = useState(false)

  const totalCancelados = estaCancelada ? linhas.filter(estaCancelada).length : 0
  const visiveis = useMemo(
    () => (estaCancelada && !mostrarCancelados ? linhas.filter((l) => !estaCancelada(l)) : linhas),
    [linhas, estaCancelada, mostrarCancelados],
  )

  const selecionavel = !somenteLeitura && acoesLote.length > 0
  const idsSelecionaveis = visiveis.filter((l) => !estaCancelada?.(l)).map(obterId)
  const idsMarcados = idsSelecionaveis.filter((id) => selecionados.has(id))
  const todosMarcados = idsSelecionaveis.length > 0 && idsMarcados.length === idsSelecionaveis.length

  const alternar = (id: string) =>
    setSelecionados((atual) => {
      const novo = new Set(atual)
      if (novo.has(id)) novo.delete(id)
      else novo.add(id)
      return novo
    })

  const alternarTodos = () => setSelecionados(todosMarcados ? new Set() : new Set(idsSelecionaveis))

  const podeExportar = Boolean(exportar && visiveis.length > 0)

  const handleExportar = () => {
    if (!exportar) return
    exportarTabelaXlsx(
      exportar.nomeArquivo,
      exportar.cabecalho,
      visiveis.map((linha) => exportar.linha(linha, linhas.indexOf(linha))),
      exportar.nomeAba ?? 'Dados',
    )
  }

  const ocultaFerramentasNoVazio = visiveis.length === 0 && totalCancelados === 0 && Boolean(vazio) && typeof vazio !== 'string'
  const ferramentasVisiveis = ocultaFerramentasNoVazio ? null : ferramentas

  return (
    <div className="doc-lista">
      {(ferramentasVisiveis || podeExportar || totalCancelados > 0) && (
        <div className="doc-lista__ferramentas">
          <div className="doc-lista__ferramentas-acoes">
            {ferramentasVisiveis}
            {podeExportar && <BotaoExportar onClick={handleExportar} rotulo={exportar?.rotulo} />}
          </div>
          {totalCancelados > 0 && (
            <label className="doc-lista__filtro">
              <input type="checkbox" checked={mostrarCancelados} onChange={(e) => setMostrarCancelados(e.target.checked)} />
              Mostrar cancelados ({totalCancelados})
            </label>
          )}
        </div>
      )}

      {selecionavel && idsMarcados.length > 0 && (
        <div className="doc-lista__lote" role="region" aria-label="Ações para os itens selecionados">
          <span className="doc-num">
            {idsMarcados.length} {idsMarcados.length === 1 ? 'selecionado' : 'selecionados'}
          </span>
          <div className="doc-lista__lote-acoes">
            {acoesLote.map((acao) => (
              <button
                key={acao.rotulo}
                type="button"
                className={acao.destrutiva ? 'btn-danger' : 'btn-secondary'}
                onClick={() => {
                  acao.onClick(idsMarcados)
                  setSelecionados(new Set())
                }}
              >
                {acao.rotulo}
              </button>
            ))}
            <button type="button" className="doc-lista__limpar" onClick={() => setSelecionados(new Set())}>
              Limpar seleção
            </button>
          </div>
        </div>
      )}

      {visiveis.length === 0 ? (
        <div className="doc-lista__vazio">{vazio ?? 'Nada por aqui ainda.'}</div>
      ) : (
        <div className="doc-lista__tabela" role="region" aria-label="Lista" tabIndex={0}>
          <table>
            <thead>
              <tr>
                {selecionavel && (
                  <th className="doc-lista__check">
                    <input type="checkbox" aria-label="Selecionar todos" checked={todosMarcados} onChange={alternarTodos} />
                  </th>
                )}
                {colunas.map((coluna) => (
                  <th key={coluna.chave} style={{ width: coluna.largura, textAlign: coluna.alinhar ?? 'left' }} scope="col">
                    {coluna.titulo}
                  </th>
                ))}
                {acoesLinha.length > 0 && (
                  <th className="doc-lista__acoes-col" scope="col">
                    <span className="doc-sr">Ações</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {visiveis.map((linha) => {
                // Numeração estável: o item 2 continua sendo o 2 quando o 1 está cancelado e oculto.
                const indice = linhas.indexOf(linha)
                const id = obterId(linha)
                const cancelada = estaCancelada?.(linha) ?? false
                const descricao = descreverLinha(linha, indice)
                return (
                  <tr key={id} className={cancelada ? 'is-cancelada' : selecionados.has(id) ? 'is-selecionada' : undefined}>
                    {selecionavel && (
                      <td className="doc-lista__check">
                        {!cancelada && (
                          <input
                            type="checkbox"
                            aria-label={`Selecionar ${descricao}`}
                            checked={selecionados.has(id)}
                            onChange={() => alternar(id)}
                          />
                        )}
                      </td>
                    )}
                    {colunas.map((coluna, ci) => (
                      <td key={coluna.chave} style={{ textAlign: coluna.alinhar ?? 'left' }} className={coluna.alinhar === 'right' ? 'doc-num' : undefined}>
                        {ci === 0 && onAbrir ? (
                          <button type="button" className="doc-lista__abrir" onClick={() => onAbrir(linha)} aria-label={`Abrir ${descricao}`}>
                            {coluna.render(linha, indice)}
                          </button>
                        ) : (
                          coluna.render(linha, indice)
                        )}
                      </td>
                    ))}
                    {acoesLinha.length > 0 && (
                      <td className="doc-lista__acoes-col">
                        <div className="doc-lista__acoes">
                          {acoesLinha
                            .filter((acao) => !somenteLeitura || !(acao.altera || acao.destrutiva))
                            .filter((acao) => acao.visivel?.(linha) ?? true)
                            .map((acao) => {
                              const iconeSrc = resolverIconeAcao(acao.rotulo, acao.destrutiva, acao.icone)
                              return (
                                <button
                                  key={acao.rotulo}
                                  type="button"
                                  className={`doc-lista__acao-btn${acao.destrutiva ? ' is-destrutiva' : ''}`}
                                  onClick={() => acao.onClick(linha)}
                                  title={acao.rotulo}
                                  aria-label={`${acao.rotulo}: ${descricao}`}
                                >
                                  <img src={iconeSrc} alt={acao.rotulo} />
                                </button>
                              )
                            })}
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

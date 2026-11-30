import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import GlobalLoader from '../../components/GlobalLoader'
import StatusPill from '../../components/StatusPill'
import {
  DashboardService,
  type DashboardEscopo,
  type DashboardPeriodo,
  type DashboardResumo,
} from '../../services/dashboardService'
import './style.css'

const PERIODOS: Array<{ id: DashboardPeriodo; label: string }> = [
  { id: 'hoje', label: 'Hoje' },
  { id: '7d', label: '7 dias' },
  { id: 'mes', label: 'Mês' },
  { id: 'trimestre', label: 'Trimestre' },
]

const ETAPAS_SOLICITACAO = ['Criada', 'Autorizada', 'Em Cotação', 'Ordem Emitida', 'Recebida']

function Inicio() {
  const navigate = useNavigate()

  const [periodo, setPeriodo] = useState<DashboardPeriodo>('mes')
  const [escopo, setEscopo] = useState<DashboardEscopo>('minhas')
  const [data, setData] = useState<DashboardResumo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const carregar = useCallback(
    async (silencioso = false) => {
      if (!silencioso) setLoading(true)
      setError(null)
      try {
        setData(await DashboardService.getResumo(periodo, escopo))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar o painel inicial.')
      } finally {
        if (!silencioso) setLoading(false)
      }
    },
    [periodo, escopo],
  )

  useEffect(() => {
    void carregar()
  }, [carregar])

  if (loading && !data) {
    return (
      <div className="page-container">
        <GlobalLoader variant="inline" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="page-container">
        <div className="home-error-state" role="alert">
          <p className="home-error-title">Não foi possível carregar o painel inicial</p>
          <p className="home-error-desc">{error || 'Verifique sua conexão e tente novamente.'}</p>
          <button type="button" className="home-btn-primary" onClick={() => void carregar()}>
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  const isUsuario = data.perfil === 'usuario'
  const isSuperadmin = data.perfil === 'superadmin'
  const acaoPrimaria = data.acaoPrimaria

  return (
    <div className="page-container home-page">
      <header className="home-context-header">
        <div className="home-context-header__left">
          <div className="home-context-breadcrumbs">
            <span className="home-role-badge">{data.tituloPerfil}</span>
            <span className="home-context-sep">•</span>
            <span className="home-context-tenant">{data.contexto.empresaNome}</span>
            <span className="home-context-sep">/</span>
            <span>{data.contexto.estabelecimentoNome}</span>
            {data.contexto.departamentoNome && !isSuperadmin && (
              <>
                <span className="home-context-sep">•</span>
                <span>Setor: {data.contexto.departamentoNome}</span>
              </>
            )}
          </div>
          <h1 className="home-title">Início</h1>
        </div>

        <div className="home-context-header__right">
          <div className="home-segmented-control" role="group" aria-label="Período">
            {PERIODOS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`home-segmented-btn ${periodo === p.id ? 'is-active' : ''}`}
                onClick={() => setPeriodo(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          {acaoPrimaria && (
            <div className="home-primary-actions">
              <button
                type="button"
                className="home-btn-primary"
                onClick={() => navigate(acaoPrimaria.rota)}
              >
                {acaoPrimaria.label}
              </button>
            </div>
          )}
        </div>
      </header>

      {data.atalhos && data.atalhos.length > 0 && (
        <section className="home-shortcuts-bar" aria-label="Atalhos">
          <span className="home-shortcuts-label">Atalhos:</span>
          <div className="home-shortcuts-list">
            {data.atalhos.map((a) => (
              <button key={a.label} type="button" className="home-shortcut-chip" onClick={() => navigate(a.rota)}>
                {a.label}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="home-kpi-grid" aria-label="Quantidades por status">
        {data.widgets.map((w) => {
          const zerado = w.valor === '0'
          return (
            <article
              key={w.id}
              className={`home-kpi-card ${w.rota ? 'is-clickable' : ''} is-${zerado ? 'neutral' : w.direcao === 'warning' ? 'warning' : w.direcao === 'down' ? 'error' : 'info'}`}
              onClick={() => w.rota && navigate(w.rota)}
            >
              <div className="home-kpi-card__top">
                <span className="home-kpi-card__title">{w.titulo}</span>
              </div>
              <div className="home-kpi-card__value">{w.valor}</div>
              <span className={`home-kpi-card__trend is-${zerado ? 'neutral' : (w.direcao ?? 'neutral')}`}>
                {zerado ? 'Em dia' : (w.comparativo ?? 'Ver lista')}
              </span>
              {w.detalhe && <div className="home-kpi-card__sub">{w.detalhe}</div>}
            </article>
          )
        })}
      </section>

      <div className="home-main-grid">
        <section className="home-card home-queue-card" aria-label={data.filaTitulo}>
          <div className="home-card__header">
            <div>
              <h2 className="home-card__title">{data.filaTitulo}</h2>
              <p className="home-card__subtitle">Clique em uma linha para abrir o documento na tela correspondente.</p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              {isUsuario && data.contagensEscopo && (
                <div className="home-segmented-control" role="tablist" aria-label="Escopo">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={escopo === 'minhas'}
                    className={`home-segmented-btn ${escopo === 'minhas' ? 'is-active' : ''}`}
                    onClick={() => setEscopo('minhas')}
                  >
                    Minhas ({data.contagensEscopo.minhas})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={escopo === 'setor'}
                    className={`home-segmented-btn ${escopo === 'setor' ? 'is-active' : ''}`}
                    onClick={() => setEscopo('setor')}
                  >
                    Do meu setor ({data.contagensEscopo.setor})
                  </button>
                </div>
              )}

              {data.filaVerTodosRota && (
                <button
                  type="button"
                  className="home-btn-secondary"
                  onClick={() => navigate(data.filaVerTodosRota!)}
                >
                  Ver todos →
                </button>
              )}
            </div>
          </div>

          {data.acoesImediatas.length === 0 ? (
            <div className="home-empty-state">
              <p className="home-empty-state__title">{data.filaVazia.titulo}</p>
              <p className="home-empty-state__desc">{data.filaVazia.descricao}</p>
              <button type="button" className="home-btn-secondary" onClick={() => navigate(data.filaVazia.acaoRota)}>
                {data.filaVazia.acaoLabel}
              </button>
            </div>
          ) : (
            <div className="home-table-wrapper">
              <table className="home-queue-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Operação / Contraparte</th>
                    <th className="is-num">{isUsuario ? 'Itens' : 'Itens / Valor'}</th>
                    <th className="is-num">Dias parado</th>
                    <th>Responsável</th>
                    <th>Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {data.acoesImediatas.map((item) => (
                    <tr
                      key={`${item.documentoTipo}-${item.documentoId}-${item.id}`}
                      className="home-queue-row"
                      onClick={() => navigate(item.rota)}
                    >
                      <td className="home-queue-cell-code">
                        <span className="home-doc-code">{item.codigo}</span>
                        <span className="home-doc-type">{item.tipo}</span>
                      </td>
                      <td>
                        <div className="home-doc-counterparty">{item.contraparte}</div>
                        {item.operacao && <div className="home-doc-detail">{item.operacao}</div>}
                        {isUsuario && typeof item.etapaIndice === 'number' && item.etapaIndice >= 0 && (
                          <div className="home-sol-timeline">
                            {(item.etapas ?? ETAPAS_SOLICITACAO).map((rotulo, idx) => (
                              <span
                                key={rotulo}
                                className={`home-sol-step ${idx < item.etapaIndice! ? 'is-done' : ''} ${idx === item.etapaIndice ? 'is-current' : ''}`}
                              >
                                {rotulo}
                              </span>
                            ))}
                          </div>
                        )}
                        {item.motivoCancelamento && (
                          <div className="home-cancel-reason">
                            <strong>Motivo do cancelamento:</strong> {item.motivoCancelamento}
                          </div>
                        )}
                      </td>
                      <td className="home-queue-cell-num">{item.valor}</td>
                      <td className="home-queue-cell-num">
                        <span className={`home-days-badge ${item.diasParado >= 2 ? 'is-delayed' : ''}`}>
                          {item.tempoParadoTexto}
                        </span>
                      </td>
                      <td className="home-queue-cell-resp">{item.responsavel}</td>
                      <td>
                        <StatusPill label={item.status} type={item.variant} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="home-analytics-column">
          <section className="home-card">
            <div className="home-card__header">
              <h2 className="home-card__title">{data.categoriasTitulo}</h2>
            </div>
            <div className="home-chart-list">
              {data.categorias.length === 0 ? (
                <p className="home-muted-note">Sem registros para exibir.</p>
              ) : (
                data.categorias.map((c) => (
                  <div key={c.label} className="home-bar">
                    <div className="home-bar__head">
                      <span>{c.label}</span>
                      <strong>{c.valorTexto}</strong>
                    </div>
                    <div className="home-bar__track">
                      <div className="home-bar__fill" style={{ width: `${Math.min(100, Math.max(0, c.pct))}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {data.painelSecundario && data.painelSecundario.itens.length > 0 && (
            <section className="home-card">
              <div className="home-card__header">
                <h2 className="home-card__title">{data.painelSecundario.titulo}</h2>
              </div>
              <ul className="home-mini-list">
                {data.painelSecundario.itens.map((it) => (
                  <li
                    key={it.id}
                    className={`home-mini-list__item ${it.rota ? 'is-clickable' : ''}`}
                    onClick={() => it.rota && navigate(it.rota)}
                  >
                    <div>
                      <div className="home-mini-list__label">{it.titulo}</div>
                      {it.subtitulo && <div className="home-mini-list__sub">{it.subtitulo}</div>}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      {it.metrica && <strong className="home-mini-list__val">{it.metrica}</strong>}
                      {it.badge && (
                        <div>
                          <StatusPill label={it.badge} type={it.variant ?? 'neutral'} />
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}

export default Inicio

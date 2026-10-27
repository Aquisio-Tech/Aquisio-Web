import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import GlobalLoader from '../../../components/GlobalLoader'
import PortalDevBar from '../../../components/PortalDevBar'
import { API_URL } from '../../../services/api'
import Logo from '../../../assets/iconeLogo.svg'
import Alerta from '../../../assets/iconeAlerta.svg'
import CabecalhoCotacao from './components/CabecalhoCotacao'
import DadosGeraisProposta from './components/DadosGeraisProposta'
import ItemProposta from './components/ItemProposta'
import ResumoTotaisProposta, { type ProgressoProposta } from './components/ResumoTotaisProposta'
import RevisaoEnvioModal from './components/RevisaoEnvioModal'
import {
  DEMO_CONDICOES,
  DEMO_COTACAO,
  DEMO_ITENS_EM_BRANCO,
  DEMO_ITENS_PREENCHIDOS,
  DEMO_TRANSPORTADORAS,
  TOKENS_DEMO,
  TOKENS_DEMO_ERRO,
  demoFormGeralPreenchido,
  isTokenDemo,
} from './demo'
import {
  apagarRascunho,
  aplicarRascunho,
  calcularTotais,
  diasAte,
  formGeralInicial,
  lerRascunho,
  mapearCotacaoApi,
  montarPayload,
  salvarRascunho,
  situacaoItem,
  toNumber,
  validarGerais,
  validarItem,
  type RascunhoProposta,
} from './proposta'
import type {
  CondicaoPagamentoOption,
  CotacaoInfo,
  DadosGeraisPropostaForm,
  PropostaItem,
  TransportadoraOption,
} from './types'
import './style.css'

export type { PropostaItem } from './types'

type ErroCarga = { tipo: 'invalido' | 'expirado' | 'rede'; mensagem?: string }

const ERROS: Record<ErroCarga['tipo'], { titulo: string; texto: string }> = {
  invalido: {
    titulo: 'Este link de cotação não é válido',
    texto:
      'Confira se o endereço foi copiado inteiro do e-mail. Se o comprador reenviou o convite, só o link mais recente funciona.',
  },
  expirado: {
    titulo: 'Este convite expirou',
    texto: 'A cotação foi encerrada ou o link foi substituído por um reenvio. Fale com o comprador se ainda quiser participar.',
  },
  rede: {
    titulo: 'Não foi possível carregar a cotação',
    texto: 'Verifique sua conexão e tente de novo. Se o problema continuar, avise o comprador.',
  },
}

const ESTADOS_ENCERRADOS = new Set(['expirado', 'cancelado', 'encerrado', 'revogado'])

function horaAgora(): string {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

function dataHora(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
}

/** Extrai a mensagem útil de uma resposta de erro do Laravel (422 traz `errors`). */
function mensagemDeErro(corpo: unknown, status: number): string {
  const dados = (corpo ?? {}) as { message?: string; errors?: Record<string, string[]> }
  const primeiroCampo = dados.errors ? Object.values(dados.errors)[0]?.[0] : undefined
  if (primeiroCampo) return primeiroCampo
  if (dados.message) return dados.message
  if (status === 409) return 'Esta cotação não está mais aberta para propostas.'
  if (status === 429) return 'Muitas tentativas em pouco tempo. Aguarde um minuto e tente de novo.'
  return `O servidor respondeu com erro ${status}.`
}

interface PortalCotacaoProps {
  /** Usado pelas rotas de demonstração que não têm :token na URL. */
  tokenDemo?: string
}

export default function PortalCotacao({ tokenDemo }: PortalCotacaoProps = {}) {
  const params = useParams<{ token: string }>()
  const token = params.token ?? tokenDemo ?? ''
  const demo = isTokenDemo(token)
  const navigate = useNavigate()

  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState<ErroCarga | null>(null)
  const [info, setInfo] = useState<CotacaoInfo | null>(null)
  const [condicoes, setCondicoes] = useState<CondicaoPagamentoOption[]>([])
  const [transportadoras, setTransportadoras] = useState<TransportadoraOption[]>([])
  const [itens, setItens] = useState<PropostaItem[]>([])
  const [formGeral, setFormGeral] = useState<DadosGeraisPropostaForm>(() => formGeralInicial())

  const [jaEnviada, setJaEnviada] = useState(false)
  const [bloqueado, setBloqueado] = useState(false)
  const [ultimoEnvio, setUltimoEnvio] = useState<{ versao?: number; quando: string } | null>(null)

  const [mostrarErros, setMostrarErros] = useState(false)
  const [revisaoAberta, setRevisaoAberta] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState<string | null>(null)

  const [condicaoTodos, setCondicaoTodos] = useState('')
  const [rascunhoRecuperado, setRascunhoRecuperado] = useState<RascunhoProposta | null>(null)
  const [rascunhoPendente, setRascunhoPendente] = useState<RascunhoProposta | null>(null)
  const [rascunhoSalvoEm, setRascunhoSalvoEm] = useState<string | null>(null)
  const alterado = useRef(false)

  const carregarDemo = useCallback(
    (preenchido: boolean, enviado: boolean) => {
      setInfo({ ...DEMO_COTACAO, statusConvite: enviado ? 'respondido' : 'enviado' })
      setCondicoes(DEMO_CONDICOES)
      setTransportadoras(DEMO_TRANSPORTADORAS)
      setItens(preenchido ? DEMO_ITENS_PREENCHIDOS : DEMO_ITENS_EM_BRANCO)
      setFormGeral(preenchido ? demoFormGeralPreenchido() : formGeralInicial(DEMO_COTACAO))
      setJaEnviada(enviado)
      setBloqueado(enviado)
      setUltimoEnvio(enviado ? { versao: 1, quando: new Date().toISOString() } : null)
      setMostrarErros(false)
      setErroCarga(null)
    },
    [],
  )

  const carregar = useCallback(async () => {
    alterado.current = false
    setRascunhoRecuperado(null)
    setRascunhoPendente(null)

    if (!token) {
      setErroCarga({ tipo: 'invalido' })
      setCarregando(false)
      return
    }
    if (TOKENS_DEMO_ERRO.has(token)) {
      setErroCarga({ tipo: token === 'expirado' ? 'expirado' : 'invalido' })
      setCarregando(false)
      return
    }
    if (TOKENS_DEMO.has(token)) {
      carregarDemo(token === 'respondido', token === 'respondido')
      setCarregando(false)
      return
    }

    setCarregando(true)
    setErroCarga(null)
    try {
      const resposta = await fetch(`${API_URL}/portal/cotacao/${encodeURIComponent(token)}`, {
        headers: { Accept: 'application/json' },
      })
      const corpo = await resposta.json().catch(() => ({}))

      if (resposta.status === 404) {
        setErroCarga({ tipo: 'invalido' })
        return
      }
      if (resposta.status === 410) {
        setErroCarga({ tipo: 'expirado' })
        return
      }
      if (!resposta.ok) {
        setErroCarga({ tipo: 'rede', mensagem: mensagemDeErro(corpo, resposta.status) })
        return
      }

      const mapeado = mapearCotacaoApi((corpo as { data?: Record<string, unknown> }).data ?? {})
      const respondido = mapeado.info.statusConvite === 'respondido'
      setInfo(mapeado.info)
      setCondicoes(mapeado.condicoes)
      setTransportadoras(mapeado.transportadoras)
      setItens(mapeado.itens)
      // RF12: a transportadora indicada pelo comprador já vem selecionada; o fornecedor pode trocar.
      setFormGeral(formGeralInicial(mapeado.info))
      setJaEnviada(respondido)
      setBloqueado(respondido)
      setUltimoEnvio(respondido ? { versao: mapeado.info.numeroEnvios, quando: '' } : null)

      // Rascunho salvo neste navegador: aplica direto se ainda não enviou; senão, oferece.
      // Com o convite encerrado o rascunho não serve mais para nada: apaga.
      const diasRestantes = diasAte(mapeado.info.dataEncerramento)
      const conviteFechado = ESTADOS_ENCERRADOS.has(mapeado.info.statusConvite) || (diasRestantes !== null && diasRestantes < 0)
      if (conviteFechado) await apagarRascunho(token)
      const rascunho = conviteFechado ? null : await lerRascunho(token)
      if (rascunho) {
        if (respondido) {
          setRascunhoPendente(rascunho)
        } else {
          setItens(aplicarRascunho(mapeado.itens, rascunho))
          setFormGeral(rascunho.form)
          setRascunhoRecuperado(rascunho)
        }
      }
    } catch {
      // Sem fallback para dados de demonstração: um fornecedor real nunca deve ver dados falsos.
      setErroCarga({ tipo: 'rede' })
    } finally {
      setCarregando(false)
    }
  }, [token, carregarDemo])

  useEffect(() => {
    void carregar()
  }, [carregar])

  const dias = diasAte(info?.dataEncerramento)
  const encerrada = !!info && (ESTADOS_ENCERRADOS.has(info.statusConvite) || (dias !== null && dias < 0))
  const somenteLeitura = bloqueado || encerrada

  // Autosave do rascunho (só tokens reais, só depois de alguma edição).
  useEffect(() => {
    if (demo || somenteLeitura || !alterado.current || !token) return
    const timer = window.setTimeout(() => {
      void salvarRascunho(token, { salvoEm: new Date().toISOString(), itens, form: formGeral }).then((salvo) => {
        if (salvo) setRascunhoSalvoEm(horaAgora())
      })
    }, 800)
    return () => window.clearTimeout(timer)
  }, [itens, formGeral, demo, somenteLeitura, token])

  const totais = useMemo(() => calcularTotais(itens, formGeral.formaDestaque), [itens, formGeral.formaDestaque])

  const progresso: ProgressoProposta = useMemo(() => {
    const situacoes = itens.map(situacaoItem)
    return {
      total: itens.length,
      prontos: situacoes.filter((s) => s === 'pronto').length,
      naoFornecidos: situacoes.filter((s) => s === 'nao_fornece').length,
      pendentes: situacoes.filter((s) => s === 'pendente').length,
    }
  }, [itens])

  const errosGerais = mostrarErros ? validarGerais(formGeral) : {}

  const alterarItem = (id: number, campo: keyof PropostaItem, valor: string | boolean) => {
    alterado.current = true
    setItens((atual) =>
      atual.map((item) => {
        if (item.id !== id) return item
        const novo = { ...item, [campo]: valor }
        // Voltou a fornecer: sugere a quantidade pedida se o campo estava zerado.
        if (campo === 'disponivel' && valor === true && !(toNumber(item.quantidadeDisponivel) > 0)) {
          novo.quantidadeDisponivel = String(item.quantidadeSolicitada)
        }
        return novo
      }),
    )
  }

  const alterarGerais = (atualizado: DadosGeraisPropostaForm) => {
    alterado.current = true
    setFormGeral(atualizado)
  }

  const aplicarCondicaoTodos = () => {
    if (!condicaoTodos) return
    alterado.current = true
    setItens((atual) => atual.map((item) => (item.disponivel ? { ...item, condicaoPagamentoId: condicaoTodos } : item)))
    const rotulo = condicoes.find((c) => String(c.id) === condicaoTodos)
    toast.success(`Condição "${rotulo?.descricao ?? rotulo?.codigo ?? ''}" aplicada aos itens que você vai fornecer.`)
  }

  const irParaPrimeiroProblema = (itensComErro: PropostaItem[], temErroGeral: boolean) => {
    const alvo = itensComErro.length
      ? document.getElementById(`item-proposta-${itensComErro[0].id}`)
      : temErroGeral
        ? document.getElementById('sp-gerais-title')?.closest('section')
        : null
    if (!alvo) return
    // Rola só o contêiner da página (.sp); scrollIntoView também rolaria o documento e esconderia a barra do topo.
    const container = alvo.closest<HTMLElement>('.sp')
    if (container) {
      const topo = alvo.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop
      container.scrollTo({ top: Math.max(0, topo - 72), behavior: 'smooth' })
    }
    window.setTimeout(() => alvo.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus({ preventScroll: true }), 400)
  }

  const revisar = () => {
    setMostrarErros(true)
    const itensComErro = itens.filter((item) => Object.keys(validarItem(item)).length > 0)
    const errosForm = validarGerais(formGeral)
    const temErroGeral = Object.keys(errosForm).length > 0

    if (!itens.some((i) => i.disponivel)) {
      toast.error('Marque pelo menos um item que você vai fornecer.')
      return
    }
    if (itensComErro.length || temErroGeral) {
      const partes = []
      if (itensComErro.length) partes.push(`${itensComErro.length} ${itensComErro.length === 1 ? 'item' : 'itens'}`)
      if (temErroGeral) partes.push('as condições gerais')
      toast.error(`Faltam informações em ${partes.join(' e ')}.`)
      irParaPrimeiroProblema(itensComErro, temErroGeral)
      return
    }
    setErroEnvio(null)
    setRevisaoAberta(true)
  }

  const enviar = async () => {
    if (!token) return
    setEnviando(true)
    setErroEnvio(null)

    if (demo) {
      await new Promise((r) => window.setTimeout(r, 600))
      const versao = (ultimoEnvio?.versao ?? 0) + 1
      setUltimoEnvio({ versao, quando: new Date().toISOString() })
      setJaEnviada(true)
      setBloqueado(true)
      setRevisaoAberta(false)
      setEnviando(false)
      toast.success('Proposta enviada (demonstração).')
      return
    }

    try {
      const resposta = await fetch(`${API_URL}/portal/cotacao/${encodeURIComponent(token)}/proposta`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(montarPayload(itens, formGeral)),
      })
      const corpo = (await resposta.json().catch(() => ({}))) as { message?: string; versao?: number }

      if (!resposta.ok) {
        setErroEnvio(mensagemDeErro(corpo, resposta.status))
        if (resposta.status === 409) setBloqueado(true)
        return
      }

      void apagarRascunho(token)
      setRascunhoSalvoEm(null)
      setRascunhoRecuperado(null)
      alterado.current = false
      setUltimoEnvio({ versao: corpo.versao, quando: new Date().toISOString() })
      setJaEnviada(true)
      setBloqueado(true)
      setRevisaoAberta(false)
      toast.success('Proposta enviada. O comprador já foi avisado.')
    } catch {
      setErroEnvio('Sem conexão com o servidor. Suas respostas continuam salvas neste navegador; tente de novo em instantes.')
    } finally {
      setEnviando(false)
    }
  }

  const descartarRascunho = async () => {
    await apagarRascunho(token)
    setRascunhoSalvoEm(null)
    void carregar()
  }

  const recuperarRascunhoPendente = () => {
    if (!rascunhoPendente) return
    setItens((atual) => aplicarRascunho(atual, rascunhoPendente))
    setFormGeral(rascunhoPendente.form)
    setRascunhoRecuperado(rascunhoPendente)
    setRascunhoPendente(null)
    setBloqueado(false)
  }

  const devBar = (import.meta.env.DEV || demo) && (
    <PortalDevBar
      onToggleStatus={() => {
        setJaEnviada((v) => !v)
        setBloqueado((v) => !v)
      }}
      currentStatus={jaEnviada ? 'Proposta Enviada' : 'Aguardando Resposta'}
      onFillSampleValues={() => carregarDemo(true, false)}
    />
  )

  const topo = (
    <header className="sp-top">
      <div className="sp-top__inner">
        <span className="sp-top__brand">
          <img src={Logo} alt="" className="sp-top__logo" />
          <span className="sp-top__word">AQUISIO</span>
        </span>
        <span className="sp-top__divider" aria-hidden="true" />
        <span className="sp-top__name">Portal do fornecedor</span>
        {info && <span className="sp-top__ref sp-num">{info.cotacaoNumero}</span>}
      </div>
    </header>
  )

  if (carregando) {
    return <GlobalLoader message="Carregando a cotação..." />
  }

  if (erroCarga || !info) {
    const erro = ERROS[erroCarga?.tipo ?? 'invalido']
    return (
      <div className="sp">
        {topo}
        <main className="sp-error-wrap">
          <section className="sp-error" role="alert" aria-labelledby="sp-error-title">
            <span className="sp-error__icon" aria-hidden="true">
              <img src={Alerta} alt="" />
            </span>
            <h1 id="sp-error-title">{erro.titulo}</h1>
            <p>{erro.texto}</p>
            {erroCarga?.mensagem && <p className="sp-error__detail">{erroCarga.mensagem}</p>}
            <div className="sp-error__actions">
              {erroCarga?.tipo === 'rede' && (
                <button type="button" className="sp-btn sp-btn--primary" onClick={() => void carregar()}>
                  Tentar novamente
                </button>
              )}
              {import.meta.env.DEV && (
                <button type="button" className="sp-btn sp-btn--secondary" onClick={() => navigate('/portal/cotacao/demo/preencher')}>
                  Abrir demonstração (dev)
                </button>
              )}
            </div>
          </section>
        </main>
        {devBar}
      </div>
    )
  }

  return (
    <div className="sp">
      {topo}

      <main className="sp-main">
        <CabecalhoCotacao cotacaoInfo={info} propostaEnviada={jaEnviada} encerrada={encerrada} totalItens={itens.length} />

        {encerrada && (
          <div className="sp-alert sp-alert--error" role="status">
            <strong>Cotação encerrada.</strong> Não é mais possível enviar ou alterar a proposta.
          </div>
        )}

        {!encerrada && jaEnviada && bloqueado && (
          <div className="sp-alert sp-alert--success" role="status">
            <div>
              <strong>
                Proposta enviada
                {ultimoEnvio?.versao ? ` (versão ${ultimoEnvio.versao})` : ''}
                {ultimoEnvio?.quando ? ` em ${dataHora(ultimoEnvio.quando)}` : ''}.
              </strong>{' '}
              Você pode alterá-la até {info.dataEncerramento || 'o encerramento da cotação'}; o comprador recebe sempre a versão mais recente.
            </div>
            <button type="button" className="sp-btn sp-btn--secondary sp-btn--sm" onClick={() => setBloqueado(false)}>
              Alterar proposta
            </button>
          </div>
        )}

        {rascunhoPendente && (
          <div className="sp-alert sp-alert--info" role="status">
            <div>
              Há alterações não enviadas salvas neste navegador em {dataHora(rascunhoPendente.salvoEm)}.
            </div>
            <div className="sp-alert__actions">
              <button type="button" className="sp-btn sp-btn--secondary sp-btn--sm" onClick={recuperarRascunhoPendente}>
                Recuperar alterações
              </button>
              <button type="button" className="sp-btn sp-btn--quiet sp-btn--sm" onClick={() => void descartarRascunho()}>
                Descartar
              </button>
            </div>
          </div>
        )}

        {rascunhoRecuperado && !bloqueado && (
          <div className="sp-alert sp-alert--info" role="status">
            <div>Continuamos de onde você parou: rascunho salvo neste navegador em {dataHora(rascunhoRecuperado.salvoEm)}.</div>
            <button type="button" className="sp-btn sp-btn--quiet sp-btn--sm" onClick={() => void descartarRascunho()}>
              Descartar rascunho
            </button>
          </div>
        )}

        <div className="sp-layout">
          <div className="sp-col">
            <section className="sp-items" aria-labelledby="sp-itens-title">
              <header className="sp-items__head">
                <div>
                  <h2 id="sp-itens-title">Itens</h2>
                  <p>Informe preço, quantidade, prazo e condição de pagamento de cada item. Se não tiver o produto, marque “Não tenho este item”.</p>
                </div>
                {!somenteLeitura && condicoes.length > 0 && (
                  <div className="sp-bulk">
                    <label htmlFor="sp-condicao-todos" className="sp-field__label">
                      Mesma condição para todos
                    </label>
                    <div className="sp-bulk__row">
                      <select id="sp-condicao-todos" className="sp-select" value={condicaoTodos} onChange={(e) => setCondicaoTodos(e.target.value)}>
                        <option value="">Selecione</option>
                        {condicoes.map((c) => (
                          <option key={c.id} value={String(c.id)}>
                            {c.descricao || c.codigo}
                          </option>
                        ))}
                      </select>
                      <button type="button" className="sp-btn sp-btn--secondary" onClick={aplicarCondicaoTodos} disabled={!condicaoTodos}>
                        Aplicar
                      </button>
                    </div>
                  </div>
                )}
              </header>

              <div className="sp-items__list">
                {itens.map((item, index) => (
                  <ItemProposta
                    key={item.id}
                    item={item}
                    numero={index + 1}
                    total={itens.length}
                    condicoes={condicoes}
                    formaDestaque={formGeral.formaDestaque}
                    onChange={alterarItem}
                    mostrarErros={mostrarErros}
                    bloqueado={somenteLeitura}
                  />
                ))}
              </div>
            </section>

            <DadosGeraisProposta
              formGeral={formGeral}
              onChange={alterarGerais}
              transportadoras={transportadoras}
              transportadoraRecomendadaId={info.transportadoraRecomendadaId}
              transportadoraRecomendadaNome={info.transportadoraRecomendadaNome}
              transportadoraRecomendadaCnpj={info.transportadoraRecomendadaCnpj}
              erros={errosGerais}
              bloqueado={somenteLeitura}
            />
          </div>

          <ResumoTotaisProposta
            totais={totais}
            progresso={progresso}
            formaDestaque={formGeral.formaDestaque}
            onRevisar={revisar}
            onAlterar={() => setBloqueado(false)}
            bloqueado={bloqueado}
            encerrada={encerrada}
            jaEnviada={jaEnviada}
            rascunhoSalvoEm={rascunhoSalvoEm}
          />
        </div>
      </main>


      <RevisaoEnvioModal
        isOpen={revisaoAberta}
        onClose={() => setRevisaoAberta(false)}
        onConfirmar={() => void enviar()}
        enviando={enviando}
        erroEnvio={erroEnvio}
        itens={itens}
        totais={totais}
        form={formGeral}
        dataEncerramento={info.dataEncerramento}
        jaEnviada={jaEnviada}
      />

      {devBar}
    </div>
  )
}

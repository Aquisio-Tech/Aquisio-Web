import { useState, useEffect, type FormEvent, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import Logo from '../../assets/iconeLogo.svg'
import IconeSolicitacoes from '../../assets/iconeSolicitacoes.svg'
import IconeAutorizarSol from '../../assets/iconeAutorizarSol.svg'
import IconeAutorizarOC from '../../assets/iconeAutorizarOC.svg'
import IconeCotacoes from '../../assets/iconeCotacoes.svg'
import IconeOrdensCompra from '../../assets/iconeOrdensCompra.svg'
import IconeNotas from '../../assets/iconeNotas.svg'
import IconeFornecedores from '../../assets/iconeFornecedores.svg'
import IconeBarras from '../../assets/iconeBarras.svg'
import IconeVisualizar from '../../assets/iconeVisualizar.svg'
import IconeEmpresa from '../../assets/iconeEmpresa.svg'
import IconeSenha from '../../assets/iconeSenha.svg'
import IconeLupa from '../../assets/iconeLupa.svg'
import IconeSeta from '../../assets/iconeSeta.svg'
import IconeEmail from '../../assets/iconeEmail.svg'
import IconeCondPagamento from '../../assets/iconeCondPagamento.svg'
import IconeCalendario from '../../assets/iconeCalendario.svg'
import IconeDepartamentos from '../../assets/iconeDepartamentos.svg'
import { apiRequest } from '../../services/api'
import IlustracaoDocumentos from './IlustracaoDocumentos'
import './style.css'

type IconItem = {
  icon: string
  title: string
  description: string
}

// 5 etapas lineares do ciclo de compra
const workflowSteps: IconItem[] = [
  {
    icon: IconeSolicitacoes,
    title: 'Solicitação',
    description: 'Colaboradores abrem pedidos por departamento com quantidades e justificativas claras.',
  },
  {
    icon: IconeAutorizarSol,
    title: 'Aprovação',
    description: 'O gerente do departamento responsável autoriza antes de qualquer negociação de compras começar.',
  },
  {
    icon: IconeCotacoes,
    title: 'Cotação',
    description: 'Fornecedores recebem link individual seguro por e-mail e enviam preços e prazos sem criar conta.',
  },
  {
    icon: IconeOrdensCompra,
    title: 'Ordem de Compra',
    description: 'O comprador compara propostas lado a lado e emite a ordem oficial com autorização da gerência.',
  },
  {
    icon: IconeNotas,
    title: 'Nota Fiscal',
    description: 'Importação direta do XML da NF-e com conciliação automática item a item contra a ordem de compra.',
  },
]

// Módulos e recursos corporativos centrais
const features: IconItem[] = [
  {
    icon: IconeFornecedores,
    title: 'Cadastros Centralizados',
    description: 'Fornecedores, produtos, categorias, condições de pagamento e unidades de medida unificados para todas as filiais.',
  },
  {
    icon: IconeBarras,
    title: 'Comparativo Inteligente',
    description: 'Matriz comparativa lado a lado por produto, destacando menores preços, prazos de entrega e condições comerciais.',
  },
  {
    icon: IconeVisualizar,
    title: 'Auditoria Completa',
    description: 'Histórico auditável de cada alteração com identificação do usuário, data, hora e valores anterior e atual.',
  },
  {
    icon: IconeEmpresa,
    title: 'Multiempresa e Filiais',
    description: 'Estrutura nativa para grupos empresariais, mantendo solicitações e notas segregadas por CNPJ e filial.',
  },
]

// Indicadores do painel executivo
const indicators: IconItem[] = [
  {
    icon: IconeCondPagamento,
    title: 'Economia Gerada (Saving)',
    description: 'Monitoramento da redução de custos entre o valor orçado inicial e a proposta vencedora homologada.',
  },
  {
    icon: IconeCalendario,
    title: 'Prazos de Atendimento (SLA)',
    description: 'Acompanhamento do tempo médio entre a abertura da solicitação e a emissão final da ordem de compra.',
  },
  {
    icon: IconeCotacoes,
    title: 'Cotações em Aberto',
    description: 'Visão gerencial consolidada de todas as rodadas de negociação em andamento e prazos de resposta.',
  },
  {
    icon: IconeDepartamentos,
    title: 'Gastos por Departamento',
    description: 'Controle orçamentário agregado por centro de custo, estabelecimento e categoria de produto.',
  },
]

// Comparativo comercial: Sem sistema vs Com AQUISIO
const comparisonRows = [
  {
    tema: 'Pedido de compra',
    antes: 'Chega por e-mail, mensagem de chat ou papel impresso, dependendo de cobrança manual.',
    depois: 'Vira solicitação formal numerada com rastreio de departamento, situação e aprovador.',
  },
  {
    tema: 'Cotações com fornecedores',
    antes: 'Cada fornecedor responde num formato (PDF, WhatsApp, Excel) e o comprador digita em planilha.',
    depois: 'Todos preenchem o mesmo formulário padronizado online e o comparativo sai pronto por produto.',
  },
  {
    tema: 'Aprovações e alçadas',
    antes: 'Autorizações verbais ou em conversas informais que se perdem e não geram comprovação em auditoria.',
    depois: 'Aprovação registrada no documento com identificação do usuário, data, hora e parecer.',
  },
  {
    tema: 'Entrada da nota fiscal',
    antes: 'A nota é redigitada no financeiro e conferida com o pedido impresso manualmente folha a folha.',
    depois: 'O XML traz chave, emitente, itens e tributos. O fiscal só confere divergências apontadas pelo sistema.',
  },
  {
    tema: 'Gestão multiempresa',
    antes: 'Uma planilha diferente por filial ou sistemas desconectados para cada CNPJ do grupo.',
    depois: 'Todas as empresas e filiais no mesmo ambiente unificado, com isolamento seguro de dados.',
  },
]

// Perguntas frequentes
const faqItems = [
  {
    p: 'Precisa instalar algum software nos computadores?',
    r: 'Não. O AQUISIO é 100% web e roda diretamente no navegador (Google Chrome, Microsoft Edge, Firefox). Não há instaladores locais nem atualizações manuais nas máquinas.',
  },
  {
    p: 'O fornecedor precisa criar uma conta com login e senha?',
    r: 'Não. Ao convidar o fornecedor para cotar, ele recebe por e-mail um link individual e exclusivo com validade definida. Ele acessa, preenche preços, prazos e condições comerciais e envia diretamente.',
  },
  {
    p: 'Como a nota fiscal de compra entra no sistema?',
    r: 'Diretamente através da importação do arquivo XML da NF-e emitida pelo fornecedor. O sistema extrai automaticamente chave de acesso, emitente, produtos, quantidades, valores e impostos, conciliando com a ordem.',
  },
  {
    p: 'O sistema funciona para grupos com várias empresas ou filiais?',
    r: 'Sim. O AQUISIO possui arquitetura nativa multiempresa e multiestabelecimento. Cada colaborador opera vinculado à sua unidade de trabalho, mantendo documentos devidamente segregados.',
  },
]

// Benefícios da demonstração guiada
const contactBenefits: IconItem[] = [
  {
    icon: IconeSenha,
    title: 'Fornecedor responde sem senha',
    description: 'Acesso por link individual seguro temporário, direto na tela da cotação.',
  },
  {
    icon: IconeLupa,
    title: 'Preenchimento automático',
    description: 'CNPJ e CEP preenchidos na hora — menos digitação, menos erro de cadastro.',
  },
  {
    icon: IconeAutorizarOC,
    title: 'Aprovação em dois níveis',
    description: 'O departamento autoriza a solicitação; Compras autoriza a ordem de compra.',
  },
  {
    icon: IconeEmpresa,
    title: 'Multiempresa e filiais nativo',
    description: 'Estrutura multiempresa nativa, sem precisar de sistemas separados.',
  },
]

function LandingIcon({ src, className = '' }: { src: string; className?: string }) {
  return <img src={src} alt="" aria-hidden="true" className={`landing__icon ${className}`.trim()} />
}

type EstadoEnvio =
  | { tipo: 'pronto' }
  | { tipo: 'enviando' }
  | { tipo: 'enviado'; email: string }
  | { tipo: 'erro'; mensagem: string }

function FormularioDemonstracao() {
  const [estado, setEstado] = useState<EstadoEnvio>({ tipo: 'pronto' })

  const enviar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const dados = new FormData(form)

    // Honeypot contra robôs: campo invisível que usuários reais não preenchem
    if (String(dados.get('site') ?? '').trim()) {
      return
    }

    const email = String(dados.get('email') ?? '').trim()
    setEstado({ tipo: 'enviando' })

    try {
      await apiRequest('/contato', {
        method: 'POST',
        includeTenantContext: false,
        body: JSON.stringify({
          nome: String(dados.get('nome') ?? '').trim(),
          email,
          empresa: String(dados.get('empresa') ?? '').trim(),
          mensagem: String(dados.get('mensagem') ?? '').trim() || null,
        }),
      })
      form.reset()
      setEstado({ tipo: 'enviado', email })
    } catch {
      setEstado({
        tipo: 'erro',
        mensagem: 'Não foi possível registrar seu pedido no momento. Verifique sua conexão e tente novamente.',
      })
    }
  }

  if (estado.tipo === 'enviado') {
    return (
      <div className="landing__panel landing__form-success" role="status">
        <div className="landing__icon-box landing__icon-box--success">
          <LandingIcon src={IconeAutorizarSol} className="landing__icon--success" />
        </div>
        <div>
          <h3>Solicitação registrada com sucesso!</h3>
          <p>
            Obrigado pelo contato. Em breve retornaremos pelo e-mail <strong>{estado.email}</strong> para agendar a demonstração guiada do AQUISIO.
          </p>
        </div>
        <button
          type="button"
          className="landing__btn landing__btn--secondary"
          onClick={() => setEstado({ tipo: 'pronto' })}
        >
          Enviar nova mensagem
        </button>
      </div>
    )
  }

  const enviando = estado.tipo === 'enviando'

  return (
    <form className="landing__panel landing__form" onSubmit={(e) => void enviar(e)} aria-describedby="landing-privacidade">
      <div className="landing__form-heading">
        <div>
          <h3>Agendar demonstração</h3>
          <span>Preencha seus dados corporativos</span>
        </div>
        <span className="landing__form-required">* Campos obrigatórios</span>
      </div>

      <div className="landing__form-row">
        <label className="landing__form-field">
          <span>Nome completo *</span>
          <input name="nome" type="text" autoComplete="name" required maxLength={120} placeholder="Ex: Roberto Silva" />
        </label>
        <label className="landing__form-field">
          <span>E-mail corporativo *</span>
          <input name="email" type="email" autoComplete="email" required maxLength={160} placeholder="nome@empresa.com.br" />
        </label>
      </div>

      <label className="landing__form-field">
        <span>Empresa / Razão Social *</span>
        <input name="empresa" type="text" autoComplete="organization" required maxLength={160} placeholder="Ex: Grupo Industrial Alpha S.A." />
      </label>

      <label className="landing__form-field">
        <span>
          Mensagem ou desafio atual <em>(opcional)</em>
        </span>
        <textarea
          name="mensagem"
          rows={3}
          maxLength={1000}
          placeholder="Como podemos ajudar a estruturar suas compras e cotações?"
        />
      </label>

      {/* Honeypot contra bots */}
      <label className="landing__honeypot" aria-hidden="true">
        Site
        <input name="site" type="text" tabIndex={-1} autoComplete="off" />
      </label>

      {estado.tipo === 'erro' && (
        <div className="landing__form-error" role="alert">
          {estado.mensagem}
        </div>
      )}

      <button type="submit" className="landing__btn landing__btn--primary landing__btn--lg landing__btn--block" disabled={enviando} id="landing-submit">
        <LandingIcon src={IconeEmail} className="landing__icon--inverse" />
        {enviando ? 'Enviando solicitação...' : 'Enviar solicitação'}
      </button>

      <p className="landing__form-privacy" id="landing-privacidade">
        Seus dados serão utilizados exclusivamente para agendamento da demonstração. Não enviamos spam nem compartilhamos contatos com terceiros.
      </p>
    </form>
  )
}

export default function LandingPage() {
  const rolarPara = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault()
    const container = document.querySelector('.landing')
    const el = document.getElementById(id)
    if (container && el) {
      const topo = el.offsetTop - 64
      container.scrollTo({ top: Math.max(0, topo), behavior: 'smooth' })
      window.history.pushState(null, '', `#${id}`)
    }
  }

  useEffect(() => {
    const hash = window.location.hash.replace('#', '')
    if (hash) {
      const timer = setTimeout(() => {
        const container = document.querySelector('.landing')
        const el = document.getElementById(hash)
        if (container && el) {
          const topo = el.offsetTop - 64
          container.scrollTo({ top: Math.max(0, topo), behavior: 'smooth' })
        }
      }, 60)
      return () => clearTimeout(timer)
    }
  }, [])

  return (
    <div className="landing">
      {/* TopHeader padrão integrado */}
      <header className="landing__header" aria-label="Cabeçalho institucional">
        <div className="landing__container landing__header-content">
          <a href="#solucao" className="landing__brand" aria-label="AQUISIO — topo da página" onClick={(e) => rolarPara(e, 'solucao')}>
            <img src={Logo} alt="Logo AQUISIO" className="landing__logo" />
            <span className="landing__wordmark">AQUISIO</span>
          </a>

          <nav className="landing__nav" aria-label="Navegação da página">
            <a href="#fluxo" onClick={(e) => rolarPara(e, 'fluxo')}>Como funciona</a>
            <a href="#funcionalidades" onClick={(e) => rolarPara(e, 'funcionalidades')}>Funcionalidades</a>
            <a href="#indicadores" onClick={(e) => rolarPara(e, 'indicadores')}>Indicadores</a>
            <a href="#comparativo" onClick={(e) => rolarPara(e, 'comparativo')}>Comparativo</a>
            <a href="#duvidas" onClick={(e) => rolarPara(e, 'duvidas')}>Dúvidas</a>
            <a href="#contato" onClick={(e) => rolarPara(e, 'contato')}>Contato</a>
          </nav>

          <div className="landing__header-actions">
            <Link to="/login" className="top-header__about-link" id="landing-back-login">
              Voltar ao login
            </Link>
            <a href="#contato" className="landing__btn landing__btn--primary" id="landing-btn-topo-demo" onClick={(e) => rolarPara(e, 'contato')}>
              Agendar demonstração
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="landing__hero" id="solucao" aria-labelledby="landing-hero-titulo">
          <div className="landing__container">
            <div className="landing__hero-content">
              <div className="landing__hero-text">
                <span className="landing__eyebrow">Gestão de suprimentos B2B</span>

                <h1 id="landing-hero-titulo" className="landing__hero-title">
                  Centralize todo o ciclo de compras da sua empresa em <span>um só lugar</span>
                </h1>

                <p className="landing__hero-subtitle">
                  O AQUISIO substitui planilhas, e-mails soltos e controles manuais por um fluxo único: da solicitação à nota fiscal, com aprovação departamental, cotação com fornecedores sem senha e conciliação automática por XML.
                </p>

                <div className="landing__hero-ctas">
                  <a href="#contato" className="landing__btn landing__btn--primary landing__btn--lg" id="landing-cta-demo" onClick={(e) => rolarPara(e, 'contato')}>
                    Agendar demonstração
                    <LandingIcon src={IconeSeta} className="landing__icon--arrow landing__icon--inverse" />
                  </a>
                  <a href="#fluxo" className="landing__btn landing__btn--secondary landing__btn--lg" id="landing-cta-fluxo" onClick={(e) => rolarPara(e, 'fluxo')}>
                    Conhecer o fluxo
                  </a>
                </div>

                <ul className="landing__hero-badges">
                  <li>
                    <LandingIcon src={IconeSenha} />
                    <span>Fornecedor responde sem senha</span>
                  </li>
                  <li>
                    <LandingIcon src={IconeLupa} />
                    <span>CNPJ e CEP automáticos</span>
                  </li>
                  <li>
                    <LandingIcon src={IconeVisualizar} />
                    <span>Auditoria completa de alterações</span>
                  </li>
                </ul>
              </div>

              <div className="landing__hero-visual" aria-hidden="true">
                <div className="landing__panel landing__illustration-card">
                  <IlustracaoDocumentos />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Fluxo Operacional (5 Etapas) */}
        <section className="landing__section" id="fluxo" aria-labelledby="landing-fluxo-titulo">
          <div className="landing__container">
            <header className="landing__section-header">
              <span className="landing__eyebrow">Fluxo operacional</span>
              <h2 id="landing-fluxo-titulo">Da solicitação à nota fiscal</h2>
              <p>Elimine ruídos de comunicação interna e garanta trilha de auditoria completa em todas as etapas da compra.</p>
            </header>

            <ol className="landing__steps">
              {workflowSteps.map((step, index) => (
                <li className="landing__panel landing__card" key={step.title}>
                  <div className="landing__card-header">
                    <span className="landing__card-number">{String(index + 1).padStart(2, '0')}</span>
                    <span className="landing__icon-box"><LandingIcon src={step.icon} /></span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Funcionalidades & Módulos */}
        <section className="landing__section" id="funcionalidades" aria-labelledby="landing-modulos-titulo">
          <div className="landing__container">
            <header className="landing__section-header">
              <span className="landing__eyebrow">Módulos</span>
              <h2 id="landing-modulos-titulo">Recursos essenciais para o setor de compras</h2>
              <p>Estrutura pensada para operações que exigem governança, segurança e velocidade.</p>
            </header>

            <div className="landing__grid">
              {features.map((feature, index) => (
                <article className="landing__panel landing__card" key={feature.title}>
                  <div className="landing__card-header">
                    <span className="landing__card-number">{String(index + 1).padStart(2, '0')}</span>
                    <span className="landing__icon-box"><LandingIcon src={feature.icon} /></span>
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Indicadores em Tempo Real */}
        <section className="landing__section" id="indicadores" aria-labelledby="landing-indicadores-titulo">
          <div className="landing__container">
            <header className="landing__section-header">
              <span className="landing__eyebrow">Indicadores em tempo real</span>
              <h2 id="landing-indicadores-titulo">Acompanhe o que impacta o resultado</h2>
              <p>
                Economia gerada, prazos de atendimento, cotações em aberto e despesas por departamento — consolidados no painel inicial do sistema.
              </p>
            </header>

            <div className="landing__grid">
              {indicators.map((indicator, index) => (
                <article className="landing__panel landing__card" key={indicator.title}>
                  <div className="landing__card-header">
                    <span className="landing__card-number">{String(index + 1).padStart(2, '0')}</span>
                    <span className="landing__icon-box"><LandingIcon src={indicator.icon} /></span>
                  </div>
                  <h3>{indicator.title}</h3>
                  <p>{indicator.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Comparativo: Sem Sistema vs Com AQUISIO */}
        <section className="landing__section" id="comparativo" aria-labelledby="landing-comparativo-titulo">
          <div className="landing__container">
            <header className="landing__section-header">
              <span className="landing__eyebrow">Ganhos Operacionais</span>
              <h2 id="landing-comparativo-titulo">O que deixa de depender de planilha e e-mail</h2>
              <p>Compare a rotina dependente de controles manuais com o fluxo integrado do sistema.</p>
            </header>

            <div className="landing__panel landing__table-panel">
              <table className="landing__table">
                <thead>
                  <tr>
                    <th scope="col" style={{ width: '22%' }}>Assunto</th>
                    <th scope="col" style={{ width: '39%' }}>Sem um sistema de compras</th>
                    <th scope="col" style={{ width: '39%' }} className="landing__table-th--highlight">Com o AQUISIO</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((linha) => (
                    <tr key={linha.tema}>
                      <th scope="row">{linha.tema}</th>
                      <td className="landing__table-td--before">{linha.antes}</td>
                      <td className="landing__table-td--after">
                        <span className="landing__table-check">✓</span>
                        {linha.depois}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Dúvidas Frequentes (FAQ) */}
        <section className="landing__section" id="duvidas" aria-labelledby="landing-faq-titulo">
          <div className="landing__container">
            <header className="landing__section-header">
              <span className="landing__eyebrow">Dúvidas Frequentes</span>
              <h2 id="landing-faq-titulo">Perguntas sobre implantação e operação</h2>
              <p>Tire suas dúvidas técnicas e comerciais sobre o funcionamento do AQUISIO.</p>
            </header>

            <div className="landing__panel landing__faq-panel">
              {faqItems.map((item) => (
                <details className="landing__faq-item" key={item.p}>
                  <summary>{item.p}</summary>
                  <p>{item.r}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Contato e Demonstração */}
        <section className="landing__section" id="contato" aria-labelledby="landing-demo-titulo">
          <div className="landing__container landing__contact-grid">
            <div className="landing__contact-info">
              <span className="landing__eyebrow">Apresentação e Demonstração</span>
              <h2 id="landing-demo-titulo">Conheça o AQUISIO na prática</h2>
              <p>
                Quer ver o AQUISIO funcionando com cenários da sua operação? Preencha o formulário e agendamos uma demonstração guiada do sistema.
              </p>

              <ul className="landing__benefits">
                {contactBenefits.map((benefit) => (
                  <li key={benefit.title}>
                    <span className="landing__icon-box"><LandingIcon src={benefit.icon} /></span>
                    <div>
                      <strong>{benefit.title}</strong>
                      <span>{benefit.description}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="landing__contact-form-wrapper">
              <FormularioDemonstracao />
            </div>
          </div>
        </section>
      </main>

      {/* Rodapé Padronizado */}
      <footer className="landing__footer">
        <div className="landing__container landing__footer-content">
          <div className="landing__brand">
            <img src={Logo} alt="AQUISIO Logo" className="landing__logo" />
            <span className="landing__wordmark">AQUISIO</span>
          </div>

          <span className="landing__copyright">
            © 2026 AQUISIO — Sistema Integrado de Compras e Cotações. Todos os direitos reservados.
          </span>

          <div className="landing__footer-actions">
            <Link to="/login" className="top-header__about-link">
              Voltar ao login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

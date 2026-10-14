import { useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from '../../assets/iconeLogo.svg'
import IconeSeta from '../../assets/iconeSeta.svg'
import IconeSenha from '../../assets/iconeSenha.svg'
import IconeLupa from '../../assets/iconeLupa.svg'
import IconeVisualizar from '../../assets/iconeVisualizar.svg'
import IconeHouse from '../../assets/iconeHouse.svg'
import IconeBarras from '../../assets/iconeBarras.svg'
import IconeSolicitacoes from '../../assets/iconeSolicitacoes.svg'
import IconeAutorizarSol from '../../assets/iconeAutorizarSol.svg'
import IconeAutorizarOC from '../../assets/iconeAutorizarOC.svg'
import IconeCotacoes from '../../assets/iconeCotacoes.svg'
import IconeOrdensCompra from '../../assets/iconeOrdensCompra.svg'
import IconeNotas from '../../assets/iconeNotas.svg'
import IconeFornecedores from '../../assets/iconeFornecedores.svg'
import IconeCondPagamento from '../../assets/iconeCondPagamento.svg'
import IconeCalendario from '../../assets/iconeCalendario.svg'
import IconeDepartamentos from '../../assets/iconeDepartamentos.svg'
import IconeEmpresa from '../../assets/iconeEmpresa.svg'
import IconeEmail from '../../assets/iconeEmail.svg'
import FormField from '../../components/FormField'
import './style.css'

type IconItem = {
  icon: string
  title: string
  description: string
}

const workflowSteps: IconItem[] = [
  { icon: IconeSolicitacoes, title: 'Solicitação', description: 'O time solicita os produtos que precisa, por departamento.' },
  { icon: IconeAutorizarSol, title: 'Aprovação', description: 'O gerente responsável autoriza antes de qualquer cotação começar.' },
  { icon: IconeCotacoes, title: 'Cotação', description: 'Fornecedores recebem um link individual e respondem sem precisar criar conta.' },
  { icon: IconeOrdensCompra, title: 'Ordem de Compra', description: 'Compare propostas lado a lado e gere a ordem de compra em um clique.' },
  { icon: IconeNotas, title: 'Nota Fiscal', description: 'Importe o XML da NF-e e feche o ciclo com conciliação automática.' },
]

const features: IconItem[] = [
  { icon: IconeFornecedores, title: 'Cadastros centralizados', description: 'Fornecedores, produtos, categorias, condições de pagamento e unidades de medida em um cadastro único e reutilizável.' },
  { icon: IconeAutorizarSol, title: 'Solicitações e aprovações', description: 'Fluxo de autorização por departamento, com status visível em cada etapa.' },
  { icon: IconeCotacoes, title: 'Cotações com fornecedores', description: 'Convite por link individual e temporário — o fornecedor responde sem criar conta.' },
  { icon: IconeBarras, title: 'Comparação de propostas', description: 'Tela comparativa lado a lado por preço, prazo, frete e condição de pagamento.' },
  { icon: IconeOrdensCompra, title: 'Ordens de compra', description: 'Geração automática a partir da proposta vencedora, com autorização do gestor de compras.' },
  { icon: IconeVisualizar, title: 'Auditoria completa', description: 'Histórico de cada alteração, com responsável, data e valores anterior e atual.' },
]

const indicators: IconItem[] = [
  { icon: IconeCondPagamento, title: 'Economia Gerada', description: 'Monitoramento da redução de custos entre o valor cotado e a proposta vencedora.' },
  { icon: IconeCalendario, title: 'Prazos de Atendimento', description: 'Acompanhamento do tempo médio entre a solicitação e a emissão da ordem de compra.' },
  { icon: IconeCotacoes, title: 'Cotações em Aberto', description: 'Visão gerencial consolidada de todas as rodadas de negociação em andamento.' },
  { icon: IconeDepartamentos, title: 'Gastos por Departamento', description: 'Controle orçamentário agregado por centro de custo e estabelecimento.' },
]

const contactBenefits: IconItem[] = [
  { icon: IconeSenha, title: 'Fornecedor responde sem senha', description: 'Acesso por link individual e temporário, direto na cotação.' },
  { icon: IconeLupa, title: 'Preenchimento automático', description: 'CNPJ e CEP preenchidos na hora — menos digitação, menos erro de cadastro.' },
  { icon: IconeAutorizarOC, title: 'Aprovação em dois níveis', description: 'Departamento autoriza a solicitação, Compras autoriza a ordem de compra.' },
  { icon: IconeEmpresa, title: 'Um Aquisio, várias empresas', description: 'Estrutura multiempresa nativa, sem precisar de sistemas separados.' },
]

/**
 * Renders one of the system SVG icons from `src/assets`, tinted via the shared CSS filter tokens.
 */
function LandingIcon({ src, className = '' }: { src: string; className?: string }) {
  return <img src={src} alt="" aria-hidden="true" className={`landing__icon ${className}`.trim()} />
}

export default function LandingPage() {
  const [formEnviado, setFormEnviado] = useState(false)

  return (
    <div className="landing">
      <header className="landing__header">
        <div className="landing__container landing__header-content">
          <a href="#solucao" className="landing__brand" aria-label="AQUISIO — topo da página">
            <img src={Logo} alt="" className="landing__logo" />
            <span className="landing__wordmark">AQUISIO</span>
          </a>
          <nav className="landing__nav" aria-label="Navegação da página">
            <a href="#fluxo">Como funciona</a>
            <a href="#funcionalidades">Funcionalidades</a>
            <a href="#indicadores">Indicadores</a>
            <a href="#contato">Contato</a>
          </nav>
          <Link to="/login" className="top-header__about-link" id="landing-back-login">
            <span>Voltar ao login</span>
            <img src={IconeSeta} alt="" className="top-header__about-icon" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="landing__hero" id="solucao">
          <div className="landing__container">
            <div className="landing__hero-content">
            <div className="landing__hero-text">
              <span className="landing__eyebrow">Gestão de suprimentos B2B</span>
              <h1 className="landing__hero-title">
                Centralize todo o ciclo de compras da sua empresa em <span>um só lugar</span>
              </h1>
              <p className="landing__hero-subtitle">
                O Aquisio substitui planilhas, e-mails soltos e controles manuais por um fluxo único: da solicitação à nota fiscal, com aprovação, cotação e auditoria em cada etapa.
              </p>
              <div className="landing__hero-ctas">
                <a href="#contato" className="landing__btn landing__btn--primary landing__btn--lg" id="landing-cta-demo">
                  Agendar demonstração
                  <LandingIcon src={IconeSeta} className="landing__icon--arrow landing__icon--inverse" />
                </a>
                <a href="#fluxo" className="landing__btn landing__btn--secondary landing__btn--lg" id="landing-cta-fluxo">
                  Conhecer o fluxo
                </a>
              </div>

              <ul className="landing__hero-badges">
                <li><LandingIcon src={IconeSenha} />Fornecedor responde sem senha</li>
                <li><LandingIcon src={IconeLupa} />CNPJ e CEP automáticos</li>
                <li><LandingIcon src={IconeVisualizar} />Auditoria de alterações</li>
              </ul>
            </div>

            <div className="landing__hero-visual" aria-hidden="true">
              <div className="landing__3d-placeholder">
                <img src={Logo} alt="" className="landing__3d-logo" />
                <span className="landing__3d-name">AQUISIO</span>
              </div>
            </div>
            </div>
          </div>
        </section>

        {/* Fluxo */}
        <section className="landing__section" id="fluxo">
          <div className="landing__container">
            <header className="landing__section-header">
              <span className="landing__eyebrow">Fluxo operacional</span>
              <h2>Da solicitação à nota fiscal</h2>
              <p>Elimine ruídos de comunicação interna e garanta trilha de auditoria completa em todas as etapas da compra.</p>
            </header>

            <ol className="landing__steps">
              {workflowSteps.map((step, index) => (
                <li className="landing__panel landing__step" key={step.title}>
                  <div className="landing__step-header">
                    <span className="landing__step-number">{String(index + 1).padStart(2, '0')}</span>
                    <span className="landing__icon-box"><LandingIcon src={step.icon} /></span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Funcionalidades */}
        <section className="landing__section" id="funcionalidades">
          <div className="landing__container">
            <header className="landing__section-header">
              <span className="landing__eyebrow">Módulos</span>
              <h2>Tudo o que o setor de compras precisa</h2>
            </header>

            <div className="landing__grid">
              {features.map((feature) => (
                <article className="landing__card" key={feature.title}>
                  <div className="landing__card-header">
                    <LandingIcon src={feature.icon} />
                    <h3>{feature.title}</h3>
                  </div>
                  <div className="landing__card-body">
                    <p>{feature.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Indicadores */}
        <section className="landing__section" id="indicadores">
          <div className="landing__container">
            <div className="landing__panel landing__metrics">
              <div className="landing__metrics-header">
                <div>
                  <span className="landing__eyebrow">Indicadores em tempo real</span>
                  <h2>Acompanhe o que impacta o resultado</h2>
                </div>
                <p>Economia gerada, prazos de atendimento, cotações em aberto e despesas por departamento — consolidados no painel inicial do sistema.</p>
              </div>
              <div className="landing__metrics-grid">
                {indicators.map((indicator) => (
                  <div className="landing__metric" key={indicator.title}>
                    <span className="landing__icon-box"><LandingIcon src={indicator.icon} /></span>
                    <h3>{indicator.title}</h3>
                    <p>{indicator.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Contato */}
        <section className="landing__section" id="contato">
          <div className="landing__container landing__contact-grid">
            <div className="landing__contact-info">
              <span className="landing__eyebrow">Apresentação e Demonstração</span>
              <h2>Conheça o AQUISIO na prática</h2>
              <p>Quer ver o AQUISIO funcionando com cenários da sua operação? Preencha o formulário e agendamos uma demonstração guiada do sistema.</p>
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

            <div className="landing__panel landing__form-card">
              {formEnviado ? (
                <div className="landing__form-success" role="status">
                  <span className="landing__icon-box"><LandingIcon src={IconeAutorizarSol} /></span>
                  <div>
                    <h3>Solicitação registrada com sucesso!</h3>
                    <p>Obrigado pelo contato. Em breve retornaremos pelo e-mail informado para agendar a demonstração guiada do AQUISIO.</p>
                  </div>
                  <button
                    type="button"
                    className="landing__btn landing__btn--secondary"
                    onClick={() => setFormEnviado(false)}
                  >
                    Enviar nova solicitação
                  </button>
                </div>
              ) : (
                <form
                  className="landing__form"
                  onSubmit={(event) => {
                    event.preventDefault()
                    setFormEnviado(true)
                  }}
                >
                  <div className="landing__form-heading">
                    <h3>Agendar demonstração</h3>
                    <span>Campos com * são obrigatórios</span>
                  </div>
                  <div className="landing__form-row">
                    <FormField id="landing-nome" label="Nome completo" type="text" placeholder="Ex: Roberto Silva" required />
                    <FormField id="landing-email" label="E-mail corporativo" type="email" placeholder="nome@empresa.com.br" required />
                  </div>
                  <FormField id="landing-empresa" label="Empresa / Razão social" type="text" placeholder="Ex: Grupo Industrial S.A." required />
                  <FormField id="landing-mensagem" label="Mensagem ou desafio atual" type="textarea" placeholder="Como podemos ajudar a estruturar suas compras?" />
                  <button type="submit" className="landing__btn landing__btn--primary landing__btn--lg landing__btn--block" id="landing-submit">
                    <LandingIcon src={IconeEmail} className="landing__icon--inverse" />
                    Enviar solicitação
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="landing__footer">
        <div className="landing__container landing__footer-content">
          <div className="landing__brand">
            <img src={Logo} alt="" className="landing__logo" />
            <span className="landing__wordmark">AQUISIO</span>
          </div>
          <span className="landing__copyright">© 2026 AQUISIO — Sistema Integrado de Compras e Cotações. Todos os direitos reservados.</span>
        </div>
      </footer>
    </div>
  )
}

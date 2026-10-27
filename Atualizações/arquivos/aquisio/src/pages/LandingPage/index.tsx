import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import Logo from '../../assets/iconeLogo.svg'
import IconeSolicitacoes from '../../assets/iconeSolicitacoes.svg'
import IconeAutorizarSol from '../../assets/iconeAutorizarSol.svg'
import IconeCotacoes from '../../assets/iconeCotacoes.svg'
import IconeOrdensCompra from '../../assets/iconeOrdensCompra.svg'
import IconeNotas from '../../assets/iconeNotas.svg'
import { apiRequest } from '../../services/api'
import IlustracaoDocumentos from './IlustracaoDocumentos'
import './style.css'

/*
 * Landing pública do Aquisio (rotas "/" e "/sobre"). Só para desktop.
 * Sem capturas nem imitações de telas do sistema: o fluxo aparece numa ilustração de folhas de papel.
 */

const ETAPAS = [
  {
    titulo: 'Solicitação',
    icone: IconeSolicitacoes,
    quem: 'Colaborador do departamento',
    texto: 'Pede os produtos com quantidade e justificativa. O pedido ganha número e já aparece para quem aprova.',
    resultado: 'Solicitação',
  },
  {
    titulo: 'Aprovação',
    icone: IconeAutorizarSol,
    quem: 'Gerente do departamento',
    texto: 'Autoriza ou devolve. Item sem autorização não entra em cotação nem em ordem de compra.',
    resultado: 'Solicitação autorizada',
  },
  {
    titulo: 'Cotação',
    icone: IconeCotacoes,
    quem: 'Comprador e fornecedores',
    texto: 'O comprador junta itens de várias solicitações e convida fornecedores. Cada um responde preço, prazo e condição por um link próprio.',
    resultado: 'Cotação',
  },
  {
    titulo: 'Ordem de compra',
    icone: IconeOrdensCompra,
    quem: 'Comprador e gerente de compras',
    texto: 'As propostas ficam lado a lado, item por item. A vencedora vira ordem, que o gerente de compras autoriza antes do envio.',
    resultado: 'Ordem de compra',
  },
  {
    titulo: 'Nota fiscal',
    icone: IconeNotas,
    quem: 'Fiscal ou almoxarifado',
    texto: 'Importa o XML da NF-e e lança cada item contra a ordem. Diferença de preço, quantidade ou imposto aparece antes de confirmar.',
    resultado: 'Nota lançada',
  },
]

const PAPEIS = [
  { papel: 'Solicitante', faz: 'Abre pedidos e acompanha em que etapa cada um está.' },
  { papel: 'Gerente de departamento', faz: 'Aprova ou recusa o que o time pediu.' },
  { papel: 'Comprador', faz: 'Cota, compara as propostas e emite a ordem de compra.' },
  { papel: 'Gerente de compras', faz: 'Autoriza a ordem antes de ela ir para o fornecedor.' },
  { papel: 'Fornecedor', faz: 'Responde a cotação pelo link que recebe por e-mail, sem login.' },
  { papel: 'Fiscal e almoxarifado', faz: 'Importa a nota e confere item por item com a ordem.' },
]

const ANTES_DEPOIS = [
  {
    tema: 'Pedido de compra',
    antes: 'Chega por e-mail, mensagem ou papel, e alguém precisa lembrar de cobrar.',
    depois: 'Vira uma solicitação com número, departamento e situação que todo mundo consulta.',
  },
  {
    tema: 'Cotação',
    antes: 'Cada fornecedor responde num formato, e o comprador copia os números para uma planilha.',
    depois: 'Todos respondem no mesmo formulário, e o comparativo sai pronto, por item.',
  },
  {
    tema: 'Aprovação',
    antes: 'Um "pode comprar" no chat que ninguém acha depois.',
    depois: 'Fica no documento, com quem aprovou e quando.',
  },
  {
    tema: 'Entrada da nota',
    antes: 'A nota é digitada de novo e conferida contra o pedido na mão.',
    depois: 'O XML traz chave, emitente, itens e valores. O fiscal só confere o que diverge.',
  },
  {
    tema: 'Várias empresas',
    antes: 'Uma planilha por filial, ou um sistema para cada CNPJ.',
    depois: 'Empresas e filiais no mesmo sistema, cada usuário no estabelecimento em que trabalha.',
  },
]

const PROTECOES = [
  'Cada pessoa entra com login próprio e só vê as telas que o perfil dela permite.',
  'Os dados de uma empresa não aparecem para usuários de outra.',
  'O link de cotação é individual por fornecedor e tem prazo de validade.',
  'O XML das notas fica guardado no servidor, e só usuário autorizado baixa o arquivo.',
  'Alterações em documentos e itens ficam registradas com usuário, data e valores.',
]

const PERGUNTAS = [
  {
    p: 'Precisa instalar alguma coisa?',
    r: 'Não. O Aquisio roda no navegador do computador, como Chrome, Edge ou Firefox atualizados. Não há programa para instalar nem atualizar em cada máquina.',
  },
  {
    p: 'O fornecedor precisa de cadastro ou senha?',
    r: 'Não. Ele recebe por e-mail um link só dele para cada cotação, com prazo de validade. Abre, preenche os preços e envia. Se precisar corrigir, manda uma nova versão enquanto a cotação estiver aberta.',
  },
  {
    p: 'Funciona para mais de uma empresa ou filial?',
    r: 'Sim. Cada empresa tem os seus estabelecimentos, e o usuário escolhe em qual está trabalhando. Solicitações, cotações, ordens e notas de uma não aparecem na outra.',
  },
  {
    p: 'Como a nota fiscal entra no sistema?',
    r: 'Pelo arquivo XML da NF-e. O sistema lê a chave de acesso, o emitente, os itens e os valores. Nota com chave já cadastrada é recusada.',
  },
  {
    p: 'E se a nota vier diferente da ordem de compra?',
    r: 'Ao lançar cada item, o sistema mostra o que não bate com a ordem: produto, quantidade, preço ou imposto. O fiscal decide se lança assim mesmo ou se trata a diferença com o comprador antes.',
  },
  {
    p: 'Dá para saber quem alterou um documento?',
    r: 'Dá. Solicitações, cotações, ordens, notas e os itens de cada uma têm histórico com usuário, data e o valor antes e depois da alteração.',
  },
]

type EstadoEnvio = { tipo: 'pronto' } | { tipo: 'enviando' } | { tipo: 'enviado'; email: string } | { tipo: 'erro'; mensagem: string }

function FormularioDemonstracao() {
  const [estado, setEstado] = useState<EstadoEnvio>({ tipo: 'pronto' })

  const enviar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const dados = new FormData(form)
    // Campo isca: pessoa não vê nem preenche; robô costuma preencher.
    if (String(dados.get('site') ?? '').trim()) return
    const email = String(dados.get('email') ?? '').trim()
    setEstado({ tipo: 'enviando' })
    try {
      // Endpoint a criar no backend (POST /api/contato). Até lá o envio falha e a tela diz isso.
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
      setEstado({ tipo: 'erro', mensagem: 'O pedido não foi enviado. Confira sua conexão e tente de novo em alguns minutos.' })
    }
  }

  if (estado.tipo === 'enviado') {
    return (
      <div className="lp-form lp-form--ok" role="status">
        <h3>Pedido enviado</h3>
        <p>
          Vamos responder em <strong>{estado.email}</strong> para combinar dia e horário da demonstração.
        </p>
        <button type="button" className="lp-btn lp-btn--secundario" onClick={() => setEstado({ tipo: 'pronto' })}>
          Fazer outro pedido
        </button>
      </div>
    )
  }

  const enviando = estado.tipo === 'enviando'
  return (
    <form className="lp-form" onSubmit={(e) => void enviar(e)} aria-describedby="lp-privacidade">
      <div className="lp-form__linha">
        <label className="lp-campo">
          <span>Nome</span>
          <input name="nome" type="text" autoComplete="name" required maxLength={120} />
        </label>
        <label className="lp-campo">
          <span>E-mail de trabalho</span>
          <input name="email" type="email" autoComplete="email" required maxLength={160} />
        </label>
      </div>
      <label className="lp-campo">
        <span>Empresa</span>
        <input name="empresa" type="text" autoComplete="organization" required maxLength={160} />
      </label>
      <label className="lp-campo">
        <span>
          O que você quer ver na demonstração? <em>(opcional)</em>
        </span>
        <textarea name="mensagem" rows={4} maxLength={1000} placeholder="Ex.: hoje cotamos por e-mail e queremos ver a comparação de propostas" />
      </label>
      <label className="lp-isca" aria-hidden="true">
        Site
        <input name="site" type="text" tabIndex={-1} autoComplete="off" />
      </label>

      {estado.tipo === 'erro' && (
        <p className="lp-form__erro" role="alert">
          {estado.mensagem}
        </p>
      )}

      <button type="submit" className="lp-btn lp-btn--primario" disabled={enviando}>
        {enviando ? 'Enviando...' : 'Pedir demonstração'}
      </button>
      <p className="lp-form__privacidade" id="lp-privacidade">
        Usamos nome, e-mail e empresa só para responder a este pedido. Não mandamos propaganda nem repassamos esses dados a ninguém. Para pedir a
        exclusão, basta responder à nossa mensagem.
      </p>
    </form>
  )
}

export default function LandingPage() {
  return (
    <div className="lp">
      <header className="lp-topo">
        <div className="lp-faixa lp-topo__faixa">
          <a href="#inicio" className="lp-marca" aria-label="Aquisio, voltar ao início da página">
            <img src={Logo} alt="" />
            <span>AQUISIO</span>
          </a>
          <nav className="lp-topo__nav" aria-label="Seções da página">
            <a href="#como-funciona">Como funciona</a>
            <a href="#quem-usa">Quem usa</a>
            <a href="#seguranca">Segurança</a>
            <a href="#perguntas">Perguntas</a>
          </nav>
          <div className="lp-topo__acoes">
            <Link to="/login" className="lp-btn lp-btn--secundario">
              Entrar
            </Link>
            <a href="#demonstracao" className="lp-btn lp-btn--primario">
              Pedir demonstração
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="lp-hero" id="inicio" aria-labelledby="lp-hero-titulo">
          <div className="lp-faixa lp-hero__grade">
            <div className="lp-hero__texto">
              <h1 id="lp-hero-titulo">Cada compra da empresa, do pedido à nota fiscal, num só lugar.</h1>
              <p className="lp-hero__sub">
                O Aquisio junta solicitação, aprovação, cotação com fornecedores, ordem de compra e entrada da NF-e. Roda no navegador, ninguém
                instala nada, e cada alteração fica com nome e data.
              </p>
              <div className="lp-hero__acoes">
                <a href="#demonstracao" className="lp-btn lp-btn--primario lp-btn--grande">
                  Pedir demonstração
                </a>
                <a href="#como-funciona" className="lp-btn lp-btn--secundario lp-btn--grande">
                  Ver como funciona
                </a>
              </div>
              <p className="lp-hero__nota">O fornecedor responde a cotação por link, sem criar conta.</p>
            </div>

            <figure className="lp-hero__figura">
              <IlustracaoDocumentos />
              <figcaption>Uma compra de notebooks: cada documento nasce do anterior e fica ligado a ele.</figcaption>
            </figure>
          </div>
        </section>

        <section className="lp-secao lp-secao--tinta" id="como-funciona" aria-labelledby="lp-como-titulo">
          <div className="lp-faixa">
            <div className="lp-cabeca">
              <h2 id="lp-como-titulo">Como uma compra anda no Aquisio</h2>
              <p>Cada etapa começa a partir do registro da anterior. Por isso a nota lançada fica ligada à ordem, à cotação e às solicitações que vieram antes dela.</p>
            </div>
            <ol className="lp-etapas">
              {ETAPAS.map((etapa, indice) => (
                <li key={etapa.titulo}>
                  <div className="lp-etapas__topo" aria-hidden="true">
                    <span className="lp-etapas__num">{indice + 1}</span>
                    <img src={etapa.icone} alt="" className="lp-etapas__icone" />
                  </div>
                  <h3>{etapa.titulo}</h3>
                  <p className="lp-etapas__quem">{etapa.quem}</p>
                  <p>{etapa.texto}</p>
                  <p className="lp-etapas__gera">
                    <span>Resultado:</span> {etapa.resultado}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="lp-secao" id="quem-usa" aria-labelledby="lp-quem-titulo">
          <div className="lp-faixa lp-duas">
            <div className="lp-cabeca">
              <h2 id="lp-quem-titulo">Cada pessoa cuida da sua parte</h2>
              <p>
                O que cada usuário vê e pode fazer depende do perfil dele. O fornecedor, que não tem login, só enxerga a cotação para a qual foi
                convidado.
              </p>
            </div>
            <dl className="lp-papeis">
              {PAPEIS.map((p) => (
                <div key={p.papel}>
                  <dt>{p.papel}</dt>
                  <dd>{p.faz}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="lp-secao lp-secao--linha" id="o-que-muda" aria-labelledby="lp-muda-titulo">
          <div className="lp-faixa">
            <div className="lp-cabeca">
              <h2 id="lp-muda-titulo">O que deixa de depender de planilha e e-mail</h2>
            </div>
            <table className="lp-tabela">
              <thead>
                <tr>
                  <th scope="col">Assunto</th>
                  <th scope="col">Sem um sistema de compras</th>
                  <th scope="col">Com o Aquisio</th>
                </tr>
              </thead>
              <tbody>
                {ANTES_DEPOIS.map((linha) => (
                  <tr key={linha.tema}>
                    <th scope="row">{linha.tema}</th>
                    <td>{linha.antes}</td>
                    <td>{linha.depois}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lp-secao lp-secao--tinta" id="seguranca" aria-labelledby="lp-seg-titulo">
          <div className="lp-faixa lp-duas">
            <div className="lp-cabeca">
              <h2 id="lp-seg-titulo">Dados de pessoas e fornecedores sob controle</h2>
              <p>
                O sistema guarda dados pessoais de colaboradores e de contatos dos fornecedores, como nome e e-mail. Estas são as proteções que o
                Aquisio aplica a eles, de acordo com a LGPD.
              </p>
            </div>
            <ul className="lp-protecoes">
              {PROTECOES.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lp-secao" id="perguntas" aria-labelledby="lp-perg-titulo">
          <div className="lp-faixa lp-duas">
            <div className="lp-cabeca">
              <h2 id="lp-perg-titulo">Perguntas frequentes</h2>
              <p>
                Ficou alguma dúvida que não está aqui? Escreva no pedido de demonstração e a gente responde junto.
              </p>
            </div>
            <div className="lp-perguntas">
              {PERGUNTAS.map((item) => (
                <details key={item.p}>
                  <summary>{item.p}</summary>
                  <p>{item.r}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-secao lp-secao--contato" id="demonstracao" aria-labelledby="lp-demo-titulo">
          <div className="lp-faixa lp-duas">
            <div className="lp-cabeca">
              <h2 id="lp-demo-titulo">Peça uma demonstração</h2>
              <p>
                Mostramos o fluxo inteiro, da solicitação à nota, com dados de exemplo. Respondemos pelo e-mail que você informar para combinar dia e
                horário.
              </p>
            </div>
            <FormularioDemonstracao />
          </div>
        </section>
      </main>

      <footer className="lp-rodape">
        <div className="lp-faixa lp-rodape__faixa">
          <span className="lp-marca lp-marca--pequena">
            <img src={Logo} alt="" />
            <span>AQUISIO</span>
          </span>
          <span>Sistema de compras e cotações. © 2026 Aquisio.</span>
          <Link to="/login">Entrar no sistema</Link>
        </div>
      </footer>
    </div>
  )
}

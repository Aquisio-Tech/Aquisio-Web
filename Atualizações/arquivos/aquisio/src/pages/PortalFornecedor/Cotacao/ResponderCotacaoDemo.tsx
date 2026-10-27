import PortalCotacao from './index'

/**
 * Rotas de demonstração sem :token na URL (/portal/responder-cotacao,
 * /portal/cotacao/demo/preencher, /portal/cotacao/preencher).
 * Usam a mesma tela do portal real com os dados de demonstração.
 */
export default function ResponderCotacaoDemo() {
  return <PortalCotacao tokenDemo="demo" />
}

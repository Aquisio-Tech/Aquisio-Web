import { CondicoesPagamentoService, type CondicaoPagamento } from '../../../services/apiServices'

let cache: Promise<CondicaoPagamento[]> | null = null

/** Condições de pagamento, buscadas uma vez por sessão da página (falha não fica em cache). */
export function listarCondicoes(): Promise<CondicaoPagamento[]> {
  if (!cache) {
    cache = CondicoesPagamentoService.list().catch(() => {
      cache = null
      return []
    })
  }
  return cache
}

/**
 * Valor inicial do campo de busca de condição no formato "COD - Descrição":
 * o FormField mostra o código no campo e a descrição embaixo (padrão do DESIGN.md).
 */
export function valorBuscaCondicao(lista: CondicaoPagamento[], id: unknown, rotuloReserva = ''): string {
  const condicao = lista.find((c) => String(c.id) === String(id ?? ''))
  if (!condicao) return rotuloReserva
  return condicao.codigo ? `${condicao.codigo} - ${condicao.descricao}` : condicao.descricao
}

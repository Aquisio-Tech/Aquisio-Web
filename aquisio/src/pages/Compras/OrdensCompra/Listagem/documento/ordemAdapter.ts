import {
  CotacoesService,
  FornecedoresService,
  OrdensCompraService,
  type CondicaoPagamento,
  type OrdemCompra,
} from '../../../../../services/apiServices'
import { codigoDocumento, dataISO } from '../../../../../components/DocumentoModal/formatos'
import { listarCondicoes, valorBuscaCondicao } from '../../../shared/condicoes'

/*
 * Tudo o que a tela de ordem de compra sabe sobre a API fica AQUI.
 *
 * Hoje os itens só são gravados pelo PUT da capa com a lista inteira, e a API
 * APAGA e RECRIA todos (ids novos). Por isso a tela trava a edição de itens
 * quando algum já foi atendido por nota fiscal: recriar quebraria o vínculo.
 * Quando existirem rotas de item, só `salvarItens` muda.
 */

type Raw = Record<string, unknown>

export type StatusOrdem = 'aberto' | 'autorizado' | 'enviado' | 'parcialmente_atendido' | 'concluido' | 'cancelado'
export type StatusItemOrdem = 'pendente' | 'parcial' | 'atendido' | 'cancelado'

/** Mesmos rótulos da coluna Status da listagem (viewMappers). */
export const ROTULO_STATUS_OC: Record<StatusOrdem, string> = {
  aberto: 'Aberto',
  autorizado: 'Autorizado',
  enviado: 'Enviado',
  parcialmente_atendido: 'Parcialmente atendido',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

export const TIPO_STATUS_OC: Record<StatusOrdem, 'warning' | 'info' | 'success' | 'error'> = {
  aberto: 'warning',
  autorizado: 'info',
  enviado: 'info',
  parcialmente_atendido: 'info',
  concluido: 'success',
  cancelado: 'error',
}

export const ROTULO_STATUS_ITEM: Record<StatusItemOrdem, string> = {
  pendente: 'Pendente',
  parcial: 'Parcial',
  atendido: 'Atendido',
  cancelado: 'Cancelado',
}

export interface ItemOrdem {
  /** Id na API; itens incluídos agora e ainda não gravados usam "novo-...". */
  id: string
  produtoId: number
  codigo: string
  nome: string
  quantidade: number
  precoUnitario: number
  aliquotaIcms: number
  aliquotaIpi: number
  cfop: string
  complemento: string
  condicaoId: string
  condicaoRotulo: string
  /** Valor inicial do campo de busca ("COD - Descrição"). */
  condicaoBusca: string
  prazo: number | null
  dataEntregaPrevista: string
  status: StatusItemOrdem
}

export interface OrdemDetalhe {
  id: string
  codigo: string
  status: StatusOrdem
  aceiteFornecedor: boolean | null
  cotacaoId: string
  cotacaoCodigo: string
  fornecedorId: string
  fornecedorNome: string
  compradorNome: string
  dataEmissao: string
  observacao: string
  valorFrete: number
  valorProdutos: number
  valorImpostos: number
  valorTotal: number
  itens: ItemOrdem[]
}

const texto = (v: unknown) => (v === null || v === undefined ? '' : String(v))
const num = (v: unknown) => {
  const n = Number(v ?? 0)
  return Number.isFinite(n) ? n : 0
}

/** IPI é somado ao preço; ICMS fica incluso (mesma regra do portal do fornecedor). */
export function calcularItem(item: Pick<ItemOrdem, 'quantidade' | 'precoUnitario' | 'aliquotaIpi'>) {
  const bruto = Math.round(item.quantidade * item.precoUnitario * 100) / 100
  const ipi = Math.round(bruto * (item.aliquotaIpi / 100) * 100) / 100
  return { bruto, ipi, subtotal: Math.round((bruto + ipi) * 100) / 100 }
}

export function mapearOrdem(raw: OrdemCompra, lista: CondicaoPagamento[], base?: OrdemCompra | null): OrdemDetalhe {
  const r = raw as unknown as Raw
  const b = (base ?? {}) as unknown as Raw
  const fornecedor = (r.fornecedor ?? b.fornecedor) as Raw | undefined
  const comprador = (r.comprador_responsavel ?? r.compradorResponsavel ?? b.comprador_responsavel ?? b.compradorResponsavel) as Raw | undefined
  const rotuloCondicao = (id: unknown) => {
    const c = lista.find((x) => String(x.id) === texto(id))
    return c ? c.descricao : ''
  }
  const itens: ItemOrdem[] = ((raw.itens ?? []) as Raw[]).map((i) => {
    const produto = (i.produto ?? {}) as Raw
    return {
      id: texto(i.id),
      produtoId: num(i.produto_id),
      codigo: texto(produto.codigo),
      nome: texto(produto.nome ?? i.produto_nome) || 'Produto',
      quantidade: num(i.quantidade),
      precoUnitario: num(i.preco_unitario),
      aliquotaIcms: num(i.aliquota_icms),
      aliquotaIpi: num(i.aliquota_ipi),
      cfop: texto(i.cfop),
      complemento: texto(i.complemento),
      condicaoId: texto(i.condicao_pagamento_confirmada_id),
      condicaoRotulo: rotuloCondicao(i.condicao_pagamento_confirmada_id),
      condicaoBusca: valorBuscaCondicao(lista, i.condicao_pagamento_confirmada_id),
      prazo: i.prazo_entrega === null || i.prazo_entrega === undefined ? null : num(i.prazo_entrega),
      dataEntregaPrevista: dataISO(i.data_entrega_prevista),
      status: (['pendente', 'parcial', 'atendido', 'cancelado'].includes(texto(i.status)) ? texto(i.status) : 'pendente') as StatusItemOrdem,
    }
  })
  const status = (texto(raw.status) in ROTULO_STATUS_OC ? texto(raw.status) : 'aberto') as StatusOrdem
  const rawAceite = r.aceite_fornecedor ?? b.aceite_fornecedor
  const aceiteFornecedor = rawAceite === null || rawAceite === undefined ? null : Boolean(rawAceite)
  return {
    id: String(raw.id),
    codigo: codigoDocumento('OC', raw.numero, r.data_emissao, raw.criado_em),
    status,
    aceiteFornecedor,
    cotacaoId: texto(raw.cotacao_id),
    // Preenchido em carregarOrdem (o id interno não é o número que o usuário conhece).
    cotacaoCodigo: '',
    fornecedorId: texto(raw.fornecedor_id),
    fornecedorNome: texto(fornecedor?.razao_social),
    compradorNome: texto(comprador?.nome),
    dataEmissao: dataISO(r.data_emissao ?? raw.criado_em),
    observacao: texto(raw.observacao),
    valorFrete: num(r.valor_frete),
    valorProdutos: num(r.valor_produtos),
    valorImpostos: num(r.valor_impostos),
    valorTotal: num(raw.valor_total),
    itens,
  }
}

export async function carregarOrdem(id: string, base?: OrdemCompra | null): Promise<OrdemDetalhe> {
  const [raw, lista] = await Promise.all([OrdensCompraService.getById(id), listarCondicoes()])
  const detalhe = mapearOrdem(raw, lista, base)
  // O GET da ordem não traz o fornecedor; buscamos o nome quando a listagem não o forneceu.
  if (!detalhe.fornecedorNome && detalhe.fornecedorId) {
    detalhe.fornecedorNome = await FornecedoresService.getById(detalhe.fornecedorId).then((f) => f.razao_social).catch(() => '')
  }
  // Mostra o número da cotação de origem (COT-2026-040), não o id interno.
  if (detalhe.cotacaoId) {
    detalhe.cotacaoCodigo = await CotacoesService.getById(detalhe.cotacaoId)
      .then((c) => codigoDocumento('COT', c.numero, c.data_abertura, c.criado_em))
      .catch(() => detalhe.cotacaoCodigo)
  }
  return detalhe
}

/** Motivo para itens ficarem só de leitura (null = pode editar). */
export function travaItensOrdem(ordem: OrdemDetalhe): string | null {
  if (ordem.status !== 'aberto') return `Situação da ordem: ${ROTULO_STATUS_OC[ordem.status]}. Só ordens com situação Aberto podem ser alteradas.`
  if (ordem.itens.some((i) => i.status === 'atendido' || i.status === 'parcial'))
    return 'Há itens já atendidos por nota fiscal. Com a API atual, alterar itens recria todos e desfaria esses vínculos.'
  return null
}

export interface DadosCapaOrdem {
  fornecedorId: string
  valorFrete: number
  observacao: string
}

export async function criarOrdem(dados: DadosCapaOrdem): Promise<string> {
  const criada = await OrdensCompraService.create({
    fornecedor_id: Number(dados.fornecedorId),
    valor_frete: dados.valorFrete,
    observacao: dados.observacao.trim() || null,
  })
  return String(criada.id)
}

export async function salvarCapaOrdem(id: string, dados: DadosCapaOrdem, comCotacao: boolean): Promise<void> {
  await OrdensCompraService.update(id, {
    ...(comCotacao ? {} : { fornecedor_id: Number(dados.fornecedorId) }),
    valor_frete: dados.valorFrete,
    observacao: dados.observacao.trim() || null,
  })
}

/** Grava a lista COMPLETA de itens (a API substitui todos). */
export async function salvarItensOrdem(id: string, itens: ItemOrdem[]): Promise<void> {
  await OrdensCompraService.update(id, {
    itens: itens.map((i) => ({
      produto_id: i.produtoId,
      quantidade: i.quantidade,
      preco_unitario: i.precoUnitario,
      aliquota_icms: i.aliquotaIcms,
      aliquota_ipi: i.aliquotaIpi,
      valor_impostos: calcularItem(i).ipi,
      cfop: i.cfop || null,
      complemento: i.complemento || null,
      data_entrega_prevista: i.dataEntregaPrevista || null,
      condicao_pagamento_confirmada_id: i.condicaoId ? Number(i.condicaoId) : null,
      prazo_entrega: i.prazo,
      status: i.status,
    })),
  })
}

export async function enviarOrdemAoFornecedor(id: string): Promise<void> {
  await OrdensCompraService.update(id, {
    status: 'enviado',
    data_envio: new Date().toISOString(),
  })
}

export async function registrarAceiteFornecedor(id: string, aceito: boolean): Promise<void> {
  await OrdensCompraService.update(id, {
    aceite_fornecedor: aceito,
    data_aceite_fornecedor: new Date().toISOString(),
    ...(aceito ? {} : { status: 'cancelado' }),
  })
}

export function exportarOrdemPdf(ordem: OrdemDetalhe): void {
  const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
  const ativos = ordem.itens.filter((i) => i.status !== 'cancelado')
  const totalProdutos = ativos.reduce((acc, i) => acc + calcularItem(i).bruto, 0)
  const totalIpi = ativos.reduce((acc, i) => acc + calcularItem(i).ipi, 0)
  const totalGeral = totalProdutos + totalIpi + ordem.valorFrete
  const aceiteLabel =
    ordem.aceiteFornecedor === true
      ? 'Confirmado pelo Fornecedor'
      : ordem.aceiteFornecedor === false
        ? 'Recusado pelo Fornecedor'
        : 'Pendente de Confirmação'

  const linhas = ativos
    .map(
      (i, idx) =>
        `<tr>
          <td class="doc-num">${idx + 1}</td>
          <td class="doc-num" style="font-weight:600">${i.codigo || '—'}</td>
          <td>${i.nome}${i.complemento ? `<br><small style="color:#64748b">${i.complemento}</small>` : ''}</td>
          <td>${i.condicaoRotulo || '—'}</td>
          <td class="doc-num" style="text-align:right">${i.prazo !== null ? `${i.prazo} dias` : '—'}</td>
          <td class="doc-num" style="text-align:right">${i.quantidade}</td>
          <td class="doc-num" style="text-align:right">${fmt.format(i.precoUnitario)}</td>
          <td class="doc-num" style="text-align:right">${i.aliquotaIcms}%</td>
          <td class="doc-num" style="text-align:right">${i.aliquotaIpi}%</td>
          <td class="doc-num" style="text-align:right;font-weight:600">${fmt.format(calcularItem(i).subtotal)}</td>
        </tr>`,
    )
    .join('')

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Ordem de Compra - ${ordem.codigo}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; background: #f8fafc; padding: 24px; font-size: 13px; line-height: 1.5; }
    .sheet { max-width: 920px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05); }
    .top-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; background: #ffffff; border-bottom: 1px solid #e2e8f0; }
    .brand { font-family: 'Montserrat', sans-serif; font-size: 18px; font-weight: 700; color: #1e40af; letter-spacing: 0.02em; }
    .context { font-size: 12.5px; color: #64748b; font-weight: 500; }
    .doc-cabeca { padding: 18px 24px 16px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; }
    .doc-cabeca-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
    .doc-cabeca-top h1 { font-family: 'Montserrat', sans-serif; margin: 0; font-size: 16px; font-weight: 700; color: #0f172a; }
    .status-pill { display: inline-block; font-size: 12px; font-weight: 600; color: #1e40af; background: #eff6ff; border: 1px solid #bfdbfe; padding: 2px 10px; border-radius: 999px; }
    .doc-numeros { display: grid; grid-template-columns: repeat(4, 1fr); background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
    .doc-numeros div { padding: 10px 16px; }
    .doc-numeros div + div { border-left: 1px solid #e2e8f0; }
    .doc-numeros dt { color: #64748b; font-size: 12px; font-weight: 600; }
    .doc-numeros dd { margin: 2px 0 0; color: #0f172a; font-size: 16px; font-weight: 600; font-variant-numeric: tabular-nums; }
    .doc-numeros .is-total { background: #eff6ff; }
    .doc-numeros .is-total dt, .doc-numeros .is-total dd { color: #1e40af; font-weight: 700; }
    .body { padding: 20px 24px 28px; }
    .secao-titulo { font-family: 'Montserrat', sans-serif; font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 12px; }
    .meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px 24px; margin: 0 0 18px; padding-bottom: 18px; border-bottom: 1px solid #e2e8f0; }
    .meta dt { font-size: 12px; color: #64748b; font-weight: 600; margin-bottom: 2px; }
    .meta dd { margin: 0; font-size: 13.5px; color: #0f172a; }
    .doc-num { font-variant-numeric: tabular-nums; white-space: nowrap; }
    .tabela-wrap { border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { height: 40px; padding: 0 12px; background: #f1f5f9; border-bottom: 1px solid #cbd5e1; color: #475569; font-size: 12.5px; font-weight: 700; text-align: left; white-space: nowrap; }
    td { height: 44px; padding: 6px 12px; border-bottom: 1px solid #e2e8f0; color: #0f172a; }
    tbody tr:last-child td { border-bottom: 0; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top-header">
      <span class="brand">AQUISIO</span>
      <span class="context">Compras · Ordem de Compra</span>
    </div>
    <div class="doc-cabeca">
      <div class="doc-cabeca-top">
        <h1>Ordem de Compra - ${ordem.codigo}</h1>
        <span class="status-pill">${ROTULO_STATUS_OC[ordem.status]}</span>
      </div>
      <dl class="doc-numeros">
        <div><dt>Produtos</dt><dd>${fmt.format(totalProdutos)}</dd></div>
        <div><dt>Total IPI</dt><dd>${fmt.format(totalIpi)}</dd></div>
        <div><dt>Frete</dt><dd>${fmt.format(ordem.valorFrete)}</dd></div>
        <div class="is-total"><dt>Total da ordem</dt><dd>${fmt.format(totalGeral)}</dd></div>
      </dl>
    </div>
    <div class="body">
      <h3 class="secao-titulo">Dados gerais</h3>
      <dl class="meta">
        <div><dt>Código</dt><dd class="doc-num">${ordem.codigo}</dd></div>
        <div><dt>Situação</dt><dd>${ROTULO_STATUS_OC[ordem.status]}</dd></div>
        <div><dt>Aceite do fornecedor</dt><dd>${aceiteLabel}</dd></div>
        <div><dt>Fornecedor</dt><dd>${ordem.fornecedorNome || '—'}</dd></div>
        <div><dt>Comprador responsável</dt><dd>${ordem.compradorNome || '—'}</dd></div>
        <div><dt>Cotação de origem</dt><dd class="doc-num">${ordem.cotacaoCodigo || 'Compra direta'}</dd></div>
        <div><dt>Data de emissão</dt><dd class="doc-num">${ordem.dataEmissao || '—'}</dd></div>
        <div style="grid-column: span 2;"><dt>Observações</dt><dd>${ordem.observacao || '—'}</dd></div>
      </dl>
      <h3 class="secao-titulo">Itens (${ativos.length})</h3>
      <div class="tabela-wrap">
        <table>
          <thead>
            <tr><th>#</th><th>Código</th><th>Produto</th><th>Condição</th><th style="text-align:right">Prazo</th><th style="text-align:right">Qtd.</th><th style="text-align:right">Preço unit.</th><th style="text-align:right">ICMS</th><th style="text-align:right">IPI</th><th style="text-align:right">Subtotal</th></tr>
          </thead>
          <tbody>${linhas}</tbody>
        </table>
      </div>
    </div>
  </div>
</body>
</html>`

  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${ordem.codigo.toLowerCase()}.html`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

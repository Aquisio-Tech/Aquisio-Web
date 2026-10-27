import { useState } from 'react'
import toast from 'react-hot-toast'
import Modal from '../../../../components/Modal'
import AccordionSection from '../../../../components/AccordionSection'
import type { CotacaoView as Cotacao } from '../../../../services/viewMappers'
import { CotacoesService } from '../../../../services/apiServices'
import '../../../Solicitacoes/Listagem/components/style.css'

interface ComparacaoModalProps {
  isOpen: boolean
  onClose: () => void
  cotacao: Cotacao | null
  onWinnerUpdated?: () => void
  onGerarOrdemCompra?: (cotacao: Cotacao, fornecedorId: number) => void
}

export default function ComparacaoModal({
  isOpen,
  onClose,
  cotacao,
  onWinnerUpdated,
  onGerarOrdemCompra,
}: ComparacaoModalProps) {
  const [loadingWinner, setLoadingWinner] = useState<string | null>(null)

  if (!isOpen || !cotacao) return null

  const propostas = (cotacao.propostas ?? []) as Array<Record<string, any>>

  const fornecedores = (cotacao.fornecedores ?? []).map((fornecedor: any) => {
    const fornecedorId = String(fornecedor.fornecedor_id ?? fornecedor.id)
    const propostasFornecedor = propostas.filter((p) => String(p.fornecedor_id) === fornecedorId)
    const totalGeral = propostasFornecedor.reduce((acc, p) => {
      const preco = Number(p.preco_unitario ?? 0)
      const item = (cotacao.itens ?? []).find((i: any) => String(i.id) === String(p.cotacao_item_id))
      // Vale a quantidade OFERTADA (proposta parcial) e entra o desconto do item.
      const qtd = Number(p.quantidade_disponivel ?? item?.quantidade_solicitada ?? 0)
      const sub = preco * qtd
      // ICMS já está no preço ("por dentro"); só o IPI soma quando o valor não vem pronto.
      const aliqIpi = Number(p.aliquota_ipi ?? 0)
      const imp = Number(p.valor_impostos ?? sub * (aliqIpi / 100))
      const desconto = Number(p.valor_desconto ?? 0)
      const frete = Number(p.valor_frete ?? 0)
      return acc + sub + imp - desconto + frete
    }, 0)
    const isVencedor = propostasFornecedor.some((p) => p.vencedora === 1 || p.vencedora === true)

    return {
      id: fornecedorId,
      nome: String(fornecedor.razao_social ?? fornecedor.nome_fantasia ?? 'Fornecedor sem nome'),
      status: String(fornecedor.status_convite ?? '—'),
      total: totalGeral,
      isVencedor,
      hasProposta: propostasFornecedor.length > 0,
    }
  })

  const itemsComparativos = (cotacao.itens ?? []).map((item: any, index: number) => ({
    id: String(item.id ?? index),
    produto: String(item.produto_nome ?? item.nome ?? 'Produto sem descrição'),
    qtd: Number(item.quantidade_solicitada ?? item.quantidade ?? 0),
  }))

  const moeda = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)

  const vencedorAtual = fornecedores.find((f) => f.isVencedor)

  const handleChooseWinner = async (fornecedorId: string, fornecedorNome: string) => {
    try {
      setLoadingWinner(fornecedorId)
      await CotacoesService.definirVencedor(cotacao.id, Number(fornecedorId))
      toast.success(`Fornecedor ${fornecedorNome} definido como vencedor da cotação!`)
      if (onWinnerUpdated) {
        onWinnerUpdated()
      }
    } catch (err: any) {
      toast.error(err.message || 'Erro ao definir fornecedor vencedor.')
    } finally {
      setLoadingWinner(null)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Mapa Comparativo de Propostas — ${cotacao.codigo}`}
      secondaryLabel="Fechar"
      onSecondary={onClose}
      width="1050px"
      className="solicitacao-modal"
    >
      {/* Banner de Fornecedor Vencedor e Ação de Gerar OC */}
      {vencedorAtual && (
        <div
          style={{
            marginBottom: '20px',
            padding: '16px 20px',
            background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
            border: '2px solid #86efac',
            borderRadius: '10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#166534', textTransform: 'uppercase' }}>
              ✓ Proposta Comercial Vencedora Definida
            </div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#14532d', marginTop: '2px' }}>
              {vencedorAtual.nome} — {moeda(vencedorAtual.total)}
            </div>
          </div>
          {onGerarOrdemCompra && (
            <button
              type="button"
              className="btn-primary"
              style={{
                background: '#0284c7',
                borderColor: '#0284c7',
                padding: '10px 18px',
                fontWeight: 700,
                fontSize: '13px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 6px -1px rgba(2, 132, 199, 0.25)',
              }}
              onClick={() => onGerarOrdemCompra(cotacao, Number(vencedorAtual.id))}
            >
              ⚡ Gerar Ordem de Compra
            </button>
          )}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection title="1. Comparação de Totais por Fornecedor" defaultOpen={true} badge={`${fornecedores.length} fornecedor(es)`}>
          <div style={{ paddingTop: '6px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(260px, 1fr))`, gap: '16px' }}>
              {fornecedores.length === 0 ? (
                <div style={{ color: 'var(--color-text-muted)' }}>Nenhum fornecedor convidado.</div>
              ) : (
                fornecedores.map((f) => (
                  <div
                    key={f.id}
                    style={{
                      border: f.isVencedor ? '2px solid var(--color-success, #10b981)' : '1px solid var(--color-border, #e2e8f0)',
                      borderRadius: 'var(--radius-panel, 8px)',
                      padding: '16px',
                      background: f.isVencedor ? 'var(--color-success-surface, #f0fdf4)' : 'var(--color-surface, #fff)',
                      boxShadow: 'var(--shadow-panel, 0 1px 3px rgba(0,0,0,0.05))',
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      {f.isVencedor && (
                        <span
                          style={{
                            position: 'absolute',
                            top: '12px',
                            right: '12px',
                            background: 'var(--color-success, #10b981)',
                            color: '#fff',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '12px',
                            textTransform: 'uppercase',
                          }}
                        >
                          Vencedora
                        </span>
                      )}
                      <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--color-text, #1e293b)', paddingRight: f.isVencedor ? '80px' : 0 }}>
                        {f.nome}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--color-text-muted, #64748b)', marginTop: '4px' }}>
                        Status: <strong>{f.status.toUpperCase()}</strong>
                      </div>
                      <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--color-border, #e2e8f0)' }}>
                        <span style={{ fontSize: '12px', color: 'var(--color-text-muted, #64748b)' }}>Valor Total da Proposta:</span>
                        <div style={{ fontSize: '18px', fontWeight: 800, color: f.isVencedor ? 'var(--color-success-text, #047857)' : 'var(--color-primary, #1e293b)' }}>
                          {f.hasProposta ? moeda(f.total) : 'Sem proposta'}
                        </div>
                      </div>
                    </div>

                    {/* Ações de Escolha do Vencedor e Geração de OC */}
                    <div style={{ marginTop: '14px', paddingTop: '10px', borderTop: '1px solid var(--color-border, #e2e8f0)' }}>
                      {f.isVencedor ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ fontSize: '12px', color: 'var(--color-success-text, #047857)', fontWeight: 700 }}>
                            ✓ Vencedor Selecionado
                          </div>
                          {onGerarOrdemCompra && (
                            <button
                              type="button"
                              className="btn-primary"
                              style={{ fontSize: '12px', padding: '6px 12px', background: '#0284c7', borderColor: '#0284c7', width: '100%' }}
                              onClick={() => onGerarOrdemCompra(cotacao, Number(f.id))}
                            >
                              ⚡ Gerar Ordem de Compra
                            </button>
                          )}
                        </div>
                      ) : f.hasProposta ? (
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{
                            width: '100%',
                            fontSize: '12px',
                            padding: '6px 12px',
                            fontWeight: 700,
                            color: 'var(--color-primary, #0ea5e9)',
                            borderColor: 'var(--color-primary, #0ea5e9)',
                          }}
                          onClick={() => handleChooseWinner(f.id, f.nome)}
                          disabled={loadingWinner === f.id}
                        >
                          {loadingWinner === f.id ? 'Definindo Vencedor...' : 'Escolher como Vencedor'}
                        </button>
                      ) : (
                        <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontStyle: 'italic' }}>
                          Aguardando envio de proposta
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </AccordionSection>

        <AccordionSection title="2. Detalhamento por Item da Cotação" defaultOpen={true} badge={`${itemsComparativos.length} item(ns)`}>
          <div style={{ paddingTop: '6px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', fontSize: '13px' }}>
              <thead style={{ background: 'var(--color-surface-hover, #f8fafc)', borderBottom: '2px solid var(--color-border, #e2e8f0)' }}>
                <tr>
                  <th style={{ padding: '12px', textAlign: 'left', color: 'var(--color-text-heading, #475569)', fontWeight: 700 }}>
                    Produto / Qtd
                  </th>
                  {fornecedores.map((f) => (
                    <th key={f.id} style={{ padding: '12px', color: 'var(--color-text-heading, #475569)', fontWeight: 700 }}>
                      {f.nome}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {itemsComparativos.length === 0 ? (
                  <tr>
                    <td colSpan={fornecedores.length + 1} style={{ padding: '24px', color: 'var(--color-text-muted)' }}>
                      Nenhum item encontrado.
                    </td>
                  </tr>
                ) : (
                  itemsComparativos.map((item) => (
                    <tr key={item.id} style={{ borderBottom: '1px solid var(--color-border, #e2e8f0)' }}>
                      <td style={{ padding: '12px', textAlign: 'left' }}>
                        <div style={{ fontWeight: 600, color: 'var(--color-text)' }}>{item.produto}</div>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Quantidade: <strong>{item.qtd}</strong></div>
                      </td>
                      {fornecedores.map((f) => {
                        const prop = propostas.find(
                          (p) => String(p.fornecedor_id) === String(f.id) && String(p.cotacao_item_id) === String(item.id)
                        )

                        if (!prop || prop.preco_unitario === null) {
                          return (
                            <td key={f.id} style={{ padding: '12px', color: 'var(--color-text-muted)' }}>
                              <span style={{ fontStyle: 'italic', fontSize: '12px' }}>Não cotado</span>
                            </td>
                          )
                        }

                        const unitario = Number(prop.preco_unitario)
                        const qtdOfertada = Number(prop.quantidade_disponivel ?? item.qtd)
                        const subtotal = unitario * qtdOfertada
                        const isWin = prop.vencedora === 1 || prop.vencedora === true

                        return (
                          <td
                            key={f.id}
                            style={{
                              padding: '12px',
                              background: isWin ? 'rgba(16, 185, 129, 0.08)' : 'transparent',
                            }}
                          >
                            <div style={{ fontWeight: 700, color: isWin ? 'var(--color-success-text, #047857)' : 'var(--color-text)' }}>
                              {moeda(unitario)} / un
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                              Subtotal: {moeda(subtotal)}
                              {qtdOfertada !== item.qtd && ` (oferta ${qtdOfertada} de ${item.qtd})`}
                            </div>
                            {prop.valor_impostos > 0 && (
                              <div style={{ fontSize: '11px', color: '#b45309' }}>
                                Impostos: {moeda(Number(prop.valor_impostos))}
                              </div>
                            )}
                            {prop.valor_frete > 0 && (
                              <div style={{ fontSize: '11px', color: '#0369a1' }}>
                                Frete: {moeda(Number(prop.valor_frete))}
                              </div>
                            )}
                            {prop.prazo_entrega !== null && (
                              <div style={{ fontSize: '11px', color: 'var(--color-primary-text, #2563eb)', marginTop: '2px' }}>
                                Prazo: {prop.prazo_entrega} dias
                              </div>
                            )}
                            {isWin && (
                              <div style={{ marginTop: '4px' }}>
                                <span style={{ fontSize: '10px', background: 'var(--color-success, #10b981)', color: '#fff', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                                  Melhor Oferta
                                </span>
                              </div>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </AccordionSection>
      </div>
    </Modal>
  )
}

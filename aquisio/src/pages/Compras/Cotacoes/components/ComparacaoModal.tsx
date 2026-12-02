import { useState } from 'react'
import toast from 'react-hot-toast'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import Modal from '../../../../components/Modal'
import AccordionSection from '../../../../components/AccordionSection'
import StatusPill from '../../../../components/StatusPill'
import IconeBarras from '../../../../assets/iconeBarras.svg'
import IconeOrdensCompra from '../../../../assets/iconeOrdensCompra.svg'
import BotaoExportar from '../../../../components/BotaoExportar'
import type { CotacaoView as Cotacao } from '../../../../services/viewMappers'
import { CotacoesService } from '../../../../services/apiServices'
import { baixarXlsx } from '../../../../utils/exportarPlanilha'
import '../../../Solicitacoes/Listagem/components/style.css'

interface ComparacaoModalProps {
  isOpen: boolean
  onClose: () => void
  cotacao: Cotacao | null
  onWinnerUpdated?: () => void
  onGerarOrdemCompra?: (cotacao: Cotacao, fornecedorId: number) => void | Promise<void>
}

export default function ComparacaoModal({
  isOpen,
  onClose,
  cotacao,
  onWinnerUpdated,
  onGerarOrdemCompra,
}: ComparacaoModalProps) {
  const [loadingWinner, setLoadingWinner] = useState<string | null>(null)
  const [confirmacao, setConfirmacao] = useState<null | {
    tipo: 'vencedor' | 'gerar_oc'
    fornecedorId: string
    fornecedorNome: string
    total: number
  }>(null)
  const [confirmLoading, setConfirmLoading] = useState(false)

  if (!isOpen || !cotacao) return null

  const propostas = (cotacao.propostas ?? []) as Array<Record<string, any>>

  const fornecedores = (cotacao.fornecedores ?? []).map((fornecedor: any) => {
    const fornecedorId = String(fornecedor.fornecedor_id ?? fornecedor.id)
    const propostasFornecedor = propostas.filter((p) => String(p.fornecedor_id) === fornecedorId)
    const totalGeral = propostasFornecedor.reduce((acc, p) => {
      const preco = Number(p.preco_unitario ?? 0)
      const item = (cotacao.itens ?? []).find((i: any) => String(i.id) === String(p.cotacao_item_id))
      const qtd = Number(p.quantidade_disponivel ?? item?.quantidade_solicitada ?? 0)
      const sub = preco * qtd
      const aliqIpi = Number(p.aliquota_ipi ?? 0)
      const imp = Number(p.valor_impostos ?? sub * (aliqIpi / 100))
      const desconto = Number(p.valor_desconto ?? 0)
      const frete = Number(p.valor_frete ?? 0)
      const taxas = Number(p.taxas_adicionais ?? 0)
      return acc + sub + imp - desconto + frete + taxas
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

  const handleExportarComparativo = () => {
    baixarXlsx(`${cotacao.codigo.toLowerCase()}-comparativo.xlsx`, [
      {
        nome: 'Resumo Fornecedores',
        cabecalho: ['Fornecedor', 'Status Convite', 'Proposta Enviada', 'Valor Total', 'Vencedor'],
        linhas: fornecedores.map((f) => [
          f.nome,
          f.status.toUpperCase(),
          f.hasProposta ? 'Sim' : 'Não',
          f.hasProposta ? moeda(f.total) : 'Sem proposta',
          f.isVencedor ? 'Sim' : 'Não',
        ]),
      },
      {
        nome: 'Detalhamento Itens',
        cabecalho: [
          'Produto',
          'Qtd. Solicitada',
          ...fornecedores.flatMap((f) => [
            `${f.nome} - Preço Unit.`,
            `${f.nome} - Subtotal`,
            `${f.nome} - Prazo (dias)`,
          ]),
        ],
        linhas: itemsComparativos.map((item) => [
          item.produto,
          item.qtd,
          ...fornecedores.flatMap((f) => {
            const prop = propostas.find(
              (p) => String(p.fornecedor_id) === String(f.id) && String(p.cotacao_item_id) === String(item.id),
            )
            if (!prop || prop.preco_unitario === null || prop.preco_unitario === undefined) {
              return ['Não cotado', '—', '—']
            }
            const unitario = Number(prop.preco_unitario)
            const qtdOfertada = Number(prop.quantidade_disponivel ?? item.qtd)
            return [
              moeda(unitario),
              moeda(unitario * qtdOfertada),
              prop.prazo_entrega !== null && prop.prazo_entrega !== undefined ? Number(prop.prazo_entrega) : '—',
            ]
          }),
        ]),
      },
    ])
  }

  const executarConfirmacao = async () => {
    if (!confirmacao) return
    setConfirmLoading(true)
    if (confirmacao.tipo === 'vencedor') {
      try {
        setLoadingWinner(confirmacao.fornecedorId)
        await CotacoesService.definirVencedor(cotacao.id, Number(confirmacao.fornecedorId))
        toast.success(`Fornecedor ${confirmacao.fornecedorNome} definido como vencedor da cotação.`)
        setConfirmacao(null)
        if (onWinnerUpdated) {
          onWinnerUpdated()
        }
      } catch (err: any) {
        toast.error(err.message || 'Erro ao definir fornecedor vencedor.')
      } finally {
        setLoadingWinner(null)
        setConfirmLoading(false)
      }
      return
    }

    try {
      await onGerarOrdemCompra?.(cotacao, Number(confirmacao.fornecedorId))
      setConfirmacao(null)
    } finally {
      setConfirmLoading(false)
    }
  }

  return (
    <>
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={IconeBarras}
      title={`Mapa Comparativo de Propostas — ${cotacao.codigo}`}
      width="1050px"
      className="solicitacao-modal"
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '8px', flexWrap: 'wrap' }}>
          <BotaoExportar rotulo="Exportar Planilha" onClick={handleExportarComparativo} />
          <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={onClose}>
            Fechar
          </button>
        </div>
      }
    >
      {/* Resumo de Proposta Vencedora e Ação de Gerar OC */}
      {vencedorAtual && (
        <div
          style={{
            marginBottom: '20px',
            padding: '14px 18px',
            background: 'var(--color-success-surface, #f0fdf4)',
            border: '1px solid var(--color-success-border, #bbf7d0)',
            borderRadius: 'var(--radius-panel, 6px)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <StatusPill label="Vencedor Definido" type="success" />
            </div>
            <div
              style={{
                fontSize: '16px',
                fontWeight: 700,
                color: 'var(--color-success-text, #15803d)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {vencedorAtual.nome} — {moeda(vencedorAtual.total)}
            </div>
          </div>
          {onGerarOrdemCompra && (
            <button
              type="button"
              className="btn-primary"
              style={{
                padding: '8px 16px',
                fontWeight: 600,
                fontSize: '13px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
              onClick={() =>
                setConfirmacao({
                  tipo: 'gerar_oc',
                  fornecedorId: vencedorAtual.id,
                  fornecedorNome: vencedorAtual.nome,
                  total: vencedorAtual.total,
                })
              }
            >
              <img
                src={IconeOrdensCompra}
                alt=""
                aria-hidden
                style={{ width: 14, height: 14, filter: 'brightness(0) invert(1)' }}
              />
              Gerar Ordem de Compra
            </button>
          )}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <AccordionSection
          title="1. Comparação de Totais por Fornecedor"
          defaultOpen={true}
          badge={`${fornecedores.length} fornecedor(es)`}
        >
          <div style={{ paddingTop: '6px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(260px, 1fr))`, gap: '16px' }}>
              {fornecedores.length === 0 ? (
                <div style={{ color: 'var(--color-text-muted)' }}>Nenhum fornecedor convidado.</div>
              ) : (
                fornecedores.map((f) => (
                  <div
                    key={f.id}
                    style={{
                      border: f.isVencedor
                        ? '1px solid var(--color-success-border, #bbf7d0)'
                        : '1px solid var(--color-border, #e2e8f0)',
                      borderRadius: 'var(--radius-panel, 6px)',
                      padding: '16px',
                      background: f.isVencedor
                        ? 'var(--color-success-surface, #f0fdf4)'
                        : 'var(--color-surface, #fff)',
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      {f.isVencedor && (
                        <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                          <StatusPill label="Vencedor" type="success" />
                        </div>
                      )}
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: '14px',
                          color: 'var(--color-text, #0f172a)',
                          paddingRight: f.isVencedor ? '80px' : 0,
                        }}
                      >
                        {f.nome}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--color-text-muted, #64748b)', marginTop: '4px' }}>
                        Status: <strong>{f.status.toUpperCase()}</strong>
                      </div>
                      <div
                        style={{
                          marginTop: '12px',
                          paddingTop: '10px',
                          borderTop: '1px solid var(--color-border, #e2e8f0)',
                        }}
                      >
                        <span style={{ fontSize: '12px', color: 'var(--color-text-muted, #64748b)' }}>
                          Valor Total da Proposta:
                        </span>
                        <div
                          style={{
                            fontSize: '16px',
                            fontWeight: 700,
                            fontVariantNumeric: 'tabular-nums',
                            color: f.isVencedor
                              ? 'var(--color-success, #15803d)'
                              : 'var(--color-primary, #1e40af)',
                          }}
                        >
                          {f.hasProposta ? moeda(f.total) : 'Sem proposta'}
                        </div>
                      </div>
                    </div>

                    {/* Ações de Escolha do Vencedor e Geração de OC */}
                    <div
                      style={{
                        marginTop: '14px',
                        paddingTop: '10px',
                        borderTop: '1px solid var(--color-border, #e2e8f0)',
                      }}
                    >
                      {f.isVencedor ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {onGerarOrdemCompra && (
                            <button
                              type="button"
                              className="btn-primary"
                              style={{
                                fontSize: '12px',
                                padding: '6px 12px',
                                width: '100%',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                              }}
                              onClick={() =>
                                setConfirmacao({
                                  tipo: 'gerar_oc',
                                  fornecedorId: f.id,
                                  fornecedorNome: f.nome,
                                  total: f.total,
                                })
                              }
                            >
                              <img
                                src={IconeOrdensCompra}
                                alt=""
                                aria-hidden
                                style={{ width: 12, height: 12, filter: 'brightness(0) invert(1)' }}
                              />
                              Gerar Ordem de Compra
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
                            fontWeight: 600,
                          }}
                          onClick={() =>
                            setConfirmacao({
                              tipo: 'vencedor',
                              fornecedorId: f.id,
                              fornecedorNome: f.nome,
                              total: f.total,
                            })
                          }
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

        <AccordionSection
          title="2. Detalhamento por Item da Cotação"
          defaultOpen={true}
          badge={`${itemsComparativos.length} item(ns)`}
        >
          <div style={{ paddingTop: '6px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', fontSize: '13px' }}>
              <thead
                style={{
                  background: 'var(--color-surface-hover, #f8fafc)',
                  borderBottom: '2px solid var(--color-border, #e2e8f0)',
                }}
              >
                <tr>
                  <th style={{ padding: '12px', textAlign: 'left', color: 'var(--color-text-heading, #475569)', fontWeight: 700 }}>
                    Produto / Quantidade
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
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                          Quantidade:{' '}
                          <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{item.qtd}</strong>
                        </div>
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
                              background: isWin ? 'var(--color-success-surface, #f0fdf4)' : 'transparent',
                            }}
                          >
                            <div
                              style={{
                                fontWeight: 700,
                                fontVariantNumeric: 'tabular-nums',
                                color: isWin ? 'var(--color-success, #15803d)' : 'var(--color-text)',
                              }}
                            >
                              {moeda(unitario)} / un
                            </div>
                            <div
                              style={{
                                fontSize: '11px',
                                color: 'var(--color-text-muted)',
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              Subtotal: {moeda(subtotal)}
                              {qtdOfertada !== item.qtd && ` (oferta ${qtdOfertada} de ${item.qtd})`}
                            </div>
                            {prop.valor_impostos > 0 && (
                              <div
                                style={{
                                  fontSize: '11px',
                                  color: 'var(--color-warning, #b45309)',
                                  fontVariantNumeric: 'tabular-nums',
                                }}
                              >
                                Impostos: {moeda(Number(prop.valor_impostos))}
                              </div>
                            )}
                            {prop.valor_frete > 0 && (
                              <div
                                style={{
                                  fontSize: '11px',
                                  color: 'var(--color-info, #1e40af)',
                                  fontVariantNumeric: 'tabular-nums',
                                }}
                              >
                                Frete: {moeda(Number(prop.valor_frete))}
                              </div>
                            )}
                            {prop.prazo_entrega !== null && (
                              <div
                                style={{
                                  fontSize: '11px',
                                  color: 'var(--color-text-muted, #64748b)',
                                  marginTop: '2px',
                                  fontVariantNumeric: 'tabular-nums',
                                }}
                              >
                                Prazo: {prop.prazo_entrega} dias
                              </div>
                            )}
                            {isWin && (
                              <div style={{ marginTop: '6px' }}>
                                <StatusPill label="Melhor Oferta" type="success" />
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
    <ConfirmDialog
      isOpen={confirmacao !== null}
      title={
        confirmacao?.tipo === 'vencedor'
          ? `Confirmar vencedor da cotação ${cotacao.codigo}?`
          : `Gerar ordem de compra da ${cotacao.codigo}?`
      }
      message={
        confirmacao?.tipo === 'vencedor'
          ? `Ao definir ${confirmacao.fornecedorNome} (${moeda(confirmacao.total)}) como vencedor, a cotação será concluída (finalizada) e liberada para emissão da Ordem de Compra.`
          : `Será emitida uma Ordem de Compra em aberto para ${confirmacao?.fornecedorNome ?? 'o fornecedor vencedor'} (${moeda(confirmacao?.total ?? 0)}) aguardando autorização.`
      }
      confirmLabel={confirmacao?.tipo === 'vencedor' ? 'Confirmar vencedor' : 'Gerar ordem de compra'}
      cancelLabel="Voltar"
      isLoading={confirmLoading}
      onConfirm={() => void executarConfirmacao()}
      onCancel={() => !confirmLoading && setConfirmacao(null)}
    />
    </>
  )
}

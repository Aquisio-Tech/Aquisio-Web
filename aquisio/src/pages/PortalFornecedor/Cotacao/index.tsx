import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import PageHeader from '../../../components/PageHeader'
import FormField from '../../../components/FormField'
import TopHeader from '../../../components/TopHeader'
import GlobalLoader from '../../../components/GlobalLoader'
import PreenchimentoItemModal, { PropostaItem } from './components/PreenchimentoItemModal'
import Alerta from '../../../assets/iconeAlerta.svg'
import IconeEditar from '../../../assets/iconeEditar.svg'
import './style.css'

interface CondicaoPagamentoOption {
  id: number
  codigo: string
  descricao: string
}

export default function PortalCotacao() {
  const { token } = useParams<{ token: string }>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cotacaoInfo, setCotacaoInfo] = useState<{
    cotacaoNumero: string | number
    fornecedorNome: string
    empresaNome?: string
    statusConvite: string
    dataEncerramento?: string
    observacao?: string
  } | null>(null)

  const [condicoesPagamento, setCondicoesPagamento] = useState<CondicaoPagamentoOption[]>([])

  const [formGeral, setFormGeral] = useState({
    condicaoPagamentoId: '',
    modalidadeFrete: 'cif',
    validadeProposta: '',
    observacao: '',
  })

  const [itens, setItens] = useState<PropostaItem[]>([])
  const [itemModalOpen, setItemModalOpen] = useState(false)
  const [itemToEdit, setItemToEdit] = useState<PropostaItem | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [propostaEnviada, setPropostaEnviada] = useState(false)

  const carregarCotacao = async () => {
    if (!token) {
      setError('Token de acesso não fornecido.')
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`/api/portal/cotacao/${token}`, {
        headers: { Accept: 'application/json' },
      })

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}))
        throw new Error(errJson.message || 'Convite inválido ou expirado.')
      }

      const data = (await res.json()).data
      setCotacaoInfo({
        cotacaoNumero: data.cotacao_numero,
        fornecedorNome: data.fornecedor,
        empresaNome: data.empresa ?? data.empresa_nome ?? data.cotacao_empresa,
        statusConvite: data.status_convite,
        dataEncerramento: data.data_encerramento,
        observacao: data.observacao,
      })

      if (data.status_convite === 'respondido') {
        setPropostaEnviada(true)
      }

      if (Array.isArray(data.condicoes_pagamento)) {
        setCondicoesPagamento(data.condicoes_pagamento)
      }

      const propostasSalvas = data.propostas || {}

      const itensCarregados: PropostaItem[] = (data.itens || []).map((i: any) => {
        const prop = propostasSalvas[i.id] || {}
        return {
          id: i.id,
          codigo: i.produto_codigo,
          produtoNome: [i.produto_codigo, i.produto_nome].filter(Boolean).join(' - '),
          unidade: i.unidade_sigla || i.unidade,
          origem: i.origem || i.solicitacao_numero,
          status: i.status,
          quantidadeSolicitada: Number(i.quantidade_solicitada) || 1,
          prazoSugerido: i.prazo_entrega_sugerido,
          disponivel: prop.disponivel !== undefined ? Boolean(prop.disponivel) : true,
          modeloOfertado: prop.modelo_ofertado || '',
          quantidadeDisponivel: prop.quantidade_disponivel !== undefined ? Number(prop.quantidade_disponivel) : Number(i.quantidade_solicitada) || 1,
          precoUnitario: prop.preco_unitario !== undefined && prop.preco_unitario !== null ? String(prop.preco_unitario) : '',
          aliquotaIcms: prop.aliquota_icms !== undefined && prop.aliquota_icms !== null ? String(prop.aliquota_icms) : '',
          aliquotaIpi: prop.aliquota_ipi !== undefined && prop.aliquota_ipi !== null ? String(prop.aliquota_ipi) : '',
          valorFrete: prop.valor_frete !== undefined && prop.valor_frete !== null ? String(prop.valor_frete) : '',
          prazoEntrega: prop.prazo_entrega !== undefined && prop.prazo_entrega !== null ? String(prop.prazo_entrega) : '',
          garantia: prop.garantia || '',
          observacao: prop.observacao || '',
        }
      })

      setItens(itensCarregados)
    } catch (err: any) {
      setError(err.message || 'Não foi possível carregar os dados da cotação.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregarCotacao()
  }, [token])

  const handleEditItem = (item: PropostaItem) => {
    setItemToEdit(item)
    setItemModalOpen(true)
  }

  const handleSaveItem = (updated: PropostaItem) => {
    setItens((prev) => prev.map((i) => (i.id === updated.id ? updated : i)))
    toast.success(`Valores atualizados para ${updated.produtoNome}`)
  }

  const calcularTotais = () => {
    let subtotalProdutos = 0
    let impostosTotais = 0
    let freteTotal = 0

    itens.forEach((item) => {
      if (item.disponivel) {
        const preco = parseFloat(String(item.precoUnitario).replace(',', '.')) || 0
        const qtd = item.quantidadeDisponivel || item.quantidadeSolicitada || 0
        const sub = preco * qtd
        const icms = parseFloat(String(item.aliquotaIcms || 0).replace(',', '.')) || 0
        const ipi = parseFloat(String(item.aliquotaIpi || 0).replace(',', '.')) || 0
        const frete = parseFloat(String(item.valorFrete || 0).replace(',', '.')) || 0

        subtotalProdutos += sub
        impostosTotais += sub * ((icms + ipi) / 100)
        freteTotal += frete
      }
    })

    return {
      subtotalProdutos,
      impostosTotais,
      freteTotal,
      totalGeral: subtotalProdutos + impostosTotais + freteTotal,
    }
  }

  const handleEnviarProposta = async () => {
    if (!token) return

    // Validação básica
    const itensDisponiveisSemPreco = itens.filter(
      (i) => i.disponivel && (!i.precoUnitario || parseFloat(String(i.precoUnitario).replace(',', '.')) <= 0)
    )

    if (itensDisponiveisSemPreco.length > 0) {
      toast.error('Por favor, informe o preço unitário dos itens marcados como disponíveis.')
      return
    }

    setEnviando(true)
    try {
      const payload = {
        condicao_pagamento_ofertada_id: formGeral.condicaoPagamentoId ? Number(formGeral.condicaoPagamentoId) : null,
        modalidade_frete: formGeral.modalidadeFrete,
        validade_proposta: formGeral.validadeProposta || null,
        observacao: formGeral.observacao || null,
        itens: itens.map((item) => {
          const qtd = item.disponivel ? item.quantidadeDisponivel : 0
          const preco = item.disponivel ? parseFloat(String(item.precoUnitario).replace(',', '.')) : 0
          const aliqIcms = item.disponivel && item.aliquotaIcms ? parseFloat(String(item.aliquotaIcms).replace(',', '.')) : 0
          const aliqIpi = item.disponivel && item.aliquotaIpi ? parseFloat(String(item.aliquotaIpi).replace(',', '.')) : 0
          const frete = item.disponivel && item.valorFrete ? parseFloat(String(item.valorFrete).replace(',', '.')) : 0
          const imp = roundToTwo(qtd * preco * ((aliqIcms + aliqIpi) / 100))

          return {
            cotacao_item_id: item.id,
            disponivel: item.disponivel,
            modelo_ofertado: item.modeloOfertado || null,
            quantidade_disponivel: qtd,
            preco_unitario: preco,
            aliquota_icms: aliqIcms,
            aliquota_ipi: aliqIpi,
            valor_impostos: imp,
            valor_frete: frete,
            prazo_entrega: item.prazoEntrega ? parseInt(item.prazoEntrega, 10) : null,
            garantia: item.garantia || null,
            observacao: item.observacao || null,
          }
        }),
      }

      function roundToTwo(num: number) {
        return Math.round((num + Number.EPSILON) * 100) / 100
      }

      const res = await fetch(`/api/portal/cotacao/${token}/proposta`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      })

      const resData = await res.json().catch(() => ({}))

      if (!res.ok) {
        throw new Error(resData.message || 'Falha ao registrar a proposta comercial.')
      }

      toast.success(resData.message || 'Proposta enviada com sucesso!')
      setPropostaEnviada(true)
      carregarCotacao()
    } catch (err: any) {
      toast.error(err.message || 'Erro ao enviar proposta.')
    } finally {
      setEnviando(false)
    }
  }

  if (loading) {
    return <GlobalLoader message="Carregando dados da cotação..." />
  }

  if (error || !cotacaoInfo) {
    return (
      <div className="supplier-portal">
        <TopHeader variant="auth" systemName="Fornecedor" />
        <main className="supplier-portal__body">
          <section className="supplier-portal__error" role="alert" aria-labelledby="supplier-portal-error-title">
            <div className="supplier-portal__error-icon" aria-hidden="true">
              <img src={Alerta} alt="" />
            </div>
            <p className="supplier-portal__eyebrow">Portal do fornecedor</p>
            <h1 id="supplier-portal-error-title">Link de acesso inválido</h1>
            <p className="supplier-portal__message">
              {error || 'Não foi possível localizar o convite de cotação solicitado.'}
            </p>
            <button type="button" onClick={carregarCotacao}>
              Tentar novamente
            </button>
          </section>
        </main>
      </div>
    )
  }

  const totais = calcularTotais()

  return (
    <div className="supplier-portal supplier-portal--quote">
      <TopHeader variant="auth" systemName="Fornecedor" />
      <main className="supplier-quote-page">
      {/* Cabeçalho */}
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '24px', marginBottom: '24px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#eff6ff', color: '#1d4ed8', padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 600, marginBottom: '8px' }}>
              Portal de Fornecedores • Cotação #{cotacaoInfo.cotacaoNumero}
            </div>
            <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', margin: '0 0 6px 0' }}>
              Proposta Comercial de Cotação
            </h1>
            <p style={{ color: '#64748b', fontSize: '14px', margin: 0 }}>
              Fornecedor Convidado: <strong>{cotacaoInfo.fornecedorNome}</strong>
            </p>
            {cotacaoInfo.empresaNome && <p style={{ color: '#64748b', fontSize: '13px', margin: '4px 0 0' }}>Empresa: <strong>{cotacaoInfo.empresaNome}</strong></p>}
          </div>

          <div style={{ textAlign: 'right' }}>
            <span style={{
              display: 'inline-block',
              padding: '6px 14px',
              borderRadius: '20px',
              fontSize: '13px',
              fontWeight: 700,
              background: propostaEnviada ? '#dcfce7' : '#fef9c3',
              color: propostaEnviada ? '#15803d' : '#854d0e',
              border: `1px solid ${propostaEnviada ? '#bbf7d0' : '#fef08a'}`,
            }}>
              {propostaEnviada ? '✓ Proposta Registrada' : '● Aguardando Sua Resposta'}
            </span>
          </div>
        </div>

        {cotacaoInfo.observacao && (
          <div style={{ marginTop: '16px', padding: '12px 16px', background: '#f8fafc', borderLeft: '4px solid #0ea5e9', borderRadius: '4px', fontSize: '13px', color: '#334155' }}>
            <strong>Instruções do Comprador:</strong> {cotacaoInfo.observacao}
          </div>
        )}
      </div>

      {/* Condições Gerais */}
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '24px', marginBottom: '24px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
        <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#1e293b', marginBottom: '16px' }}>
          Condições Gerais da Proposta
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          <FormField
            label="Condição de Pagamento Ofertada"
            type="select"
            value={formGeral.condicaoPagamentoId}
            onChange={(v) => setFormGeral({ ...formGeral, condicaoPagamentoId: v })}
            options={[
              { value: '', label: 'Selecione a condição...' },
              ...condicoesPagamento.map((cp) => ({
                value: String(cp.id),
                label: `${cp.codigo} - ${cp.descricao}`,
              })),
            ]}
          />

          <FormField
            label="Modalidade de Frete"
            type="select"
            value={formGeral.modalidadeFrete}
            onChange={(v) => setFormGeral({ ...formGeral, modalidadeFrete: v })}
            options={[
              { value: 'cif', label: 'CIF - Por conta do Fornecedor' },
              { value: 'fob', label: 'FOB - Por conta do Comprador' },
              { value: 'terceiros', label: 'Por conta de Terceiros' },
              { value: 'sem_frete', label: 'Sem Frete' },
            ]}
          />

          <FormField
            label="Validade da Proposta"
            type="date"
            value={formGeral.validadeProposta}
            onChange={(v) => setFormGeral({ ...formGeral, validadeProposta: v })}
          />
        </div>

        <div style={{ marginTop: '16px' }}>
          <FormField
            label="Observações Comerciais do Fornecedor"
            placeholder="Condições de garantia, faturamento, validade do lote, etc."
            value={formGeral.observacao}
            onChange={(v) => setFormGeral({ ...formGeral, observacao: v })}
          />
        </div>
      </div>

      {/* Tabela de Itens */}
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '24px', marginBottom: '24px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#1e293b', margin: 0 }}>
              Itens da Cotação ({itens.length})
            </h2>
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              Clique no botão de preenchimento para informar o preço e prazo de cada item
            </span>
          </div>

          <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ padding: '6px 12px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '12px' }}>
              Produtos: <strong>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totais.subtotalProdutos)}</strong>
            </div>
            <div style={{ padding: '6px 12px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '12px' }}>
              Impostos: <strong>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totais.impostosTotais)}</strong>
            </div>
            <div style={{ padding: '6px 12px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '12px' }}>
              Frete: <strong>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totais.freteTotal)}</strong>
            </div>
            <div style={{ padding: '6px 12px', background: '#eff6ff', borderRadius: '6px', border: '1px solid #bfdbfe', fontSize: '13px', color: '#1d4ed8' }}>
              Total Geral: <strong>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totais.totalGeral)}</strong>
            </div>
          </div>
        </div>

        <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <tr>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#475569' }}>Código / Produto</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#475569', width: '90px' }}>Unidade</th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#475569', width: '150px' }}>Origem</th>
                <th style={{ padding: '12px', textAlign: 'center', fontWeight: 600, color: '#475569', width: '100px' }}>Qtd Solicitada</th>
                <th style={{ padding: '12px', textAlign: 'center', fontWeight: 600, color: '#475569', width: '120px' }}>Disponibilidade</th>
                <th style={{ padding: '12px', textAlign: 'right', fontWeight: 600, color: '#475569', width: '130px' }}>Preço Unit. (R$)</th>
                <th style={{ padding: '12px', textAlign: 'center', fontWeight: 600, color: '#475569', width: '100px' }}>Prazo (Dias)</th>
                <th style={{ padding: '12px', textAlign: 'right', fontWeight: 600, color: '#475569', width: '130px' }}>Subtotal</th>
                <th style={{ padding: '12px', textAlign: 'center', width: '70px' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((item, idx) => {
                const precoNum = parseFloat(String(item.precoUnitario).replace(',', '.')) || 0
                const subtotal = item.disponivel ? precoNum * (item.quantidadeDisponivel || item.quantidadeSolicitada) : 0

                return (
                  <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9', background: idx % 2 === 1 ? '#fafafa' : '#fff' }}>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontWeight: 600, color: '#1e293b' }}>{item.produtoNome}</div>
                      {item.modeloOfertado && (
                        <div style={{ fontSize: '11px', color: '#64748b' }}>Marca: {item.modeloOfertado}</div>
                      )}
                    </td>
                    <td style={{ padding: '12px', color: '#475569' }}>{item.unidade || '—'}</td>
                    <td style={{ padding: '12px', color: '#475569' }}>{item.origem || '—'}</td>
                    <td style={{ padding: '12px', textAlign: 'center', color: '#334155', fontWeight: 600 }}>
                      {item.quantidadeSolicitada}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: 700,
                        background: item.disponivel ? '#dcfce7' : '#fee2e2',
                        color: item.disponivel ? '#15803d' : '#b91c1c',
                      }}>
                        {item.disponivel ? 'Disponível' : 'Indisponível'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right', fontWeight: 600, color: item.disponivel && precoNum > 0 ? '#0f172a' : '#94a3b8' }}>
                      {item.disponivel && precoNum > 0
                        ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(precoNum)
                        : '—'}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center', color: '#475569' }}>
                      {item.prazoEntrega ? `${item.prazoEntrega} dias` : '—'}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right', fontWeight: 700, color: subtotal > 0 ? '#0ea5e9' : '#94a3b8' }}>
                      {subtotal > 0
                        ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(subtotal)
                        : '—'}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => handleEditItem(item)}
                        title="Preencher valores deste item"
                        style={{
                          background: '#f1f5f9',
                          border: '1px solid #cbd5e1',
                          borderRadius: '6px',
                          padding: '6px 10px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '12px',
                          fontWeight: 600,
                          color: '#334155',
                        }}
                      >
                        <img src={IconeEditar} alt="Preencher" style={{ width: '14px', height: '14px' }} />
                        Preencher
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Botão de Envio */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '16px', alignItems: 'center' }}>
        <button
          type="button"
          onClick={handleEnviarProposta}
          disabled={enviando}
          style={{
            background: '#0ea5e9',
            color: '#ffffff',
            border: 'none',
            borderRadius: '8px',
            padding: '14px 28px',
            fontSize: '15px',
            fontWeight: 700,
            cursor: enviando ? 'not-allowed' : 'pointer',
            opacity: enviando ? 0.7 : 1,
            boxShadow: '0 4px 6px -1px rgba(14, 165, 233, 0.3)',
          }}
        >
          {enviando ? 'Enviando Proposta...' : 'Enviar Proposta Comercial'}
        </button>
      </div>

      {/* Modal de Preenchimento do Item */}
      <PreenchimentoItemModal
        isOpen={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        itemToEdit={itemToEdit}
        onSave={handleSaveItem}
      />
      </main>
    </div>
  )
}

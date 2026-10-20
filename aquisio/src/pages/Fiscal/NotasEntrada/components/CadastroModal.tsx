import { useState, useEffect } from 'react'
import IconeNotas from '../../../../assets/iconeNotas.svg'
import Modal from '../../../../components/Modal'
import FormField from '../../../../components/FormField'
import AccordionSection from '../../../../components/AccordionSection'
import SuccessFeedbackModal from '../../../../components/FeedbackModal'
import NotasEntradaItensTabelaModal from './NotasEntradaItensTabelaModal'
import '../../../Solicitacoes/Listagem/components/style.css'

interface CadastroModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => Promise<void>
  onOpenLookup: (entity: string, cb: (id: string, display: string) => void) => void
}

const emptyForm = () => ({
  numeroNfe: '',
  serie: '1',
  modelo: '55',
  chaveAcesso: '',
  fornecedorId: '',
  fornecedorNome: '',
  ordemCompraId: '',
  ordemCompraNome: '',
  dataEmissao: new Date().toISOString().split('T')[0],
  dataEntrada: new Date().toISOString().split('T')[0],
  naturezaOperacao: 'Venda de mercadoria',
  modalidadeFrete: '0 - Emitente (CIF)',
  transportadora: '',
  status: 'Não Lançada',
})

export default function CadastroModal({ isOpen, onClose, onSave, onOpenLookup }: CadastroModalProps) {
  const [form, setForm] = useState(emptyForm())
  const [itens, setItens] = useState<any[]>([])
  const [itensTabelaOpen, setItensTabelaOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  const handleReset = () => {
    setForm(emptyForm())
    setItens([])
    setItensTabelaOpen(false)
    setError('')
    setFieldErrors({})
    setFeedbackOpen(false)
  }

  useEffect(() => {
    if (isOpen) {
      handleReset()
    }
  }, [isOpen])

  const handleClose = () => {
    handleReset()
    onClose()
  }

  const handleFeedbackClose = () => {
    handleReset()
    onClose()
  }

  if (!isOpen) return null

  const handleSubmit = async () => {
    const errors: Record<string, string> = {}
    if (!form.numeroNfe) errors.numeroNfe = 'Campo obrigatório'
    if (!form.fornecedorNome) errors.fornecedorNome = 'Campo obrigatório'
    if (!form.dataEmissao) errors.dataEmissao = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setLoading(true)
      setError('')
      setFieldErrors({})

      const payloadItens = itens.length > 0 ? itens.map((i, idx) => ({
        id: i.id,
        produto_id: i.produtoId || i.produto_id ? Number(i.produtoId || i.produto_id) : null,
        descricao: i.produtoXml || i.descricao || `Item #${idx + 1}`,
        quantidade: parseFloat(String(i.quantidadeXml || i.quantidade || 1)) || 1,
        preco_unitario: parseFloat(String(i.valorUnitarioXml || i.precoUnitario || i.preco_unitario || 0)) || 0,
        valor_impostos: parseFloat(String(i.valorImpostos || i.valor_impostos || 0)) || 0,
        aliquota_icms: parseFloat(String(i.aliquotaIcms || i.aliquota_icms || i.icms || 0)) || 0,
        aliquota_ipi: parseFloat(String(i.aliquotaIpi || i.aliquota_ipi || i.ipi || 0)) || 0,
        ordem_compra_item_id: i.itemOcVinculadoId ? Number(i.itemOcVinculadoId) : (Number(i.ordem_compra_item_id) || null),
        numero_item_xml: parseInt(String(i.numeroItemXml || i.numero_item_xml || (idx + 1))) || (idx + 1),
        ncm: i.ncm || null,
        cfop: i.cfop || null,
      })) : undefined

      await onSave({
        numero_nfe: form.numeroNfe,
        serie: form.serie,
        modelo: form.modelo,
        chave_acesso: form.chaveAcesso,
        fornecedor_id: form.fornecedorId ? Number(form.fornecedorId) : null,
        fornecedor_nome: form.fornecedorNome,
        ordem_compra_id: form.ordemCompraId ? Number(form.ordemCompraId) : null,
        ordem_compra_nome: form.ordemCompraNome,
        data_emissao: form.dataEmissao,
        data_entrada: form.dataEntrada,
        natureza_operacao: form.naturezaOperacao,
        modalidade_frete: form.modalidadeFrete,
        transportadora: form.transportadora,
        status: 'nao_lancada',
        ...(payloadItens ? { itens: payloadItens } : {}),
      })
      setFeedbackOpen(true)
    } catch (err: any) {
      setError(err.message || 'Erro ao cadastrar nota fiscal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Modal
        isOpen={isOpen && !feedbackOpen}
        onClose={handleClose}
        icon={IconeNotas}
        title="Nova Nota de Entrada"
        isLoading={loading}
        width="950px"
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
            <button
              type="button"
              className="ui-modal__btn ui-modal__btn--secondary"
              onClick={() => setItensTabelaOpen(true)}
            >
              Gerenciar Itens ({itens.length})
            </button>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={handleClose} disabled={loading}>
                Cancelar
              </button>
              <button type="button" className="ui-modal__btn ui-modal__btn--primary" onClick={handleSubmit} disabled={loading}>
                <span className="ui-modal__btn-plus">{loading ? '' : '+'}</span>
                {loading ? 'Aguarde...' : 'Salvar Nota'}
              </button>
            </div>
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <AccordionSection title="1. Identificação Geral da NF-e" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="Número da NF-e"
                required
                error={fieldErrors.numeroNfe}
                value={form.numeroNfe}
                onChange={(v) => setForm({ ...form, numeroNfe: v })}
                placeholder="Ex: 000891"
              />
              <FormField
                label="Série"
                value={form.serie}
                onChange={(v) => setForm({ ...form, serie: v })}
                placeholder="Ex: 1"
              />
              <FormField
                label="Fornecedor"
                required
                error={fieldErrors.fornecedorNome}
                type="lookup"
                value={form.fornecedorNome}
                onChange={(v) => setForm({ ...form, fornecedorNome: v, fornecedorId: '' })}
                placeholder="Buscar fornecedor..."
                lookupEntity="fornecedores"
                onLookup={() => {
                  onOpenLookup('fornecedores', (id, display) => {
                    setForm(prev => ({ ...prev, fornecedorId: id, fornecedorNome: display }))
                  })
                }}
                onLookupMatch={(id, display) => {
                  setForm(prev => ({ ...prev, fornecedorId: id, fornecedorNome: display || prev.fornecedorNome }))
                }}
              />
              <FormField
                label="Ordem de Compra Vinculada"
                type="lookup"
                value={form.ordemCompraNome}
                onChange={(v) => setForm({ ...form, ordemCompraNome: v, ordemCompraId: '' })}
                placeholder="Buscar OC (opcional)..."
                lookupEntity="ordens"
                onLookup={() => {
                  onOpenLookup('ordens', (id, display) => {
                    setForm(prev => ({ ...prev, ordemCompraId: id, ordemCompraNome: display }))
                  })
                }}
                onLookupMatch={(id, display) => {
                  setForm(prev => ({ ...prev, ordemCompraId: id, ordemCompraNome: display || prev.ordemCompraNome }))
                }}
              />
              <FormField
                label="Status"
                value={form.status}
                disabled
              />
            </div>
          </AccordionSection>

          <AccordionSection title="2. Dados Fiscais, Datas & Chave de Acesso" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', paddingTop: '6px' }}>
              <FormField
                label="Data de Emissão"
                required
                error={fieldErrors.dataEmissao}
                type="date"
                value={form.dataEmissao}
                onChange={(v) => setForm({ ...form, dataEmissao: v })}
              />
              <FormField
                label="Data de Entrada"
                type="date"
                value={form.dataEntrada}
                onChange={(v) => setForm({ ...form, dataEntrada: v })}
              />
              <div style={{ gridColumn: '1 / -1' }}>
                <FormField
                  label="Natureza da Operação"
                  value={form.naturezaOperacao}
                  onChange={(v) => setForm({ ...form, naturezaOperacao: v })}
                  placeholder="Ex: Compra para industrialização, Remessa..."
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <FormField
                  label="Chave de Acesso (55 dígitos)"
                  value={form.chaveAcesso}
                  onChange={(v) => setForm({ ...form, chaveAcesso: v })}
                  placeholder="Digite a chave da NF-e..."
                />
              </div>
            </div>
          </AccordionSection>

          <AccordionSection title={`3. Itens & Produtos da NF-e (${itens.length} adicionados)`} defaultOpen={true}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '13px', color: '#64748b' }}>
                  {itens.length === 0 ? 'Nenhum item adicionado ainda à nota.' : `${itens.length} produto(s) adicionado(s) à nota fiscal.`}
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setItensTabelaOpen(true)}
                  style={{ fontSize: '12px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
                >
                  + Inserir / Gerenciar Itens
                </button>
              </div>

              {itens.length > 0 && (
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                    <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <tr>
                        <th style={{ padding: '8px 10px', color: '#475569' }}>Nº</th>
                        <th style={{ padding: '8px 10px', color: '#475569' }}>Produto</th>
                        <th style={{ padding: '8px 10px', color: '#475569' }}>Qtd</th>
                        <th style={{ padding: '8px 10px', color: '#475569' }}>Preço Unit.</th>
                        <th style={{ padding: '8px 10px', color: '#475569' }}>Impostos</th>
                        <th style={{ padding: '8px 10px', color: '#475569' }}>Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {itens.map((it, idx) => {
                        const q = parseFloat(String(it.quantidadeXml || 0)) || 0
                        const p = parseFloat(String(it.valorUnitarioXml || 0)) || 0
                        const imp = parseFloat(String(it.valorImpostos || 0)) || 0
                        return (
                          <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '8px 10px' }}>{it.numeroItemXml || (idx + 1)}</td>
                            <td style={{ padding: '8px 10px' }}>{it.produtoXml || '—'}</td>
                            <td style={{ padding: '8px 10px' }}>{q}</td>
                            <td style={{ padding: '8px 10px' }}>R$ {p.toFixed(2)}</td>
                            <td style={{ padding: '8px 10px' }}>R$ {imp.toFixed(2)}</td>
                            <td style={{ padding: '8px 10px', fontWeight: 600 }}>R$ {(q * p).toFixed(2)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </AccordionSection>
        </div>

        {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px', background: '#fef2f2', padding: '10px 14px', borderRadius: '6px' }}>{error}</div>}
      </Modal>

      <NotasEntradaItensTabelaModal
        isOpen={itensTabelaOpen}
        onClose={() => setItensTabelaOpen(false)}
        itens={itens}
        onSaveItem={(updated) => setItens(updated)}
        onOpenLookup={onOpenLookup}
      />

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={handleFeedbackClose}
        title="Nota Fiscal Cadastrada com Sucesso!"
        message={`A Nota Fiscal nº "${form.numeroNfe}" (${itens.length} itens) foi cadastrada com sucesso no sistema.`}
        details={[
          { label: 'Número NF', value: form.numeroNfe },
          { label: 'Fornecedor', value: form.fornecedorNome },
          { label: 'Data de Emissão', value: form.dataEmissao },
          { label: 'Itens Cadastrados', value: `${itens.length} item(ns)` },
          ...(form.ordemCompraNome ? [{ label: 'Ordem de Compra', value: form.ordemCompraNome }] : [])
        ]}
        durationSeconds={4}
      />
    </>
  )
}

import { useState } from 'react'
import PageHeader from '../../../components/PageHeader'
import IconeInserir from '../../../assets/iconeInserir.svg'
import IconeExclamacao from '../../../assets/iconeExclamacao.svg'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import FormField from '../../../components/FormField'
import LookupModal from '../../../components/LookupModal'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../../../hooks/useSession'
import ConfirmDialog from '../../../components/ConfirmDialog'
import SuccessFeedbackModal from '../../../components/FeedbackModal'
import { lerXmlNFe, importarXmlNFe, type NFeExtraida } from '../../../services/nfeService'
import { maskCnpj } from '../../../utils/masks'

/** "2026-11-04T09:12:00-03:00" → "04/11/2026" (a data vem crua do XML). */
function dataEmissaoBR(valor: string): string {
  const iso = String(valor ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : valor
}

function ImportarNFe() {
  const navigate = useNavigate()
  const { user } = useSession()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [xmlTexto, setXmlTexto] = useState<string | null>(null)
  const [xmlData, setXmlData] = useState<NFeExtraida | null>(null)
  const [parseError, setParseError] = useState<string | null>(null)

  const [lookupState, setLookupState] = useState<{ open: boolean, entity: string, cb: ((id: string, display: string) => void) | null }>({ open: false, entity: '', cb: null })

  const [fornecedorId, setFornecedorId] = useState('')
  const [fornecedorNome, setFornecedorNome] = useState('')
  const [ordemCompraId, setOrdemCompraId] = useState('')
  const [ordemCompraVinculada, setOrdemCompraVinculada] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [divergencias, setDivergencias] = useState<string[]>([])
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  const [notaGravadaId, setNotaGravadaId] = useState<string | null>(null)

  const handleFileSelect = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.xml'
    input.onchange = (e: Event) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        setSelectedFile(file)
        processFile(file)
      }
    }
    input.click()
  }

  // Parse REAL do XML (FileReader + DOMParser, anti-XXE) — sem setTimeout mock.
  const processFile = async (file: File) => {
    setIsProcessing(true)
    setParseError(null)
    setXmlData(null)
    setXmlTexto(null)
    try {
      const { xml, dados } = await lerXmlNFe(file)
      setXmlTexto(xml)
      setXmlData(dados)
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Falha ao ler o XML.')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleOpenLookup = (entity: string, cb: (id: string, display: string) => void) => {
    setLookupState({ open: true, entity, cb })
  }

  const handleConfirmImport = async () => {
    if (!xmlTexto || !xmlData) return
    if (!fornecedorId) {
      setParseError('Selecione o fornecedor (lookup) antes de gravar a NF-e.')
      return
    }
    if (!user) {
      setParseError('Sessão expirada. Autentique-se novamente.')
      return
    }
    try {
      setIsProcessing(true)
      setParseError(null)
      // Envia o XML real ao backend: parse + validação + conciliação com OC.
      const res = await importarXmlNFe({
        xml: xmlTexto,
        fornecedor_id: Number(fornecedorId),
        usuario_responsavel_id: user.id,
        ordem_compra_id: ordemCompraId ? Number(ordemCompraId) : undefined,
      })
      setDivergencias(res.divergencias)
      setConfirmOpen(false)
      setNotaGravadaId(res.data?.id ? String(res.data.id) : null)
      setFeedbackOpen(true)
    } catch (e) {
      setParseError(e instanceof Error ? e.message : 'Falha ao importar a NF-e.')
    } finally {
      setIsProcessing(false)
    }
  }

  // Prepara itens reais da NFe para o DataTable
  const itemRows: DataTableRow[] = xmlData ? xmlData.itens.map((item, idx) => ({
    id: String(item.numero || idx + 1),
    cells: [
      item.descricao,
      String(item.quantidade),
      new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.preco_unitario),
      new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.subtotal)
    ]
  })) : []

  const valorTotalBR = xmlData
    ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(xmlData.valor_total)
    : ''

  return (
    <div className="page-container">
      <PageHeader
        title="Importação de NF-e"
        description="Importação via arquivo XML com validação automática contra as ordens de compra."
        primaryAction={{
          icon: IconeInserir,
          label: 'Selecionar Arquivo XML',
          onClick: handleFileSelect,
        }}
      />

      <div style={{ marginTop: '20px', background: 'var(--color-surface)', padding: '24px', borderRadius: 'var(--radius-panel)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-panel)' }}>
        {!selectedFile && !xmlData && (
          <div style={{ textAlign: 'center', padding: '64px', color: 'var(--color-text-muted)', border: '2px dashed var(--color-border)', borderRadius: 'var(--radius-control)' }}>
            Nenhum arquivo selecionado.<br /><br />
            Clique em "Selecionar Arquivo XML" no canto superior direito para começar. Limite de 2 MB.
          </div>
        )}

        {isProcessing && !xmlData && (
          <div role="status" style={{ textAlign: 'center', padding: '64px', color: 'var(--color-primary)', fontWeight: 600 }}>
            Lendo e processando arquivo XML... Aguarde...
          </div>
        )}

        {parseError && (
          <div role="alert" style={{ marginBottom: '16px', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px' }}>
            {parseError}
          </div>
        )}

        {divergencias.length > 0 && (
          <div role="alert" style={{ marginBottom: '16px', padding: '12px 16px', border: '1px solid var(--color-warning-border, #f59e0b)', borderRadius: 'var(--radius-control)', background: 'var(--color-warning-surface, #fffbeb)', color: 'var(--color-text)', fontSize: '13px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            <img src={IconeExclamacao} alt="" aria-hidden="true" style={{ width: '18px', height: '18px', marginTop: '2px', flexShrink: 0 }} />
            <div>
              <strong>Divergências contra a OC vinculada:</strong>
              <ul style={{ margin: '8px 0 0', paddingLeft: '18px' }}>
                {divergencias.map((d, i) => <li key={i}>{d}</li>)}
              </ul>
            </div>
          </div>
        )}

        {xmlData && (
          <div>
            <h3 style={{ margin: '0 0 16px 0', fontFamily: 'var(--font-heading)', fontSize: '15px', fontWeight: 700, color: 'var(--color-text)' }}>
              Dados Extraídos do XML
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '24px' }}>
              <FormField label="Chave de Acesso" value={xmlData.chave_acesso} onChange={() => { }} disabled />
              <FormField label="Número NF-e" value={xmlData.numero} onChange={() => { }} disabled />
              <FormField label="Série" value={xmlData.serie} onChange={() => { }} disabled />
              <FormField label="CNPJ Emitente" value={maskCnpj(xmlData.cnpj_emitente)} onChange={() => { }} disabled />
              <FormField label="Data de Emissão" value={dataEmissaoBR(xmlData.data_emissao)} onChange={() => { }} disabled />
              <FormField label="Valor Total" value={valorTotalBR} onChange={() => { }} disabled />
            </div>

            <h3 style={{ margin: '0 0 16px 0', fontFamily: 'var(--font-heading)', fontSize: '15px', fontWeight: 700, color: 'var(--color-text)' }}>
              Conciliação de Documentos
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '32px' }}>
              <FormField
                label="Fornecedor (obrigatório)"
                type="lookup"
                value={fornecedorNome}
                placeholder="Buscar fornecedor..."
                onLookup={() => {
                  handleOpenLookup('fornecedores', (id, display) => {
                    setFornecedorId(id)
                    setFornecedorNome(display)
                  })
                }}
                onLookupMatch={(id, display) => { setFornecedorId(id); setFornecedorNome(display || fornecedorNome); }}
              />
              <FormField
                label="Vincular a uma Ordem de Compra (Opcional)"
                type="lookup"
                value={ordemCompraVinculada}
                placeholder="Buscar OC pendente..."
                onLookup={() => {
                  handleOpenLookup('ordens', (id, display) => {
                    setOrdemCompraId(id)
                    setOrdemCompraVinculada(display)
                  })
                }}
              />
            </div>

            <h3 style={{ margin: '0 0 16px 0', fontFamily: 'var(--font-heading)', fontSize: '15px', fontWeight: 700, color: 'var(--color-text)' }}>
              Itens Identificados
            </h3>
            <DataTable headers={['Descrição', 'Quantidade', 'Valor Unit.', 'Subtotal']} rows={itemRows} onEdit={() => { }} />

            <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'flex-end', gap: '16px' }}>
              <button className="btn-secondary" onClick={() => { setXmlData(null); setXmlTexto(null); setSelectedFile(null); }}>Cancelar</button>
              <button className="btn-primary" onClick={() => setConfirmOpen(true)}>Confirmar Importação e Gravar NF-e</button>
            </div>
          </div>
        )}
      </div>

      {/* Global Lookup */}
      {lookupState.open && (
        <LookupModal
          isOpen={lookupState.open}
          onClose={() => setLookupState({ ...lookupState, open: false })}
          onSelect={(id, display) => {
            lookupState.cb?.(id, display)
            setLookupState({ ...lookupState, open: false })
          }}
          entity={lookupState.entity as string}
        />
      )}

      {/* Confirm Import */}
      <ConfirmDialog
        isOpen={confirmOpen}
        title="Confirmar Importação"
        message={`Deseja gravar a NF-e ${xmlData?.numero} (chave ${xmlData?.chave_acesso.slice(0, 12)}...) no sistema?`}
        confirmLabel="Gravar"
        isLoading={isProcessing}
        onConfirm={handleConfirmImport}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* Success Feedback Modal */}
      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={() => {
          setFeedbackOpen(false)
          // Abre a nota gravada direto nos itens: o próximo passo é lançar contra a ordem de compra.
          navigate('/notas-fiscais', { state: notaGravadaId ? { abrirNota: notaGravadaId } : null })
        }}
        title="NF-e importada"
        message={`A nota nº ${xmlData?.numero} de "${fornecedorNome}" foi gravada. Agora lance os itens contra a ordem de compra.`}
        details={[
          { label: 'Número NF', value: String(xmlData?.numero || '—') },
          { label: 'Fornecedor', value: fornecedorNome },
          { label: 'Valor Total', value: valorTotalBR },
          ...(ordemCompraVinculada ? [{ label: 'Ordem de Compra', value: ordemCompraVinculada }] : [])
        ]}
        durationSeconds={4}
      />

    </div>
  )
}

export default ImportarNFe

import { useState, type DragEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../../components/PageHeader'
import ActionBar from '../../../components/ActionBar'
import AccordionSection from '../../../components/AccordionSection'
import IconeImportacao from '../../../assets/iconeImportacao.svg'
import IconeExclamacao from '../../../assets/iconeExclamacao.svg'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import FormField from '../../../components/FormField'
import LookupModal from '../../../components/LookupModal'
import { formatSystemCode } from '../../../components/LookupModal/entityRegistry'
import ConfirmDialog from '../../../components/ConfirmDialog'
import SuccessFeedbackModal from '../../../components/FeedbackModal'
import { FornecedoresService } from '../../../services/apiServices'
import { lerXmlNFe, importarXmlNFe, type NFeExtraida } from '../../../services/nfeService'
import { useSession } from '../../../hooks/useSession'
import { maskCnpj, onlyDigits } from '../../../utils/masks'
import { exportarTabelaXlsx } from '../../../utils/exportarPlanilha'

const CABECALHO_ITENS_NFE = ['Item', 'Descrição', 'NCM', 'CFOP', 'Quantidade', 'Valor Unit.', 'Subtotal']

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
  const [isDragging, setIsDragging] = useState(false)
  const [xmlTexto, setXmlTexto] = useState<string | null>(null)
  const [xmlData, setXmlData] = useState<NFeExtraida | null>(null)
  const [parseError, setParseError] = useState<string | null>(null)

  const [lookupState, setLookupState] = useState<{ open: boolean; entity: string; cb: ((id: string, display: string) => void) | null }>({ open: false, entity: '', cb: null })

  const [fornecedorId, setFornecedorId] = useState('')
  const [fornecedorNome, setFornecedorNome] = useState('')
  const [ordemCompraId, setOrdemCompraId] = useState('')
  const [ordemCompraVinculada, setOrdemCompraVinculada] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [divergencias, setDivergencias] = useState<string[]>([])
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [notaGravadaId, setNotaGravadaId] = useState<string | null>(null)

  const resetForm = () => {
    setSelectedFile(null)
    setXmlTexto(null)
    setXmlData(null)
    setParseError(null)
    setFornecedorId('')
    setFornecedorNome('')
    setOrdemCompraId('')
    setOrdemCompraVinculada('')
    setDivergencias([])
    setNotaGravadaId(null)
    setConfirmOpen(false)
  }

  const handleFileSelect = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.xml'
    input.onchange = (e: Event) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        void processFile(file)
      }
    }
    input.click()
  }

  const processFile = async (file: File) => {
    setSelectedFile(file)
    setIsProcessing(true)
    setParseError(null)
    setXmlData(null)
    setXmlTexto(null)
    setFornecedorId('')
    setFornecedorNome('')
    setDivergencias([])

    try {
      const { xml, dados } = await lerXmlNFe(file)
      setXmlTexto(xml)
      setXmlData(dados)

      // Tenta vincular automaticamente o fornecedor cujo CNPJ corresponde ao emitente do XML
      const cnpjAlvo = onlyDigits(dados.cnpj_emitente)
      if (cnpjAlvo) {
        try {
          const fornecedores = await FornecedoresService.list()
          const encontrado = fornecedores.find((f) => onlyDigits(f.cnpj || '') === cnpjAlvo)
          if (encontrado) {
            setFornecedorId(String(encontrado.id))
            setFornecedorNome(`${formatSystemCode('fornecedores', encontrado)} - ${encontrado.razao_social}`)
          }
        } catch {
          // Segue permitindo escolha manual via lookup
        }
      }
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Falha ao ler o XML.')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) {
      void processFile(file)
    }
  }

  const handleOpenLookup = (entity: string, cb: (id: string, display: string) => void) => {
    setLookupState({ open: true, entity, cb })
  }

  const handleRequestImport = () => {
    setParseError(null)
    if (!xmlTexto || !xmlData) {
      setParseError('Selecione um arquivo XML válido antes de importar.')
      return
    }
    if (!fornecedorId) {
      setParseError('Selecione o fornecedor emitente antes de confirmar a importação da NF-e.')
      return
    }
    setConfirmOpen(true)
  }

  const handleConfirmImport = async () => {
    if (!xmlTexto || !xmlData || !fornecedorId) {
      setConfirmOpen(false)
      return
    }
    if (!user) {
      setConfirmOpen(false)
      setParseError('Sessão expirada. Autentique-se novamente.')
      return
    }
    try {
      setIsProcessing(true)
      setParseError(null)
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
      setConfirmOpen(false)
      setParseError(e instanceof Error ? e.message : 'Falha ao importar a NF-e.')
    } finally {
      setIsProcessing(false)
    }
  }

  const itemRows: DataTableRow[] = xmlData
    ? xmlData.itens.map((item, idx) => ({
        id: String(item.numero || idx + 1),
        cells: [
          String(item.numero || idx + 1),
          item.descricao,
          item.ncm || '—',
          item.cfop || '—',
          new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 }).format(item.quantidade),
          new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.preco_unitario),
          new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.subtotal),
        ],
      }))
    : []

  const valorTotalBR = xmlData
    ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(xmlData.valor_total)
    : ''

  return (
    <div className="page-container">
      <PageHeader
        title="Importação de NF-e"
        description="Importação via arquivo XML com validação automática contra as ordens de compra."
      />

      <ActionBar
        primaryLabel="Selecionar Arquivo XML"
        primaryIcon={IconeImportacao}
        onPrimary={handleFileSelect}
        secondaryLabel={xmlData && itemRows.length > 0 ? 'Exportar' : undefined}
        onSecondary={
          xmlData && itemRows.length > 0
            ? () =>
                exportarTabelaXlsx(
                  `nfe-${xmlData.numero || 'xml'}-itens.xlsx`,
                  CABECALHO_ITENS_NFE,
                  xmlData.itens.map((item, idx) => [
                    item.numero || idx + 1,
                    item.descricao,
                    item.ncm || '—',
                    item.cfop || '—',
                    item.quantidade,
                    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.preco_unitario),
                    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.subtotal),
                  ]),
                  'Itens NF-e',
                )
            : undefined
        }
        onReload={() => {
          if (selectedFile) {
            void processFile(selectedFile)
          } else {
            resetForm()
          }
        }}
        count={xmlData ? itemRows.length : undefined}
      />

      {parseError && (
        <div role="alert" style={{ marginBottom: '12px', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px' }}>
          {parseError}
        </div>
      )}

      {divergencias.length > 0 && (
        <div role="alert" style={{ marginBottom: '12px', padding: '12px 16px', border: '1px solid var(--color-warning-border, #f59e0b)', borderRadius: 'var(--radius-control)', background: 'var(--color-warning-surface, #fffbeb)', color: 'var(--color-text)', fontSize: '13px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
          <img src={IconeExclamacao} alt="" aria-hidden="true" style={{ width: '18px', height: '18px', marginTop: '2px', flexShrink: 0 }} />
          <div>
            <strong>Divergências contra a OC vinculada:</strong>
            <ul style={{ margin: '8px 0 0', paddingLeft: '18px' }}>
              {divergencias.map((d, i) => <li key={i}>{d}</li>)}
            </ul>
          </div>
        </div>
      )}

      {!xmlData && !isProcessing && (
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          style={{
            background: isDragging ? 'var(--color-info-surface, #eff6ff)' : 'var(--color-surface)',
            padding: '56px 24px',
            borderRadius: 'var(--radius-panel)',
            border: `2px dashed ${isDragging ? 'var(--color-primary)' : 'var(--color-border)'}`,
            textAlign: 'center',
            color: 'var(--color-text-muted)',
            boxShadow: 'var(--shadow-panel)',
            transition: 'border-color 0.15s ease, background-color 0.15s ease',
          }}
        >
          <p style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 600, color: 'var(--color-text)' }}>
            {selectedFile ? `Arquivo selecionado: ${selectedFile.name}` : 'Arraste o arquivo XML da NF-e aqui ou selecione no botão acima.'}
          </p>
          <p style={{ margin: '0 0 16px 0', fontSize: '13px' }}>
            Formato aceito: XML padrão NF-e (tag <code>infNFe</code>, limite de 2 MB).
          </p>
          <button type="button" className="btn-secondary" onClick={handleFileSelect}>
            Procurar arquivo .xml
          </button>
        </div>
      )}

      {isProcessing && !xmlData && (
        <div role="status" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-panel)', padding: '56px', textAlign: 'center', color: 'var(--color-primary)', fontWeight: 600 }}>
          Lendo e validando arquivo XML... Aguarde...
        </div>
      )}

      {xmlData && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <AccordionSection title="1. Dados Extraídos do XML" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', paddingTop: '6px' }}>
              <FormField label="Chave de Acesso" value={xmlData.chave_acesso} onChange={() => {}} disabled />
              <FormField label="Número NF-e" value={xmlData.numero} onChange={() => {}} disabled />
              <FormField label="Série" value={xmlData.serie} onChange={() => {}} disabled />
              <FormField label="CNPJ Emitente" value={maskCnpj(xmlData.cnpj_emitente)} onChange={() => {}} disabled />
              <FormField label="Data de Emissão" value={dataEmissaoBR(xmlData.data_emissao)} onChange={() => {}} disabled />
              <FormField label="Valor Total" value={valorTotalBR} onChange={() => {}} disabled />
            </div>
          </AccordionSection>

          <AccordionSection title="2. Conciliação de Documentos" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px', paddingTop: '6px' }}>
              <FormField
                label="Fornecedor"
                required
                type="lookup"
                lookupEntity="fornecedores"
                value={fornecedorNome}
                placeholder="Buscar fornecedor..."
                onChange={(v) => {
                  setFornecedorNome(v)
                  if (!v.trim()) setFornecedorId('')
                }}
                onLookup={() => {
                  handleOpenLookup('fornecedores', (id, display) => {
                    setFornecedorId(id)
                    setFornecedorNome(display)
                    if (parseError) setParseError(null)
                  })
                }}
                onLookupMatch={(id, display) => {
                  setFornecedorId(id)
                  setFornecedorNome(display || fornecedorNome)
                  if (parseError) setParseError(null)
                }}
              />
              <FormField
                label="Vincular à Ordem de Compra (opcional)"
                type="lookup"
                lookupEntity="ordens"
                value={ordemCompraVinculada}
                placeholder="Buscar OC..."
                onChange={(v) => {
                  setOrdemCompraVinculada(v)
                  if (!v.trim()) setOrdemCompraId('')
                }}
                onLookup={() => {
                  handleOpenLookup('ordens', (id, display) => {
                    setOrdemCompraId(id)
                    setOrdemCompraVinculada(display)
                  })
                }}
                onLookupMatch={(id, display) => {
                  setOrdemCompraId(id)
                  setOrdemCompraVinculada(display || ordemCompraVinculada)
                }}
              />
            </div>
          </AccordionSection>

          <AccordionSection title="3. Itens Identificados no XML" defaultOpen={true} badge={`${itemRows.length} item(ns)`}>
            <div style={{ paddingTop: '6px' }}>
              <DataTable
                headers={CABECALHO_ITENS_NFE}
                rows={itemRows}
              />
            </div>
          </AccordionSection>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '8px' }}>
            <button type="button" className="btn-secondary" onClick={resetForm} disabled={isProcessing}>
              Cancelar
            </button>
            <button type="button" className="btn-primary" onClick={handleRequestImport} disabled={isProcessing}>
              {isProcessing ? 'Importando...' : 'Importar NF-e'}
            </button>
          </div>
        </div>
      )}

      {lookupState.open && (
        <LookupModal
          isOpen={lookupState.open}
          onClose={() => setLookupState({ ...lookupState, open: false })}
          onSelect={(id, display) => {
            lookupState.cb?.(id, display)
            setLookupState({ ...lookupState, open: false })
          }}
          entity={lookupState.entity}
        />
      )}

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Confirmar Importação de NF-e"
        message={`Deseja importar a NF-e nº ${xmlData?.numero ?? ''} (chave ${xmlData?.chave_acesso.slice(0, 12) ?? ''}...) para o fornecedor "${fornecedorNome}"?`}
        confirmLabel="Importar"
        isLoading={isProcessing}
        onConfirm={() => void handleConfirmImport()}
        onCancel={() => setConfirmOpen(false)}
      />

      <SuccessFeedbackModal
        isOpen={feedbackOpen}
        onClose={() => {
          setFeedbackOpen(false)
          navigate('/notas-fiscais', { state: notaGravadaId ? { abrirNota: notaGravadaId } : null })
        }}
        title="NF-e Importada com Sucesso!"
        message={`A nota nº ${xmlData?.numero} de "${fornecedorNome}" foi gravada. Agora lance os itens contra a ordem de compra.`}
        details={[
          { label: 'Número NF', value: String(xmlData?.numero || '—') },
          { label: 'Fornecedor', value: fornecedorNome },
          { label: 'Valor Total', value: valorTotalBR },
          ...(ordemCompraVinculada ? [{ label: 'Ordem de Compra', value: ordemCompraVinculada }] : []),
        ]}
        durationSeconds={4}
      />
    </div>
  )
}

export default ImportarNFe

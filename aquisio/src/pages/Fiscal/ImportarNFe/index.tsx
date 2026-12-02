import { useRef, useState, type DragEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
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
import { AvisoDocumento } from '../../../components/DocumentoModal'
import { ApiError } from '../../../services/api'
import { FornecedoresService, NotasEntradaService, type Fornecedor } from '../../../services/apiServices'
import { lerXmlNFe, importarXmlNFe, type NFeExtraida } from '../../../services/nfeService'
import { useSession } from '../../../hooks/useSession'
import { maskCnpj, onlyDigits } from '../../../utils/masks'

const CABECALHO_ITENS_NFE = ['Item', 'Descrição', 'NCM', 'CFOP', 'Quantidade', 'Valor Unit.', 'Subtotal']

type AlertaErro = {
  titulo: string
  mensagem: string
  detalhes?: string[]
  notaExistenteId?: string
}

type AvisoFornecedor = {
  tipo: 'aviso' | 'erro'
  titulo: string
  mensagem: string
  irParaFornecedores?: boolean
}

/** "2026-11-04T09:12:00-03:00" → "04/11/2026" (a data vem crua do XML). */
function dataEmissaoBR(valor: string): string {
  const iso = String(valor ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : valor
}

function extrairErroImportacao(err: unknown): AlertaErro {
  if (err instanceof ApiError) {
    const detalhes = err.errors
      ? Object.values(err.errors)
          .flatMap((v) => (Array.isArray(v) ? v : [v]))
          .filter((v): v is string => typeof v === 'string' && v.trim() !== '')
      : undefined

    if (err.kind === 'network') {
      return {
        titulo: 'Falha de comunicação com o servidor',
        mensagem: err.message || 'Não foi possível conectar ao servidor. Verifique a conexão e tente novamente.',
      }
    }
    if (err.status === 409) {
      return {
        titulo: 'NF-e já importada no sistema',
        mensagem: err.message || 'Já existe uma nota fiscal ativa com esta chave de acesso ou número/série para este fornecedor.',
        detalhes,
      }
    }
    if (err.status === 422) {
      return {
        titulo: 'Não foi possível validar os dados da NF-e',
        mensagem: err.message || 'Revise os dados do XML e do fornecedor antes de importar.',
        detalhes,
      }
    }
    if (err.status === 403) {
      return {
        titulo: 'Sem permissão para importar NF-e',
        mensagem: err.message || 'Seu perfil não possui permissão para importar notas fiscais neste estabelecimento.',
      }
    }
    if ((err.status ?? 0) >= 500) {
      return {
        titulo: 'Erro interno ao gravar a NF-e',
        mensagem:
          err.message && err.message !== 'Server Error'
            ? err.message
            : 'O servidor encontrou uma falha inesperada ao registrar a nota fiscal. Confira se todos os campos do XML estão preenchidos e tente novamente.',
        detalhes,
      }
    }
    return {
      titulo: 'Falha ao importar a NF-e',
      mensagem: err.message || 'Não foi possível concluir a importação.',
      detalhes,
    }
  }

  return {
    titulo: 'Falha ao processar a NF-e',
    mensagem: err instanceof Error ? err.message : 'Erro inesperado ao importar o arquivo XML.',
  }
}

function ImportarNFe() {
  const navigate = useNavigate()
  const { user } = useSession()
  const topoRef = useRef<HTMLDivElement | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [xmlTexto, setXmlTexto] = useState<string | null>(null)
  const [xmlData, setXmlData] = useState<NFeExtraida | null>(null)
  const [alertaErro, setAlertaErro] = useState<AlertaErro | null>(null)
  const [avisoFornecedor, setAvisoFornecedor] = useState<AvisoFornecedor | null>(null)
  const [fornecedorErro, setFornecedorErro] = useState('')
  const [fornecedoresCache, setFornecedoresCache] = useState<Fornecedor[]>([])

  const [lookupState, setLookupState] = useState<{ open: boolean; entity: string; cb: ((id: string, display: string, row?: { data?: Record<string, unknown> }) => void) | null }>({ open: false, entity: '', cb: null })

  const [fornecedorId, setFornecedorId] = useState('')
  const [fornecedorNome, setFornecedorNome] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [divergencias, setDivergencias] = useState<string[]>([])
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [notaGravadaId, setNotaGravadaId] = useState<string | null>(null)

  const mostrarErro = (alerta: AlertaErro) => {
    setAlertaErro(alerta)
    toast.error(alerta.mensagem)
    requestAnimationFrame(() => {
      topoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    })
  }

  const resetForm = () => {
    setSelectedFile(null)
    setXmlTexto(null)
    setXmlData(null)
    setAlertaErro(null)
    setAvisoFornecedor(null)
    setFornecedorErro('')
    setFornecedorId('')
    setFornecedorNome('')
    setDivergencias([])
    setNotaGravadaId(null)
    setConfirmOpen(false)
  }

  const validarFornecedorSelecionado = (id: string, cnpjXml: string, lista: Fornecedor[], rawCnpj?: unknown, rawStatus?: unknown) => {
    setFornecedorErro('')
    const encontrado = lista.find((f) => String(f.id) === String(id))
    const cnpjForn = onlyDigits(String(encontrado?.cnpj ?? rawCnpj ?? ''))
    const statusAtivo = encontrado ? Boolean(encontrado.status) : rawStatus === undefined ? true : Boolean(rawStatus)
    const cnpjAlvo = onlyDigits(cnpjXml)

    if (!statusAtivo) {
      const msg = 'Este fornecedor está inativo no cadastro. Reative-o em Cadastros → Fornecedores antes de importar a NF-e.'
      setFornecedorErro(msg)
      setAvisoFornecedor({ tipo: 'erro', titulo: 'Fornecedor inativo no cadastro', mensagem: msg, irParaFornecedores: true })
      return
    }

    if (cnpjAlvo && !cnpjForn) {
      const msg = `O fornecedor selecionado não possui CNPJ cadastrado (XML exige ${maskCnpj(cnpjAlvo)}).`
      setFornecedorErro(msg)
      setAvisoFornecedor({ tipo: 'erro', titulo: 'CNPJ ausente no cadastro do fornecedor', mensagem: msg, irParaFornecedores: true })
      return
    }

    if (cnpjAlvo && cnpjForn && cnpjForn !== cnpjAlvo) {
      const msg = `O CNPJ do fornecedor selecionado (${maskCnpj(cnpjForn)}) não corresponde ao CNPJ emitente do XML (${maskCnpj(cnpjAlvo)}).`
      setFornecedorErro(msg)
      setAvisoFornecedor({ tipo: 'erro', titulo: 'CNPJ divergente do XML', mensagem: msg })
      return
    }

    setAvisoFornecedor(null)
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
    setAlertaErro(null)
    setAvisoFornecedor(null)
    setFornecedorErro('')
    setXmlData(null)
    setXmlTexto(null)
    setFornecedorId('')
    setFornecedorNome('')
    setDivergencias([])

    try {
      const { xml, dados } = await lerXmlNFe(file)
      setXmlTexto(xml)
      setXmlData(dados)

      const cnpjAlvo = onlyDigits(dados.cnpj_emitente)
      const [fornRes, notasRes] = await Promise.allSettled([
        FornecedoresService.list(),
        NotasEntradaService.list(),
      ])

      let fornecedorDetectado: Fornecedor | undefined
      if (fornRes.status === 'fulfilled') {
        const fornecedores = fornRes.value
        setFornecedoresCache(fornecedores)
        if (cnpjAlvo) {
          fornecedorDetectado = fornecedores.find((f) => onlyDigits(f.cnpj || '') === cnpjAlvo)
          if (fornecedorDetectado) {
            setFornecedorId(String(fornecedorDetectado.id))
            setFornecedorNome(`${formatSystemCode('fornecedores', fornecedorDetectado)} - ${fornecedorDetectado.razao_social}`)
            if (!fornecedorDetectado.status) {
              const msg = `O fornecedor "${fornecedorDetectado.razao_social}" (${maskCnpj(cnpjAlvo)}) está inativo. Reative-o antes de importar.`
              setFornecedorErro(msg)
              setAvisoFornecedor({ tipo: 'erro', titulo: 'Fornecedor inativo no cadastro', mensagem: msg, irParaFornecedores: true })
            }
          } else {
            setAvisoFornecedor({
              tipo: 'aviso',
              titulo: `Nenhum fornecedor encontrado para o CNPJ ${maskCnpj(cnpjAlvo)}`,
              mensagem: 'Cadastre um fornecedor com esse CNPJ em Cadastros → Fornecedores antes de importar ou selecione-o manualmente acima.',
              irParaFornecedores: true,
            })
          }
        }
      } else {
        setAvisoFornecedor({
          tipo: 'aviso',
          titulo: 'Não foi possível consultar os fornecedores automaticamente',
          mensagem: 'Use a lupa ao lado do campo Fornecedor para selecionar manualmente o emitente deste XML.',
        })
      }

      if (notasRes.status === 'fulfilled') {
        const duplicada = notasRes.value.find((nf) => {
          const mesmaChave = String(nf.chave_acesso || '') === dados.chave_acesso
          const mesmoNumeroFornecedor =
            fornecedorDetectado &&
            String(nf.fornecedor_id) === String(fornecedorDetectado.id) &&
            String(nf.serie || '1') === String(dados.serie || '1') &&
            Number(nf.numero) === Number(dados.numero)
          return mesmaChave || Boolean(mesmoNumeroFornecedor)
        })
        if (duplicada) {
          setAlertaErro({
            titulo: `NF-e nº ${dados.numero} já importada no sistema`,
            mensagem: 'Já existe uma nota fiscal ativa com esta chave de acesso ou número/série para este fornecedor. Se quiser reimportar o XML, exclua a nota anterior em Notas de Entrada.',
            notaExistenteId: String(duplicada.id),
          })
        }
      }
    } catch (err) {
      mostrarErro({
        titulo: 'Arquivo XML inválido ou incompatível',
        mensagem: err instanceof Error ? err.message : 'Falha ao ler o XML.',
      })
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

  const handleOpenLookup = (entity: string, cb: (id: string, display: string, row?: { data?: Record<string, unknown> }) => void) => {
    setLookupState({ open: true, entity, cb })
  }

  const handleRequestImport = () => {
    setAlertaErro(null)
    if (!xmlTexto || !xmlData) {
      mostrarErro({
        titulo: 'XML não selecionado',
        mensagem: 'Selecione um arquivo XML válido da NF-e antes de importar.',
      })
      return
    }
    if (!fornecedorId) {
      const msg = 'Selecione o fornecedor emitente do XML antes de confirmar a importação.'
      setFornecedorErro(msg)
      mostrarErro({
        titulo: 'Fornecedor obrigatório',
        mensagem: msg,
      })
      return
    }
    if (fornecedorErro) {
      mostrarErro({
        titulo: 'Verifique o fornecedor selecionado',
        mensagem: fornecedorErro,
      })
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
      mostrarErro({
        titulo: 'Sessão expirada',
        mensagem: 'Autentique-se novamente para concluir a importação da NF-e.',
      })
      return
    }
    try {
      setIsProcessing(true)
      setAlertaErro(null)
      const res = await importarXmlNFe({
        xml: xmlTexto,
        fornecedor_id: Number(fornecedorId),
        usuario_responsavel_id: user.id,
      })
      setDivergencias(res.divergencias)
      setConfirmOpen(false)
      setNotaGravadaId(res.data?.id ? String(res.data.id) : null)
      setFeedbackOpen(true)
    } catch (e) {
      setConfirmOpen(false)
      const alerta = extrairErroImportacao(e)
      if (e instanceof ApiError && e.status === 422 && e.errors?.fornecedor_id) {
        const msgForn = Array.isArray(e.errors.fornecedor_id) ? e.errors.fornecedor_id[0] : e.errors.fornecedor_id
        if (msgForn) setFornecedorErro(msgForn)
      }
      mostrarErro(alerta)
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
      <div ref={topoRef} />
      <PageHeader
        title="Importação de NF-e"
        description="Importação via arquivo XML para posterior conciliação e lançamento contra as ordens de compra."
      />

      <ActionBar
        primaryLabel="Selecionar Arquivo XML"
        primaryIcon={IconeImportacao}
        onPrimary={handleFileSelect}
        onReload={() => {
          if (selectedFile) {
            void processFile(selectedFile)
          } else {
            resetForm()
          }
        }}
        count={xmlData ? itemRows.length : undefined}
      />

      {alertaErro && (
        <div style={{ marginBottom: '12px' }}>
          <AvisoDocumento
            tipo="erro"
            titulo={alertaErro.titulo}
            acao={
              alertaErro.notaExistenteId ? (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => navigate(`/notas-fiscais?open=${encodeURIComponent(alertaErro.notaExistenteId!)}`)}
                >
                  Abrir nota existente
                </button>
              ) : undefined
            }
          >
            <div>{alertaErro.mensagem}</div>
            {alertaErro.detalhes && alertaErro.detalhes.length > 1 && (
              <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
                {alertaErro.detalhes.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            )}
          </AvisoDocumento>
        </div>
      )}

      {divergencias.length > 0 && (
        <div role="alert" style={{ marginBottom: '12px', padding: '12px 16px', border: '1px solid var(--color-warning-border, #f59e0b)', borderRadius: 'var(--radius-control)', background: 'var(--color-warning-surface, #fffbeb)', color: 'var(--color-text)', fontSize: '13px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
          <img src={IconeExclamacao} alt="" aria-hidden="true" style={{ width: '18px', height: '18px', marginTop: '2px', flexShrink: 0 }} />
          <div>
            <strong>Divergências encontradas:</strong>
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

          <AccordionSection title="2. Identificação do Fornecedor" defaultOpen={true}>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 1fr)', gap: '14px', paddingTop: '6px' }}>
              <FormField
                label="Fornecedor"
                required
                error={fornecedorErro}
                type="lookup"
                lookupEntity="fornecedores"
                value={fornecedorNome}
                placeholder="Buscar fornecedor..."
                onChange={(v) => {
                  setFornecedorNome(v)
                  setFornecedorErro('')
                  if (!v.trim()) {
                    setFornecedorId('')
                    setAvisoFornecedor(null)
                  }
                }}
                onLookup={() => {
                  handleOpenLookup('fornecedores', (id, display, row) => {
                    setFornecedorId(id)
                    setFornecedorNome(display)
                    if (alertaErro) setAlertaErro(null)
                    validarFornecedorSelecionado(id, xmlData.cnpj_emitente, fornecedoresCache, row?.data?.cnpj, row?.data?.status)
                  })
                }}
                onLookupMatch={(id, display) => {
                  setFornecedorId(id)
                  setFornecedorNome(display || fornecedorNome)
                  if (alertaErro) setAlertaErro(null)
                  validarFornecedorSelecionado(id, xmlData.cnpj_emitente, fornecedoresCache)
                }}
              />
            </div>
            {avisoFornecedor && (
              <div style={{ marginTop: '10px' }}>
                <AvisoDocumento
                  tipo={avisoFornecedor.tipo}
                  titulo={avisoFornecedor.titulo}
                  acao={
                    avisoFornecedor.irParaFornecedores ? (
                      <button type="button" className="btn-secondary" onClick={() => navigate('/cadastros/fornecedores')}>
                        Ir para Fornecedores
                      </button>
                    ) : undefined
                  }
                >
                  {avisoFornecedor.mensagem}
                </AvisoDocumento>
              </div>
            )}
            <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: 'var(--color-text-muted)' }}>
              A ordem de compra e o vínculo dos itens serão informados após a importação, na tela de lançamento da nota.
            </p>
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
            <button
              type="button"
              className="btn-primary"
              onClick={handleRequestImport}
              disabled={isProcessing || Boolean(alertaErro?.notaExistenteId)}
            >
              {isProcessing ? 'Importando...' : 'Importar NF-e'}
            </button>
          </div>
        </div>
      )}

      {lookupState.open && (
        <LookupModal
          isOpen={lookupState.open}
          onClose={() => setLookupState({ ...lookupState, open: false })}
          onSelect={(id, display, row) => {
            lookupState.cb?.(id, display, row)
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
        message={`A nota nº ${xmlData?.numero} de "${fornecedorNome}" foi gravada. Agora informe a ordem de compra e lance os itens.`}
        details={[
          { label: 'Número NF', value: String(xmlData?.numero || '—') },
          { label: 'Fornecedor', value: fornecedorNome },
          { label: 'Valor Total', value: valorTotalBR },
        ]}
        durationSeconds={4}
      />
    </div>
  )
}

export default ImportarNFe

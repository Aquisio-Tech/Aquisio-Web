import { useState } from 'react'
import PageHeader from '../../../components/PageHeader'
import IconeInserir from '../../../assets/iconeInserir.svg'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import FormField from '../../../components/FormField'
import LookupModal from '../../../components/LookupModal'
import { NotasEntradaService } from '../../../services/mockServices'
import VisualizacaoModal from '../NotasEntrada/components/VisualizacaoModal'
import { useNavigate } from 'react-router-dom'
import ConfirmDialog from '../../../components/ConfirmDialog'
import HistoryModal from '../../../components/HistoryModal'

function ImportarNFe() {
  const navigate = useNavigate()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [xmlData, setXmlData] = useState<any>(null)
  
  const [lookupState, setLookupState] = useState<{ open: boolean, entity: string, cb: any }>({ open: false, entity: '', cb: null })
  
  const [ordemCompraVinculada, setOrdemCompraVinculada] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  
  const [viewModalOpen, setViewModalOpen] = useState(false)
  const [savedNota, setSavedNota] = useState<any>(null)

  const handleFileSelect = () => {
    // Mocking a file upload click
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.xml'
    input.onchange = (e: any) => {
      const file = e.target.files[0]
      if (file) {
        setSelectedFile(file)
        processFile(file)
      }
    }
    input.click()
  }

  const processFile = (file: File) => {
    setIsProcessing(true)
    setTimeout(() => {
      // Mocked XML data extraction
      setXmlData({
        nfe: Math.floor(100000 + Math.random() * 900000).toString(),
        serie: '55',
        fornecedor: 'Fornecedor XML S/A',
        dataEmissao: new Date().toLocaleDateString('pt-BR'),
        valorTotal: 'R$ 15.400,00',
        itens: [
          { id: '1', nome: 'Item Importado 1', qtd: 5, vlrUnit: 2000 },
          { id: '2', nome: 'Item Importado 2', qtd: 10, vlrUnit: 540 }
        ]
      })
      setIsProcessing(false)
    }, 1500)
  }

  const handleOpenLookup = (entity: string, cb: (id: string, display: string) => void) => {
    setLookupState({ open: true, entity, cb })
  }

  const handleConfirmImport = async () => {
    try {
      setIsProcessing(true)
      const data = {
        nfe: xmlData.nfe,
        serie: xmlData.serie,
        fornecedor: xmlData.fornecedor,
        ordemCompra: ordemCompraVinculada || 'Sem OC Vinculada',
        dataEmissao: xmlData.dataEmissao,
        valor: xmlData.valorTotal,
        status: 'Registrada',
      }
      
      await new Promise(r => setTimeout(r, 600)) // mock API delay
      const notaSalva = await NotasEntradaService.create(data)
      
      setConfirmOpen(false)
      setSavedNota(notaSalva)
      setViewModalOpen(true)
    } catch (e) {
      console.error(e)
    } finally {
      setIsProcessing(false)
    }
  }

  // Prepara itens da NFe para o DataTable
  const itemRows: DataTableRow[] = xmlData ? xmlData.itens.map((item: any) => ({
    id: item.id,
    cells: [
      item.nome,
      item.qtd,
      new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.vlrUnit),
      new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.qtd * item.vlrUnit)
    ]
  })) : []

  return (
    <div className="page-container">
      <PageHeader
        title="Importação de NF-e"
        description="Importação via arquivo XML ou consulta direta à SEFAZ com validação automática contra as ordens de compra."
        primaryAction={{
          icon: IconeInserir,
          label: 'Selecionar Arquivos XML',
          onClick: handleFileSelect,
        }}
        secondaryAction={{
          label: 'Consultar SEFAZ',
          onClick: () => {
            alert('A integração com a SEFAZ está em desenvolvimento.')
          },
        }}
      />

      <div style={{ marginTop: '20px', background: 'var(--color-surface)', padding: '24px', borderRadius: 'var(--radius-panel)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-panel)' }}>
        {!selectedFile && !xmlData && (
          <div style={{ textAlign: 'center', padding: '64px', color: 'var(--color-text-muted)', border: '2px dashed var(--color-border)', borderRadius: 'var(--radius-control)' }}>
            Nenhum arquivo selecionado.<br/><br/>
            Clique em "Selecionar Arquivos XML" no canto superior direito para começar.
          </div>
        )}

        {isProcessing && !xmlData && (
          <div style={{ textAlign: 'center', padding: '64px', color: 'var(--color-primary)', fontWeight: 600 }}>
            Lendo e processando arquivo XML... Aguarde...
          </div>
        )}

        {xmlData && (
          <div>
            <h3 style={{ margin: '0 0 16px 0', fontFamily: 'var(--font-heading)', fontSize: '15px', fontWeight: 700, color: 'var(--color-text)' }}>
              Dados Extraídos do XML
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '24px' }}>
              <FormField label="Número NF-e" value={xmlData.nfe} onChange={() => {}} disabled />
              <FormField label="Fornecedor" value={xmlData.fornecedor} onChange={() => {}} disabled />
              <FormField label="Data de Emissão" value={xmlData.dataEmissao} onChange={() => {}} disabled />
              <FormField label="Valor Total" value={xmlData.valorTotal} onChange={() => {}} disabled />
            </div>

            <h3 style={{ margin: '0 0 16px 0', fontFamily: 'var(--font-heading)', fontSize: '15px', fontWeight: 700, color: 'var(--color-text)' }}>
              Conciliação de Documentos
            </h3>
            <div style={{ maxWidth: '400px', marginBottom: '32px' }}>
              <FormField
                label="Vincular a uma Ordem de Compra (Opcional)"
                type="lookup"
                value={ordemCompraVinculada}
                placeholder="Buscar OC pendente..."
                onLookup={() => {
                  handleOpenLookup('ordensCompra', (_id, display) => {
                    setOrdemCompraVinculada(display)
                  })
                }}
              />
            </div>

            <h3 style={{ margin: '0 0 16px 0', fontFamily: 'var(--font-heading)', fontSize: '15px', fontWeight: 700, color: 'var(--color-text)' }}>
              Itens Identificados
            </h3>
            <DataTable headers={['Descrição', 'Quantidade', 'Valor Unit.', 'Subtotal']} rows={itemRows} onEdit={() => {}} />

            <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'flex-end', gap: '16px' }}>
              <button className="btn-secondary" onClick={() => { setXmlData(null); setSelectedFile(null); }}>Cancelar</button>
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
          entity={lookupState.entity as any}
        />
      )}

      {/* Confirm Import */}
      <ConfirmDialog
        isOpen={confirmOpen}
        title="Confirmar Importação"
        message={`Deseja gravar a NF-e ${xmlData?.nfe} no sistema?`}
        confirmLabel="Gravar"
        isLoading={isProcessing}
        onConfirm={handleConfirmImport}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* Success View */}
      <VisualizacaoModal
        isOpen={viewModalOpen}
        onClose={() => {
          setViewModalOpen(false)
          navigate('/fiscal/notas-entrada')
        }}
        nota={savedNota}
        onShowHistory={() => {}}
      />
    </div>
  )
}

export default ImportarNFe

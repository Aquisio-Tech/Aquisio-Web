import { resolveLookupDisplays } from '../../../components/LookupModal/entityRegistry';
import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import IconePDF from '../../../assets/iconePDF.svg'
import PageHeader from '../../../components/PageHeader'
import FilterPanel, { FilterFieldDef } from '../../../components/FilterPanel'
import ActionBar from '../../../components/ActionBar'
import DataTable, { DataTableRow } from '../../../components/DataTable'
import LookupModal from '../../../components/LookupModal'
import HistoryModal from '../../../components/HistoryModal'
import { NotasEntradaService } from '../../../services/apiServices'
import { mapNotaToView, type NotaEntradaView as NotaEntrada } from '../../../services/viewMappers'
import CadastroModal from './components/CadastroModal'
import EdicaoModal from './components/EdicaoModal'
import VisualizacaoModal from './components/VisualizacaoModal'
import NotasEntradaItensTabelaModal from './components/NotasEntradaItensTabelaModal'

const STATUS_OPTIONS = [
  { value: 'não lançada', label: 'Não Lançada' },
  { value: 'lançada', label: 'Lançada' },
  { value: 'cancelada', label: 'Cancelada' },
]

function NotasEntrada() {
  const navigate = useNavigate()
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [dbRows, setDbRows] = useState<NotaEntrada[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const items = await NotasEntradaService.list()
      setDbRows(items.map(mapNotaToView))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar notas de entrada.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Modals state
  const [lookupState, setLookupState] = useState<{ open: boolean, entity: string, cb: any }>({ open: false, entity: '', cb: null })
  const [cadastroOpen, setCadastroOpen] = useState(false)
  const [edicaoOpen, setEdicaoOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [itensModalOpen, setItensModalOpen] = useState(false)
  const [selectedNota, setSelectedNota] = useState<NotaEntrada | null>(null)
  const [selectedNotaForItens, setSelectedNotaForItens] = useState<NotaEntrada | null>(null)

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número NF', placeholder: 'Ex: 000891' },
    { type: 'text', key: 'modelo', label: 'Modelo', placeholder: 'Ex: 55' },
    {
      type: 'lookup', lookupEntity: 'fornecedores',
      key: 'fornecedor',
      label: 'Fornecedor',
      placeholder: 'Buscar fornecedor...',
      onLookup: (_v, cb) => {
        setLookupState({ open: true, entity: 'fornecedores', cb })
      },
    },
    { type: 'text', key: 'cnpj', label: 'CNPJ', placeholder: '00.000.000/0000-00' },
    {
      type: 'lookup', lookupEntity: 'ordens', key: 'ordem', label: 'Ordem de Compra', placeholder: 'Buscar ordem...',
      onLookup: (_val, cb) => setLookupState({ open: true, entity: 'ordens', cb })
    },
    { type: 'select', key: 'status', label: 'Status', options: STATUS_OPTIONS },
    { type: 'text', key: 'chave', label: 'Chave de Acesso', placeholder: 'Digite os 55 dígitos da chave de acesso...', wide: true, breakBefore: true },
    { type: 'date', key: 'de', label: 'Data Inicial' },
    { type: 'date', key: 'ate', label: 'Data Final' },
  ]

  const handleView = async (n: NotaEntrada) => {
    try {
      const full = await NotasEntradaService.getById(n.id)
      setSelectedNota(mapNotaToView(full))
    } catch {
      setSelectedNota(n)
    }
    setViewOpen(true)
  }

  const handleEdit = async (id: string) => {
    const fallback = dbRows.find(row => row.id === id) || null
    try {
      const full = await NotasEntradaService.getById(id)
      setSelectedNota(mapNotaToView(full))
    } catch {
      setSelectedNota(fallback)
    }
    setEdicaoOpen(true)
  }

  const handleShowHistory = () => {
    setViewOpen(false)
    setHistoryOpen(true)
  }

  const handleOpenLookup = (entity: string, cb: (id: string, display: string) => void) => {
    setLookupState({ open: true, entity, cb })
  }

  const handleOpenItens = (id: string) => {
    const nota = dbRows.find(row => row.id === id)
    if (nota) {
      setSelectedNotaForItens(nota)
      setItensModalOpen(true)
    }
  }

  const handleSaveItensForNota = async (updatedItems: any[]) => {
    if (!selectedNotaForItens) return
    try {
      await NotasEntradaService.update(selectedNotaForItens.id, {
        itens: updatedItems.map(i => ({
          id: i.id,
          produto_id: i.produtoId || i.produto_id || null,
          descricao: i.produtoXml || i.descricao || 'Item NF',
          quantidade: parseFloat(String(i.quantidadeXml || i.quantidade || 1)) || 1,
          preco_unitario: parseFloat(String(i.valorUnitarioXml || i.precoUnitario || i.preco_unitario || 0)) || 0,
          valor_impostos: parseFloat(String(i.valorImpostos || i.valor_impostos || 0)) || 0,
          aliquota_icms: parseFloat(String(i.aliquotaIcms || i.aliquota_icms || i.icms || 0)) || 0,
          aliquota_ipi: parseFloat(String(i.aliquotaIpi || i.aliquota_ipi || i.ipi || 0)) || 0,
          ordem_compra_item_id: i.itemOcVinculadoId ? Number(i.itemOcVinculadoId) : (Number(i.ordem_compra_item_id) || null),
          numero_item_xml: parseInt(String(i.numeroItemXml || i.numero_item_xml || 1)) || 1,
          ncm: i.ncm || null,
          cfop: i.cfop || null,
        })) as any,
      })
      toast.success('Itens da Nota Fiscal atualizados com sucesso!')
      await loadData()
    } catch (err: any) {
      toast.error(err.message || 'Erro ao salvar itens da nota fiscal')
    }
  }

  const filtered = useMemo(() => {
    const allRowsAsDataTableRow: DataTableRow[] = dbRows.map(n => {
      let variant: any = 'neutral'
      if (n.status === 'Registrada') variant = 'warning'
      if (n.status === 'Conferida' || n.status === 'Aguardando Pagamento') variant = 'info'
      if (n.status === 'Paga') variant = 'success'
      if (n.status === 'Cancelada') variant = 'error'

      const itensCount = n.itens?.length || 0

      return {
        id: n.id,
        cells: [
          { type: 'link', label: n.nfe || n.numero || '—', onClick: () => handleView(n) },
          n.serie || '55',
          n.ordemCompra || '—',
          n.fornecedor || '—',
          { type: 'link', label: `${itensCount} item(ns)`, onClick: () => handleOpenItens(n.id) },
          n.dataEmissao || '—',
          n.status === 'Lançada' ? (n.valor || '—') : '—',
          { type: 'status', label: n.status || 'Não Lançada', variant }
        ]
      }
    })

    return allRowsAsDataTableRow.filter((row) => {
      const num = typeof row.cells[0] === 'object' && row.cells[0] !== null && 'label' in row.cells[0] ? String(row.cells[0].label || '') : String(row.cells[0] ?? '')
      const mod = String(row.cells[1] ?? '')
      const oc = String(row.cells[2] ?? '')
      const forn = String(row.cells[3] ?? '')
      const status = typeof row.cells[7] === 'object' && row.cells[7] !== null && 'label' in row.cells[7] ? String(row.cells[7].label || '') : String(row.cells[7] ?? '')
      const chave = dbRows.find((nota) => nota.id === row.id)?.chaveAcesso ?? ''
      const cnpjFornecedor = dbRows.find((nota) => nota.id === row.id)?.cnpjFornecedor ?? ''
      const dataEmissao = dbRows.find((nota) => nota.id === row.id)?.dataEmissao ?? ''
      const dataEmissaoIso = dataEmissao.split('/').reverse().join('-')

      if (filters.numero && !num.toLowerCase().includes(filters.numero.toLowerCase())) return false
      if (filters.modelo && !mod.toLowerCase().includes(filters.modelo.toLowerCase())) return false
      const fornecedorDisplays = resolveLookupDisplays('fornecedores', filters.fornecedor);
      if (filters.fornecedor && !fornecedorDisplays.some(d => forn.toLowerCase().includes(d)) && !forn.toLowerCase().includes(filters.fornecedor.toLowerCase())) return false
      if (filters.ordem) {
        const ordensDisplays = resolveLookupDisplays('ordens', filters.ordem);
        if (!ordensDisplays.some(d => oc.toLowerCase().includes(d)) && !oc.toLowerCase().includes(filters.ordem.toLowerCase())) return false;
      }
      if (filters.status && !status.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').startsWith(filters.status.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) return false
      if (filters.cnpj && !cnpjFornecedor.replace(/\D/g, '').includes(filters.cnpj.replace(/\D/g, ''))) return false
      if (filters.chave && !chave.toLowerCase().includes(filters.chave.toLowerCase())) return false
      if (filters.de && dataEmissaoIso < filters.de) return false
      if (filters.ate && dataEmissaoIso > filters.ate) return false
      return true
    })
  }, [filters, dbRows])

  return (
    <div className="page-container">
      <PageHeader title="Notas de Entrada" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar onReload={loadData} primaryLabel="Nova Nota" onPrimary={() => setCadastroOpen(true)} count={filtered.length} />

      {loadError && (
        <div role="alert" style={{ margin: '12px 0', padding: '12px 16px', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-control)', background: 'var(--color-error-surface)', color: 'var(--color-error)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span>Não foi possível carregar as notas: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable 
        headers={['Número NF', 'Modelo', 'Ordem de Compra', 'Fornecedor', 'Itens', 'Data de Emissão', 'Valor', 'Status']} 
        rows={filtered} 
        onEdit={handleEdit} 
        actions={[{ icon: IconePDF, title: 'Baixar PDF', onClick: (id) => toast.success('Download do PDF da Nota iniciado') }]}
      />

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

      {/* Cadastro Modal */}
      <CadastroModal
        isOpen={cadastroOpen}
        onClose={() => setCadastroOpen(false)}
        onOpenLookup={handleOpenLookup}
        onSave={async (data) => {
          await NotasEntradaService.create(data)
          loadData()
        }}
      />

      {/* Edicao Modal */}
      <EdicaoModal
        isOpen={edicaoOpen}
        onClose={() => setEdicaoOpen(false)}
        nota={selectedNota}
        onOpenLookup={handleOpenLookup}
        onHistory={() => { setEdicaoOpen(false); setHistoryOpen(true) }}
        onSave={async (id, data) => {
          await NotasEntradaService.update(id, data)
          loadData()
        }}
      />

      {/* View Modal */}
      <VisualizacaoModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        nota={selectedNota}
        onShowHistory={handleShowHistory}
      />

      {/* Itens da Nota Modal Direto */}
      {itensModalOpen && selectedNotaForItens && (
        <NotasEntradaItensTabelaModal
          isOpen={itensModalOpen}
          onClose={() => { setItensModalOpen(false); setSelectedNotaForItens(null) }}
          itens={selectedNotaForItens.itens || []}
          onSaveItem={handleSaveItensForNota}
          onOpenLookup={handleOpenLookup}
          onHistory={() => { setSelectedNota(selectedNotaForItens); setHistoryOpen(true); }}
        />
      )}

      {/* History Modal */}
      {historyOpen && selectedNota && (
        <HistoryModal
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          title={`Histórico da Nota de Entrada - NFe ${selectedNota.nfe}`}
          entity="NotasEntrada"
          entityId={selectedNota.id}
        />
      )}
    </div>
  )
}

export default NotasEntrada

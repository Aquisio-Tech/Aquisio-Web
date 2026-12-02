import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import IconeDownload from '../../../assets/iconeDownload.svg'
import IconeExcluir from '../../../assets/iconeExcluir.svg'
import IconeNotas from '../../../assets/iconeNotas.svg'
import IconeImportacao from '../../../assets/iconeImportacao.svg'
import IconePDF from '../../../assets/iconePDF.svg'
import ActionBar from '../../../components/ActionBar'
import ConfirmDialog from '../../../components/ConfirmDialog'
import DataTable, { type DataTableRow } from '../../../components/DataTable'
import FilterPanel, { type FilterFieldDef } from '../../../components/FilterPanel'
import LookupModal from '../../../components/LookupModal'
import { resolveLookupDisplays } from '../../../components/LookupModal/entityRegistry'
import PageHeader from '../../../components/PageHeader'
import { NotasEntradaService, type NotaFiscal } from '../../../services/apiServices'
import { mapNotaToView, type NotaEntradaView as NotaEntrada } from '../../../services/viewMappers'
import NotaDocumento, { type AberturaNota } from './documento/NotaDocumento'
import { ROTULO_SITUACAO, TIPO_SITUACAO, baixarDanfe, baixarXml, codigoOrdem, excluirNota, type SituacaoNota } from './documento/notaAdapter'
import { exportarDataTableXlsx } from '../../../utils/exportarPlanilha'

const CABECALHO = ['Número', 'Série', 'Ordem', 'Fornecedor', 'Itens', 'Emissão', 'Valor', 'Situação']

// Os valores batem com os rótulos da coluna Situação.
const STATUS_OPTIONS = [
  { value: 'nao_lancada', label: 'Não lançada' },
  { value: 'conferencia', label: 'Em conferência' },
  { value: 'divergencia', label: 'Com divergência' },
  { value: 'lancada', label: 'Lançada' },
  { value: 'cancelada', label: 'Cancelada' },
]

function temDivergenciaNota(raw: NotaFiscal | undefined): boolean {
  if (!raw || raw.status === 'cancelada') return false
  const divs = (raw as { divergencias?: unknown[] }).divergencias
  if (Array.isArray(divs) && divs.length > 0) return true
  const ordens = raw.ordens_compra ?? []
  if (ordens.length === 0) return false
  const somaOc = ordens.reduce((acc, oc) => acc + Number(oc.valor_total ?? 0), 0)
  return somaOc > 0 && Math.abs(somaOc - Number(raw.valor_total ?? 0)) > 0.01
}

function situacaoDaLinha(raw: NotaFiscal | undefined): SituacaoNota {
  if (!raw) return 'nao_lancada'
  if (raw.status === 'cancelada') return 'cancelada'
  const itens = raw.itens ?? []
  const lancados = itens.filter((i) => i.ordem_compra_item_id).length
  if (raw.status === 'lancada' || (itens.length > 0 && lancados === itens.length)) return 'lancada'
  return lancados > 0 ? 'conferencia' : 'nao_lancada'
}

/**
 * Notas fiscais de entrada. A inclusão é só por importação de XML (RF14); capa,
 * itens e lançamento abrem num modal com abas e painel lateral (NotaDocumento).
 */
function NotasEntradaListagem() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [rawRows, setRawRows] = useState<NotaFiscal[]>([])
  const [dbRows, setDbRows] = useState<NotaEntrada[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [abertura, setAbertura] = useState<AberturaNota | null>(null)
  const [exclusaoAlvo, setExclusaoAlvo] = useState<{ id: string; numero: string; lancados: number; ordens: string } | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [lookupState, setLookupState] = useState<{ open: boolean; entity: string; cb?: (id: string, display: string) => void }>({
    open: false,
    entity: '',
  })

  const loadData = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const items = await NotasEntradaService.list()
      setRawRows(items)
      setDbRows(items.map(mapNotaToView))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Falha ao carregar notas de entrada.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
    // Vindo da importação de XML: abre a nota recém-gravada direto nos itens, para o lançamento.
    const pedido = (location.state as { abrirNota?: string } | null)?.abrirNota
    if (pedido) {
      setAbertura({ acao: 'itens', id: String(pedido) })
      navigate(location.pathname, { replace: true, state: null })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só na montagem da página
  }, [])

  useEffect(() => {
    const openId = searchParams.get('open')
    if (openId) {
      setAbertura({ acao: 'ver', id: openId, base: rawRows.find((r) => String(r.id) === openId) ?? null })
      const next = new URLSearchParams(searchParams)
      next.delete('open')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, rawRows, setSearchParams])

  const abrir = (acao: AberturaNota['acao'], id: string) => {
    setAbertura({ acao, id, base: rawRows.find((r) => String(r.id) === id) ?? null })
  }

  const baixarPdf = async (id: string) => {
    const raw = rawRows.find((r) => String(r.id) === id)
    if (!raw) return
    try {
      await baixarDanfe({ id, chave: raw.chave_acesso, numero: String(raw.numero) })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível baixar o DANFE (PDF).')
    }
  }

  const baixar = async (id: string) => {
    const raw = rawRows.find((r) => String(r.id) === id)
    if (!raw) return
    try {
      await baixarXml({ id, chave: raw.chave_acesso, numero: String(raw.numero) })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível baixar o XML.')
    }
  }

  const solicitarExclusao = (id: string) => {
    const raw = rawRows.find((r) => String(r.id) === id)
    const view = dbRows.find((n) => n.id === id)
    if (raw?.status === 'cancelada') {
      toast.error('Notas fiscais canceladas não podem ser excluídas por aqui.')
      return
    }
    const lancados = (raw?.itens ?? []).filter((i) => i.ordem_compra_item_id).length
    const ordens = (raw?.ordens_compra ?? []).map((o) => codigoOrdem(o)).filter(Boolean).join(', ')
    setExclusaoAlvo({
      id,
      numero: view?.numero || String(raw?.numero ?? id),
      lancados,
      ordens,
    })
  }

  const confirmarExclusao = async () => {
    if (!exclusaoAlvo) return
    setExcluindo(true)
    try {
      await excluirNota(exclusaoAlvo.id)
      toast.success(`Nota ${exclusaoAlvo.numero} excluída.`)
      setExclusaoAlvo(null)
      await loadData()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível excluir a nota.')
    } finally {
      setExcluindo(false)
    }
  }

  const filterFields: FilterFieldDef[] = [
    { type: 'text', key: 'numero', label: 'Número NF', placeholder: 'Ex: 000891' },
    { type: 'text', key: 'modelo', label: 'Modelo', placeholder: 'Ex: 55' },
    {
      type: 'lookup',
      lookupEntity: 'fornecedores',
      key: 'fornecedor',
      label: 'Fornecedor',
      placeholder: 'Buscar fornecedor...',
      onLookup: (_v, cb) => setLookupState({ open: true, entity: 'fornecedores', cb }),
    },
    { type: 'text', key: 'cnpj', label: 'CNPJ', placeholder: '00.000.000/0000-00' },
    {
      type: 'lookup',
      lookupEntity: 'ordens',
      key: 'ordem',
      label: 'Ordem de Compra',
      placeholder: 'Buscar ordem...',
      onLookup: (_val, cb) => setLookupState({ open: true, entity: 'ordens', cb }),
    },
    { type: 'select', key: 'status', label: 'Situação', options: STATUS_OPTIONS },
    {
      type: 'text',
      key: 'chave',
      label: 'Chave de Acesso',
      placeholder: 'Digite os 44 dígitos da chave de acesso...',
      wide: true,
      breakBefore: true,
    },
    { type: 'date', key: 'de', label: 'Data Inicial' },
    { type: 'date', key: 'ate', label: 'Data Final' },
  ]

  const filtered = useMemo(() => {
    const linhas = dbRows.map((n) => ({ n, raw: rawRows.find((r) => String(r.id) === n.id) }))
    return linhas
      .filter(({ n, raw }) => {
        const chave = n.chaveAcesso ?? ''
        const modelo = chave.length === 44 ? chave.slice(20, 22) : '55'
        const emissaoIso = (n.dataEmissao ?? '').split('/').reverse().join('-')
        if (filters.numero && !(n.numero ?? '').includes(filters.numero.replace(/\D/g, ''))) return false
        if (filters.modelo && !modelo.includes(filters.modelo.trim())) return false
        if (filters.fornecedor) {
          const displays = resolveLookupDisplays('fornecedores', filters.fornecedor)
          const forn = (n.fornecedor ?? '').toLowerCase()
          if (!displays.some((d) => forn.includes(d)) && !forn.includes(filters.fornecedor.toLowerCase())) return false
        }
        if (filters.ordem) {
          const displays = resolveLookupDisplays('ordens', filters.ordem)
          const oc = (n.ordemCompra ?? '').toLowerCase()
          if (!displays.some((d) => oc.includes(d)) && !oc.includes(filters.ordem.toLowerCase())) return false
        }
        if (filters.status) {
          if (filters.status === 'divergencia') {
            if (!temDivergenciaNota(raw)) return false
          } else if (situacaoDaLinha(raw) !== filters.status) {
            return false
          }
        }
        if (filters.cnpj && !(n.cnpjFornecedor ?? '').replace(/\D/g, '').includes(filters.cnpj.replace(/\D/g, ''))) return false
        if (filters.chave && !chave.includes(filters.chave.replace(/\D/g, ''))) return false
        if (filters.de && emissaoIso < filters.de) return false
        if (filters.ate && emissaoIso > filters.ate) return false
        return true
      })
      .map(({ n, raw }): DataTableRow => {
        const situacao = situacaoDaLinha(raw)
        const total = n.itens?.length ?? 0
        const lancados = (n.itens ?? []).filter((i) => (i as { ordemCompraItemId?: string }).ordemCompraItemId).length
        return {
          id: n.id,
          cells: [
            { type: 'link', label: n.numero || '—', onClick: () => abrir('ver', n.id) },
            n.serie || '—',
            n.ordemCompra || '—',
            n.fornecedor || '—',
            { type: 'link', label: total === 0 ? '0 itens' : `${lancados}/${total} lançados`, onClick: () => abrir('itens', n.id) },
            n.dataEmissao || '—',
            n.valor || '—',
            { type: 'status', label: ROTULO_SITUACAO[situacao], variant: TIPO_SITUACAO[situacao] },
          ],
        }
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `abrir` só lê rawRows, já listado
  }, [filters, dbRows, rawRows])

  return (
    <div className="page-container">
      <PageHeader title="Notas de Entrada" />
      <FilterPanel fields={filterFields} onChange={setFilters} onClear={() => setFilters({})} />
      <ActionBar
        onReload={loadData}
        primaryLabel="Importar XML"
        primaryIcon={IconeImportacao}
        onPrimary={() => navigate('/notas-fiscais/importar')}
        secondaryLabel="Exportar"
        onSecondary={() => exportarDataTableXlsx('notas-de-entrada.xlsx', CABECALHO, filtered, 'Notas de Entrada')}
        count={filtered.length}
      />

      {loadError && (
        <div
          role="alert"
          style={{
            margin: '12px 0',
            padding: '12px 16px',
            border: '1px solid var(--color-error-border)',
            borderRadius: 'var(--radius-control)',
            background: 'var(--color-error-surface)',
            color: 'var(--color-error)',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <span>Não foi possível carregar as notas: {loadError}</span>
          <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Recarregando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <DataTable
        headers={CABECALHO}
        rows={filtered}
        onEdit={(id) => abrir('editar', id)}
        actions={[
          { icon: IconeNotas, title: 'Itens e lançamento', onClick: (id) => abrir('itens', id) },
          { icon: IconePDF, title: 'Baixar DANFE (PDF)', onClick: (id) => void baixarPdf(id) },
          { icon: IconeDownload, title: 'Baixar XML', onClick: (id) => void baixar(id) },
          { icon: IconeExcluir, title: 'Excluir importação', onClick: (id) => solicitarExclusao(id) },
        ]}
      />

      <NotaDocumento abertura={abertura} onFechar={() => setAbertura(null)} onAlterado={() => void loadData()} />

      <ConfirmDialog
        isOpen={exclusaoAlvo !== null}
        title={exclusaoAlvo ? `Excluir a nota ${exclusaoAlvo.numero}?` : 'Excluir nota'}
        message={
          exclusaoAlvo && exclusaoAlvo.lancados > 0
            ? `Esta nota possui ${exclusaoAlvo.lancados} ${exclusaoAlvo.lancados === 1 ? 'item lançado' : 'itens lançados'}${exclusaoAlvo.ordens ? ` (${exclusaoAlvo.ordens})` : ''}. Ao confirmar, os lançamentos serão desfeitos automaticamente, devolvendo o saldo para as ordens de compra, e o XML será removido para permitir nova importação.`
            : 'A nota importada e o arquivo XML serão removidos do sistema, permitindo importar o arquivo novamente quando necessário.'
        }
        confirmLabel={exclusaoAlvo && exclusaoAlvo.lancados > 0 ? 'Excluir e desvincular' : 'Excluir importação'}
        cancelLabel="Cancelar"
        isDestructive
        isLoading={excluindo}
        onConfirm={() => void confirmarExclusao()}
        onCancel={() => !excluindo && setExclusaoAlvo(null)}
      />

      {lookupState.open && (
        <LookupModal
          isOpen
          onClose={() => setLookupState({ ...lookupState, open: false })}
          onSelect={(id, display) => {
            lookupState.cb?.(id, display)
            setLookupState({ ...lookupState, open: false })
          }}
          entity={lookupState.entity}
        />
      )}
    </div>
  )
}

export default NotasEntradaListagem

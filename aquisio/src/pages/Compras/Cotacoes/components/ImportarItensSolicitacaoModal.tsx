import React, { useEffect, useMemo, useState } from 'react'
import Modal from '../../../../components/Modal'
import IconeInserir from '../../../../assets/iconeInserir.svg'
import { SolicitacoesService } from '../../../../services/apiServices'
import { mapSolicitacaoToView } from '../../../../services/viewMappers'
import toast from 'react-hot-toast'

export interface SolicitacaoItemParaImportar {
  solicitacaoId: string
  solicitacaoNumero: string | number
  solicitacaoCodigo: string
  solicitanteNome: string
  departamentoNome: string
  itemId: string
  produtoId: string
  produtoCodigo: string
  produtoNome: string
  categoriaNome: string
  quantidade: number
  unidadeSigla: string
  condicaoPagamentoSugeridaId?: string
  prazoEntregaSugerido?: number
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onImport: (itens: any[]) => Promise<void> | void
  itensAtuaisIds?: string[]
}

export default function ImportarItensSolicitacaoModal({
  isOpen,
  onClose,
  onImport,
  itensAtuaisIds = [],
}: Props) {
  const [loading, setLoading] = useState(false)
  const [availableItems, setAvailableItems] = useState<SolicitacaoItemParaImportar[]>([])
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set())
  const [searchTerm, setSearchTerm] = useState('')
  const [categoriaFilter, setCategoriaFilter] = useState('todas')
  const [importing, setImporting] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    let isCancelled = false

    const loadAuthorizedItems = async () => {
      setLoading(true)
      try {
        const rawList = await SolicitacoesService.list()
        const authorized = rawList.filter((s: any) => {
          const st = String(s.status || '').toLowerCase()
          return st === 'autorizado' || st === 'autorizada'
        })

        const detailed = await Promise.all(
          authorized.map(async (s: any) => {
            try {
              return await SolicitacoesService.getById(s.id)
            } catch {
              return s
            }
          })
        )

        if (isCancelled) return

        const items: SolicitacaoItemParaImportar[] = []
        detailed.forEach((sol: any) => {
          const view = mapSolicitacaoToView(sol)
          const solItens = (sol.itens || view.itens || []) as any[]
          solItens.forEach((it: any) => {
            const itemId = String(it.id ?? '')
            items.push({
              solicitacaoId: String(sol.id),
              solicitacaoNumero: sol.numero || view.codigo,
              solicitacaoCodigo: view.codigo || `SOL-${sol.numero}`,
              solicitanteNome: view.solicitante || sol.solicitante_nome || '—',
              departamentoNome: view.departamento || sol.departamento_nome || '—',
              itemId,
              produtoId: String(it.produto_id || it.produtoId || ''),
              produtoCodigo: String(it.produto_codigo || it.codigo || '—'),
              produtoNome: String(it.produto_nome || it.nome || '—'),
              categoriaNome: String(it.categoria_nome || it.categoria || 'Geral'),
              quantidade: Number(it.quantidade || 0),
              unidadeSigla: String(it.unidade_sigla || it.unidade || 'UN'),
            })
          })
        })

        setAvailableItems(items)
      } catch (err) {
        toast.error('Erro ao carregar solicitações autorizadas.')
      } finally {
        if (!isCancelled) setLoading(false)
      }
    }

    loadAuthorizedItems()
    setSelectedItemIds(new Set())
    setSearchTerm('')
    setCategoriaFilter('todas')

    return () => {
      isCancelled = true
    }
  }, [isOpen])

  const categorias = useMemo(() => {
    const set = new Set<string>()
    availableItems.forEach((i) => {
      if (i.categoriaNome) set.add(i.categoriaNome)
    })
    return ['todas', ...Array.from(set)]
  }, [availableItems])

  const filteredItems = useMemo(() => {
    return availableItems.filter((item) => {
      if (categoriaFilter !== 'todas' && item.categoriaNome !== categoriaFilter) {
        return false
      }
      if (searchTerm) {
        const query = searchTerm.toLowerCase()
        const matchesSol = item.solicitacaoCodigo.toLowerCase().includes(query)
        const matchesProd = item.produtoNome.toLowerCase().includes(query)
        const matchesCod = item.produtoCodigo.toLowerCase().includes(query)
        const matchesDept = item.departamentoNome.toLowerCase().includes(query)
        const matchesReq = item.solicitanteNome.toLowerCase().includes(query)
        if (!matchesSol && !matchesProd && !matchesCod && !matchesDept && !matchesReq) {
          return false
        }
      }
      return true
    })
  }, [availableItems, categoriaFilter, searchTerm])

  const toggleSelect = (itemId: string) => {
    const next = new Set(selectedItemIds)
    if (next.has(itemId)) {
      next.delete(itemId)
    } else {
      next.add(itemId)
    }
    setSelectedItemIds(next)
  }

  const toggleSelectAll = () => {
    if (selectedItemIds.size === filteredItems.length && filteredItems.length > 0) {
      setSelectedItemIds(new Set())
    } else {
      setSelectedItemIds(new Set(filteredItems.map((i) => i.itemId)))
    }
  }

  const handleConfirmImport = async () => {
    if (selectedItemIds.size === 0) {
      toast('Selecione pelo menos um item para importar.', { icon: 'ℹ️' })
      return
    }

    const selectedList = availableItems.filter((i) => selectedItemIds.has(i.itemId))
    const mapped = selectedList.map((item) => ({
      id: Date.now() + Math.random().toString(36).slice(2, 7),
      solicitacao_produto_item_id: Number(item.itemId),
      produto_id: Number(item.produtoId),
      produtoId: item.produtoId,
      produtoNome: item.produtoNome,
      produto_codigo: item.produtoCodigo,
      codigo: item.produtoCodigo,
      quantidade: item.quantidade,
      quantidade_solicitada: item.quantidade,
      unidade: item.unidadeSigla,
      solicitacaoOrigem: item.solicitacaoCodigo,
      status: 'Ativo',
    }))

    try {
      setImporting(true)
      await onImport(mapped)
      toast.success(`${mapped.length} item(ns) importado(s) com sucesso!`)
      onClose()
    } catch (err) {
      toast.error('Erro ao importar itens.')
    } finally {
      setImporting(false)
    }
  }

  if (!isOpen) return null

  const allFilteredSelected =
    filteredItems.length > 0 && selectedItemIds.size === filteredItems.length

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Importar Itens de Solicitações Autorizadas"
      icon={IconeInserir}
      width="960px"
      primaryLabel={
        importing
          ? 'Importando...'
          : `Importar Selecionados (${selectedItemIds.size})`
      }
      onPrimary={handleConfirmImport}
      secondaryLabel="Cancelar"
      onSecondary={onClose}
      isLoading={importing}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <p style={{ margin: 0, fontSize: '13px', color: '#475569' }}>
          De acordo com o <strong>RF10</strong>, selecione os itens de solicitações previamente autorizadas para agrupá-los na cotação.
        </p>

        {/* Filters */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: '1', minWidth: '220px' }}>
            <input
              type="text"
              placeholder="Buscar por produto, código, solicitação ou departamento..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                fontSize: '13px',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ minWidth: '180px' }}>
            <select
              value={categoriaFilter}
              onChange={(e) => setCategoriaFilter(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                fontSize: '13px',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                background: '#fff',
                outline: 'none',
              }}
            >
              <option value="todas">Todas as categorias</option>
              {categorias
                .filter((c) => c !== 'todas')
                .map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Table of items */}
        {loading ? (
          <div style={{ padding: '36px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
            Carregando itens de solicitações autorizadas...
          </div>
        ) : filteredItems.length === 0 ? (
          <div
            style={{
              padding: '36px',
              textAlign: 'center',
              background: '#f8fafc',
              border: '1px dashed #cbd5e1',
              borderRadius: '8px',
              color: '#64748b',
              fontSize: '13px',
            }}
          >
            Nenhum item de solicitação autorizada disponível para importação.
          </div>
        ) : (
          <div
            style={{
              maxHeight: '380px',
              overflowY: 'auto',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead style={{ background: '#f8fafc', position: 'sticky', top: 0, zIndex: 1, borderBottom: '1px solid #e2e8f0' }}>
                <tr>
                  <th style={{ width: '40px', padding: '10px 12px', textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      style={{ cursor: 'pointer' }}
                      title="Selecionar todos"
                    />
                  </th>
                  <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '130px' }}>
                    Solicitação
                  </th>
                  <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '90px' }}>
                    Código
                  </th>
                  <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>
                    Produto
                  </th>
                  <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '120px' }}>
                    Categoria
                  </th>
                  <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '110px' }}>
                    Quantidade
                  </th>
                  <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', width: '140px' }}>
                    Departamento
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const isSelected = selectedItemIds.has(item.itemId)
                  return (
                    <tr
                      key={item.itemId}
                      onClick={() => toggleSelect(item.itemId)}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        cursor: 'pointer',
                        background: isSelected ? '#f0f9ff' : 'transparent',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            e.stopPropagation()
                            toggleSelect(item.itemId)
                          }}
                          style={{ cursor: 'pointer' }}
                        />
                      </td>
                      <td style={{ padding: '10px 12px', fontWeight: 600, color: '#0284c7' }}>
                        {item.solicitacaoCodigo}
                      </td>
                      <td style={{ padding: '10px 12px', color: '#64748b' }}>
                        {item.produtoCodigo}
                      </td>
                      <td style={{ padding: '10px 12px', fontWeight: 500, color: '#1e293b' }}>
                        {item.produtoNome}
                      </td>
                      <td style={{ padding: '10px 12px', color: '#64748b' }}>
                        <span
                          style={{
                            padding: '2px 8px',
                            background: '#f1f5f9',
                            borderRadius: '4px',
                            fontSize: '11px',
                          }}
                        >
                          {item.categoriaNome}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>
                        {item.quantidade} {item.unidadeSigla}
                      </td>
                      <td style={{ padding: '10px 12px', color: '#64748b', fontSize: '12px' }}>
                        {item.departamentoNome}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#64748b', paddingTop: '4px' }}>
          <span>{filteredItems.length} item(ns) encontrado(s)</span>
          <span style={{ fontWeight: 600, color: selectedItemIds.size > 0 ? '#0284c7' : '#64748b' }}>
            {selectedItemIds.size} selecionado(s) para importação
          </span>
        </div>
      </div>
    </Modal>
  )
}

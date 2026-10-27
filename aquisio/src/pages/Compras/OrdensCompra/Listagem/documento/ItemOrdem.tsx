import { useState } from 'react'
import FormField from '../../../../../components/FormField'
import HistoryModal from '../../../../../components/HistoryModal'
import StatusPill from '../../../../../components/StatusPill'
import { AvisoDocumento, CamposLeitura, RodapeDocumento } from '../../../../../components/DocumentoModal'
import { dataBR, lerNumero, moeda, numero, paraCampo, percentual } from '../../../../../components/DocumentoModal/formatos'
import { ROTULO_STATUS_ITEM, calcularItem, salvarItensOrdem, travaItensOrdem, type ItemOrdem as Item, type OrdemDetalhe } from './ordemAdapter'

interface ItemOrdemProps {
  ordem: OrdemDetalhe
  item: Item
  numeroItem: number
  modo: 'ver' | 'editar'
  abrirBusca: (entidade: string, aoEscolher: (id: string, display: string) => void) => void
  marcarSujo: (sujo: boolean) => void
  onEditar: () => void
  onVoltar: () => void
  onSalvo: () => void
}

export default function ItemOrdem(props: ItemOrdemProps) {
  return props.modo === 'ver' ? <ItemLeitura {...props} /> : <ItemFormulario {...props} />
}

function Totais({ quantidade, precoUnitario, aliquotaIpi }: { quantidade: number; precoUnitario: number; aliquotaIpi: number }) {
  const c = calcularItem({ quantidade, precoUnitario, aliquotaIpi })
  return (
    <dl className="doc-totais">
      <div>
        <dt>
          {numero(quantidade)} × {moeda(precoUnitario)}
        </dt>
        <dd>{moeda(c.bruto)}</dd>
      </div>
      <div>
        <dt>IPI ({percentual(aliquotaIpi)}, somado)</dt>
        <dd>{moeda(c.ipi)}</dd>
      </div>
      <div className="is-total">
        <dt>Subtotal do item</dt>
        <dd>{moeda(c.subtotal)}</dd>
      </div>
    </dl>
  )
}

function ItemLeitura({ ordem, item, numeroItem, onEditar, onVoltar }: ItemOrdemProps) {
  const [historico, setHistorico] = useState(false)
  const podeEditar = !travaItensOrdem(ordem) && item.status !== 'cancelado'
  return (
    <>
      <CamposLeitura
        campos={[
          { rotulo: 'Situação', valor: <StatusPill label={ROTULO_STATUS_ITEM[item.status]} type={item.status === 'cancelado' ? 'neutral' : item.status === 'atendido' ? 'success' : 'warning'} /> },
          { rotulo: 'Condição de pagamento', valor: item.condicaoRotulo },
          { rotulo: 'Prazo de entrega', valor: item.prazo === null ? '' : `${item.prazo} dias`, numerico: true },
          { rotulo: 'Entrega prevista', valor: dataBR(item.dataEntregaPrevista), numerico: true },
          { rotulo: 'ICMS (incluso no preço)', valor: percentual(item.aliquotaIcms), numerico: true },
          { rotulo: 'CFOP', valor: item.cfop, numerico: true },
          { rotulo: 'Complemento', valor: item.complemento, largo: true },
        ]}
      />
      <Totais quantidade={item.quantidade} precoUnitario={item.precoUnitario} aliquotaIpi={item.aliquotaIpi} />

      <RodapeDocumento>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-secondary" onClick={onVoltar}>
            Fechar
          </button>
          <button type="button" className="btn-secondary" onClick={() => setHistorico(true)}>
            Histórico do item
          </button>
        </div>
        {podeEditar && (
          <button type="button" className="btn-primary" onClick={onEditar}>
            Editar item
          </button>
        )}
      </RodapeDocumento>

      {historico && (
        <HistoryModal
          isOpen
          onClose={() => setHistorico(false)}
          title={`Histórico do item ${numeroItem} da ${ordem.codigo}`}
          entity="ordem_compra_item"
          entityId={item.id}
        />
      )}
    </>
  )
}

type Campos = 'quantidade' | 'preco' | 'icms' | 'ipi' | 'prazo' | 'cfop'

function ItemFormulario({ ordem, item, abrirBusca, marcarSujo, onVoltar, onSalvo }: ItemOrdemProps) {
  const [v, setV] = useState({
    quantidade: paraCampo(item.quantidade),
    preco: paraCampo(item.precoUnitario, 2),
    icms: paraCampo(item.aliquotaIcms),
    ipi: paraCampo(item.aliquotaIpi),
    prazo: item.prazo === null ? '' : String(item.prazo),
    entrega: item.dataEntregaPrevista,
    cfop: item.cfop,
    complemento: item.complemento,
    condicaoId: item.condicaoId,
    condicaoRotulo: item.condicaoBusca || item.condicaoRotulo,
  })
  const [erros, setErros] = useState<Partial<Record<Campos | 'geral', string>>>({})
  const [salvando, setSalvando] = useState(false)

  const set = (campo: keyof typeof v, valor: string) => {
    marcarSujo(true)
    setV((atual) => ({ ...atual, [campo]: valor }))
  }

  const qtd = lerNumero(v.quantidade)
  const preco = lerNumero(v.preco)
  const ipi = v.ipi.trim() === '' ? 0 : lerNumero(v.ipi)

  const salvar = async () => {
    const e: typeof erros = {}
    if (!Number.isFinite(qtd) || qtd <= 0) e.quantidade = 'Informe uma quantidade maior que zero.'
    if (!Number.isFinite(preco) || preco <= 0) e.preco = 'Informe o preço unitário.'
    const icms = v.icms.trim() === '' ? 0 : lerNumero(v.icms)
    if (!Number.isFinite(icms) || icms < 0 || icms > 100) e.icms = 'Entre 0 e 100.'
    if (!Number.isFinite(ipi) || ipi < 0 || ipi > 100) e.ipi = 'Entre 0 e 100.'
    if (v.cfop && !/^\d{4}$/.test(v.cfop)) e.cfop = 'O CFOP tem 4 dígitos.'
    setErros(e)
    if (Object.keys(e).length) return

    const atualizado: Item = {
      ...item,
      quantidade: qtd,
      precoUnitario: preco,
      aliquotaIcms: icms,
      aliquotaIpi: ipi,
      prazo: v.prazo === '' ? null : Number(v.prazo),
      dataEntregaPrevista: v.entrega,
      cfop: v.cfop,
      complemento: v.complemento,
      condicaoId: v.condicaoId,
      condicaoRotulo: v.condicaoRotulo,
    }
    setSalvando(true)
    try {
      await salvarItensOrdem(ordem.id, ordem.itens.map((i) => (i.id === item.id ? atualizado : i)))
      marcarSujo(false)
      onSalvo()
    } catch (err) {
      setErros({ geral: err instanceof Error ? err.message : 'Não foi possível salvar o item.' })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <div className="doc-grade doc-grade--3">
        <FormField label="Quantidade" required inputMode="decimal" value={v.quantidade} onChange={(x) => set('quantidade', x)} error={erros.quantidade} />
        <FormField label="Preço unitário (R$)" required inputMode="decimal" placeholder="0,00" value={v.preco} onChange={(x) => set('preco', x)} error={erros.preco} />
        <FormField
          label="Condição de pagamento"
          type="lookup"
          lookupEntity="condicoesPagamento"
          value={v.condicaoRotulo}
          placeholder="Buscar condição..."
          onChange={(x) => {
            set('condicaoRotulo', x)
            if (!x) set('condicaoId', '')
          }}
          onLookup={() =>
            abrirBusca('condicoesPagamento', (id, display) => {
              set('condicaoId', id)
              set('condicaoRotulo', display)
            })
          }
          onLookupMatch={(id) => id && setV((a) => ({ ...a, condicaoId: id }))}
        />
        <FormField label="ICMS (%) incluso no preço" inputMode="decimal" value={v.icms} onChange={(x) => set('icms', x)} error={erros.icms} />
        <FormField label="IPI (%) somado" inputMode="decimal" value={v.ipi} onChange={(x) => set('ipi', x)} error={erros.ipi} />
        <FormField label="CFOP" inputMode="numeric" placeholder="Ex.: 1102" value={v.cfop} onChange={(x) => set('cfop', x.replace(/\D/g, '').slice(0, 4))} error={erros.cfop} />
        <FormField label="Prazo de entrega (dias)" inputMode="numeric" value={v.prazo} onChange={(x) => set('prazo', x.replace(/\D/g, ''))} />
        <FormField label="Entrega prevista" type="date" value={v.entrega} onChange={(x) => set('entrega', x)} />
        <FormField className="is-wide" label="Complemento" placeholder="Especificação, marca, embalagem..." value={v.complemento} onChange={(x) => set('complemento', x)} />
      </div>

      <Totais quantidade={Number.isFinite(qtd) ? qtd : 0} precoUnitario={Number.isFinite(preco) ? preco : 0} aliquotaIpi={Number.isFinite(ipi) ? ipi : 0} />

      {erros.geral && (
        <AvisoDocumento tipo="erro" titulo="O item não foi salvo.">
          {erros.geral}
        </AvisoDocumento>
      )}

      <RodapeDocumento>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-secondary" onClick={onVoltar} disabled={salvando}>
            Cancelar
          </button>
        </div>
        <button type="button" className="btn-primary" onClick={() => void salvar()} disabled={salvando}>
          {salvando ? 'Salvando...' : 'Salvar item'}
        </button>
      </RodapeDocumento>
    </>
  )
}

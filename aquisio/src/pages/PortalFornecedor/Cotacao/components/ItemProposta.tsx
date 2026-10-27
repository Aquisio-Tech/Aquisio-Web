import { useId, useState } from 'react'
import StatusPill from '../../../../components/StatusPill'
import { calcularItem, formatBRL, formatDecimalBR, parseDecimalBR, situacaoItem, validarItem } from '../proposta'
import type { CondicaoPagamentoOption, FormaDestaqueTributos, PropostaItem } from '../types'
import CampoNumero from './CampoNumero'
import { CampoSelecao, CampoTexto } from './Campos'

interface ItemPropostaProps {
  item: PropostaItem
  numero: number
  total: number
  condicoes: CondicaoPagamentoOption[]
  formaDestaque: FormaDestaqueTributos
  onChange: (id: number, campo: keyof PropostaItem, valor: string | boolean) => void
  mostrarErros: boolean
  bloqueado: boolean
}

const SITUACAO = {
  pendente: { label: 'Pendente', type: 'warning' as const },
  pronto: { label: 'Preenchido', type: 'success' as const },
  nao_fornece: { label: 'Não fornecido', type: 'neutral' as const },
}

function resumoTributos(item: PropostaItem): string {
  const partes: string[] = []
  const add = (rotulo: string, valor: string, sufixo: string) => {
    if (valor.trim() === '') return
    const num = parseDecimalBR(valor)
    if (Number.isNaN(num)) return
    if (num === 0 && sufixo === 'R$') return
    partes.push(sufixo === 'R$' ? `${rotulo} ${formatBRL(num)}` : `${rotulo} ${formatDecimalBR(num)}%`)
  }
  add('ICMS', item.aliquotaIcms, '%')
  add('IPI', item.aliquotaIpi, '%')
  add('PIS', item.aliquotaPis, '%')
  add('COFINS', item.aliquotaCofins, '%')
  add('desconto', item.valorDesconto, 'R$')
  add('frete', item.valorFrete, 'R$')
  add('outras', item.taxasAdicionais, 'R$')
  return partes.length ? partes.join(', ') : 'Nada informado'
}

/**
 * Cartão de um item da cotação. Substitui a antiga tabela de 11 colunas de inputs:
 * os campos essenciais (preço, quantidade, prazo, condição) ficam sempre visíveis e
 * tributos/desconto/despesas ficam num bloco recolhível com o resumo do que foi informado.
 */
export default function ItemProposta({
  item,
  numero,
  total,
  condicoes,
  formaDestaque,
  onChange,
  mostrarErros,
  bloqueado,
}: ItemPropostaProps) {
  const uid = useId()
  const [extrasAbertos, setExtrasAbertos] = useState(false)
  const situacao = situacaoItem(item)
  const erros = mostrarErros ? validarItem(item) : {}
  const calc = calcularItem(item, formaDestaque)
  const tituloId = `item-${uid}-titulo`
  const extrasId = `item-${uid}-extras`
  const set = (campo: keyof PropostaItem) => (valor: string) => onChange(item.id, campo, valor)

  const condicaoSugerida = condicoes.find((c) => String(c.id) === item.condicaoSugeridaId)
  const opcoesCondicao = condicoes.map((c) => ({ value: String(c.id), label: c.descricao || c.codigo }))
  const mostrarExtras = extrasAbertos || Boolean(erros.aliquotas)

  return (
    <article
      id={`item-proposta-${item.id}`}
      className={`sp-item sp-item--${situacao}${Object.keys(erros).length ? ' sp-item--invalid' : ''}`}
      aria-labelledby={tituloId}
    >
      <header className="sp-item__head">
        <div className="sp-item__head-top">
          <div className="sp-item__title">
            <div className="sp-item__badge-row">
              <span className="sp-item__number-pill">Item {numero} de {total}</span>
              {item.codigo && <span className="sp-item__code">Cód: {item.codigo}</span>}
            </div>
            <h3 id={tituloId} className="sp-item__product-name">{item.produtoNome}</h3>
          </div>
          <StatusPill label={SITUACAO[situacao].label} type={SITUACAO[situacao].type} className="sp-item__status" />
        </div>

        <div className="sp-item__requested-info">
          <div className="sp-item__info-chip">
            <span className="sp-item__chip-label">Quantidade solicitada:</span>
            <strong className="sp-item__chip-value sp-num">
              {formatDecimalBR(item.quantidadeSolicitada, 0, 6)} {item.unidade}
            </strong>
          </div>
          {item.prazoSugerido && (
            <div className="sp-item__info-chip">
              <span className="sp-item__chip-label">Prazo desejado:</span>
              <strong className="sp-item__chip-value">{item.prazoSugerido} dias</strong>
            </div>
          )}
          {condicaoSugerida && (
            <div className="sp-item__info-chip">
              <span className="sp-item__chip-label">Condição sugerida:</span>
              <strong className="sp-item__chip-value">{condicaoSugerida.descricao || condicaoSugerida.codigo}</strong>
            </div>
          )}
        </div>
      </header>

      <div className="sp-item__choice-bar">
        <span className="sp-item__choice-label">Disponibilidade deste item:</span>
        <div className="sp-segmented-control" role="radiogroup" aria-label="Disponibilidade">
          <button
            type="button"
            className={`sp-segmented-btn ${item.disponivel ? 'is-active' : ''}`}
            onClick={() => !bloqueado && onChange(item.id, 'disponivel', true)}
            disabled={bloqueado}
          >
            <span className="sp-segmented-dot is-success" />
            Vou fornecer
          </button>
          <button
            type="button"
            className={`sp-segmented-btn ${!item.disponivel ? 'is-active is-declined' : ''}`}
            onClick={() => !bloqueado && onChange(item.id, 'disponivel', false)}
            disabled={bloqueado}
          >
            <span className="sp-segmented-dot is-neutral" />
            Não tenho este item
          </button>
        </div>
      </div>

      {item.disponivel ? (
        <>
          <div className="sp-item__grid">
            <CampoNumero
              label="Preço unitário"
              tipo="dinheiro"
              prefixo="R$"
              obrigatorio
              value={item.precoUnitario}
              onChange={set('precoUnitario')}
              erro={erros.precoUnitario}
              readOnly={bloqueado}
            />
            <CampoNumero
              label="Quantidade ofertada"
              tipo="quantidade"
              sufixo={item.unidade}
              obrigatorio
              value={item.quantidadeDisponivel}
              onChange={set('quantidadeDisponivel')}
              erro={erros.quantidadeDisponivel}
              readOnly={bloqueado}
            />
            <CampoNumero
              label="Prazo de entrega"
              tipo="inteiro"
              sufixo="dias"
              obrigatorio
              value={item.prazoEntrega}
              onChange={set('prazoEntrega')}
              erro={erros.prazoEntrega}
              readOnly={bloqueado}
            />
            <CampoSelecao
              label="Condição de pagamento"
              obrigatorio
              value={item.condicaoPagamentoId}
              onChange={set('condicaoPagamentoId')}
              opcoes={opcoesCondicao}
              erro={erros.condicaoPagamentoId}
              readOnly={bloqueado}
            />
            <CampoTexto
              className="sp-span-2"
              label="Modelo ou marca ofertada"
              placeholder="Ex.: Latitude 5440, Core i7-1355U"
              value={item.modeloOfertado}
              onChange={set('modeloOfertado')}
              maxLength={255}
              readOnly={bloqueado}
            />
            <CampoTexto
              className="sp-span-2"
              label="Garantia"
              placeholder="Ex.: 12 meses no local"
              value={item.garantia}
              onChange={set('garantia')}
              maxLength={255}
              readOnly={bloqueado}
            />
          </div>

          <div className={`sp-extras${mostrarExtras ? ' is-open' : ''}`}>
            <button
              type="button"
              className="sp-extras__toggle"
              aria-expanded={mostrarExtras}
              aria-controls={extrasId}
              onClick={() => setExtrasAbertos((aberto) => !aberto)}
            >
              <svg className="sp-extras__chev" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sp-extras__label">Tributos, desconto e despesas</span>
              {!mostrarExtras && <span className="sp-extras__summary">{resumoTributos(item)}</span>}
            </button>

            {mostrarExtras && (
              <div id={extrasId} className="sp-extras__body">
                <p className="sp-extras__hint">
                  {formaDestaque === 'inclusos'
                    ? 'ICMS, PIS e COFINS estão inclusos no preço unitário e servem só como informação. O IPI é somado ao total.'
                    : 'Todos os tributos informados são somados ao preço unitário.'}{' '}
                  Você pode mudar isso em Condições gerais.
                </p>
                <div className="sp-item__grid sp-item__grid--tight">
                  <CampoNumero label="ICMS" tipo="percentual" sufixo="%" value={item.aliquotaIcms} onChange={set('aliquotaIcms')} readOnly={bloqueado} />
                  <CampoNumero label="IPI" tipo="percentual" sufixo="%" value={item.aliquotaIpi} onChange={set('aliquotaIpi')} readOnly={bloqueado} />
                  <CampoNumero label="PIS" tipo="percentual" sufixo="%" value={item.aliquotaPis} onChange={set('aliquotaPis')} readOnly={bloqueado} />
                  <CampoNumero label="COFINS" tipo="percentual" sufixo="%" value={item.aliquotaCofins} onChange={set('aliquotaCofins')} readOnly={bloqueado} />
                  <CampoNumero label="Desconto no item" tipo="dinheiro" prefixo="R$" value={item.valorDesconto} onChange={set('valorDesconto')} readOnly={bloqueado} />
                  <CampoNumero label="Frete do item" tipo="dinheiro" prefixo="R$" value={item.valorFrete} onChange={set('valorFrete')} readOnly={bloqueado} />
                  <CampoNumero label="Outras despesas" tipo="dinheiro" prefixo="R$" value={item.taxasAdicionais} onChange={set('taxasAdicionais')} readOnly={bloqueado} />
                </div>
                {erros.aliquotas && <p className="sp-field__error">{erros.aliquotas}</p>}
                <CampoTexto
                  label="Observação do item"
                  placeholder="Part number, embalagem, entrega parcial..."
                  value={item.observacao}
                  onChange={set('observacao')}
                  maxLength={1000}
                  readOnly={bloqueado}
                />
              </div>
            )}
          </div>

          <footer className="sp-item__foot" aria-live="polite">
            <span className="sp-item__calc sp-num">
              {calc.quantidade > 0 && calc.preco > 0 ? (
                <>
                  {formatDecimalBR(calc.quantidade, 0, 6)} × {formatBRL(calc.preco)}
                  {calc.desconto > 0 && <> − {formatBRL(calc.desconto)} desc.</>}
                  {calc.tributosSomados > 0 && <> + {formatBRL(calc.tributosSomados)} {formaDestaque === 'inclusos' ? 'IPI' : 'tributos'}</>}
                  {calc.frete + calc.taxas > 0 && <> + {formatBRL(calc.frete + calc.taxas)} frete e despesas</>}
                </>
              ) : (
                'Preencha preço e quantidade para ver o subtotal.'
              )}
            </span>
            <span className="sp-item__subtotal">
              <span>Subtotal</span>
              <strong className="sp-num">{formatBRL(calc.subtotal)}</strong>
            </span>
          </footer>
        </>
      ) : (
        <div className="sp-item__skip">
          <p>Este item fica fora do total da proposta.</p>
          <CampoTexto
            label="Quer explicar? (opcional)"
            placeholder="Ex.: sem estoque até dezembro, posso oferecer similar"
            value={item.observacao}
            onChange={set('observacao')}
            maxLength={1000}
            readOnly={bloqueado}
          />
        </div>
      )}
    </article>
  )
}

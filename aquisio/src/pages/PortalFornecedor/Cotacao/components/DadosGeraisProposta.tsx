import { maskCnpj } from '../../../../utils/masks'
import { amanhaISO } from '../proposta'
import type { DadosGeraisPropostaForm, ErrosGerais, FormaDestaqueTributos, TransportadoraOption } from '../types'
import { CampoSelecao, CampoTexto } from './Campos'

interface DadosGeraisPropostaProps {
  formGeral: DadosGeraisPropostaForm
  onChange: (updated: DadosGeraisPropostaForm) => void
  transportadoras: TransportadoraOption[]
  transportadoraRecomendadaId?: string
  transportadoraRecomendadaNome?: string
  transportadoraRecomendadaCnpj?: string
  erros: ErrosGerais
  bloqueado?: boolean
}

const MODALIDADES = [
  { value: 'cif', label: 'CIF, frete por conta do fornecedor' },
  { value: 'fob', label: 'FOB, frete por conta do comprador' },
  { value: 'terceiros', label: 'Por conta de terceiros' },
  { value: 'sem_frete', label: 'Sem frete, retirada no local' },
]

const FORMAS: { value: FormaDestaqueTributos; titulo: string; texto: string }[] = [
  {
    value: 'inclusos',
    titulo: 'ICMS, PIS e COFINS inclusos no preço',
    texto: 'Padrão da NF-e. Só o IPI é somado ao total.',
  },
  {
    value: 'somados',
    titulo: 'Todos os tributos somados ao preço',
    texto: 'Use se os seus preços unitários estão sem nenhum tributo.',
  },
]

/**
 * Dados que valem para a resposta inteira (RF12, nível do convite): frete, transportadora,
 * validade, forma de destaque dos tributos e observações. A condição de pagamento NÃO fica
 * aqui: é por item.
 */
export default function DadosGeraisProposta({
  formGeral,
  onChange,
  transportadoras,
  transportadoraRecomendadaId,
  transportadoraRecomendadaNome,
  transportadoraRecomendadaCnpj,
  erros,
  bloqueado = false,
}: DadosGeraisPropostaProps) {
  const set = <K extends keyof DadosGeraisPropostaForm>(campo: K, valor: DadosGeraisPropostaForm[K]) =>
    onChange({ ...formGeral, [campo]: valor })

  const semFrete = formGeral.modalidadeFrete === 'sem_frete'
  const usandoRecomendada =
    !!transportadoraRecomendadaNome &&
    (formGeral.transportadoraId
      ? formGeral.transportadoraId === transportadoraRecomendadaId
      : formGeral.transportadoraNome === transportadoraRecomendadaNome)

  const usarRecomendada = () =>
    onChange({
      ...formGeral,
      transportadoraId: transportadoraRecomendadaId || '',
      transportadoraNome: transportadoraRecomendadaNome || '',
      transportadoraCnpj: transportadoraRecomendadaCnpj ? maskCnpj(transportadoraRecomendadaCnpj) : '',
    })

  return (
    <section className="sp-panel" aria-labelledby="sp-gerais-title">
      <header className="sp-panel__head">
        <h2 id="sp-gerais-title">Condições gerais</h2>
        <p>Valem para a proposta inteira.</p>
      </header>

      <div className="sp-gerais__grid">
        <CampoSelecao
          label="Frete"
          obrigatorio
          value={formGeral.modalidadeFrete}
          onChange={(v) => set('modalidadeFrete', v)}
          opcoes={MODALIDADES}
          erro={erros.modalidadeFrete}
          readOnly={bloqueado}
        />
        <CampoTexto
          label="Proposta válida até"
          type="date"
          obrigatorio
          min={amanhaISO()}
          value={formGeral.validadeProposta}
          onChange={(v) => set('validadeProposta', v)}
          erro={erros.validadeProposta}
          readOnly={bloqueado}
        />
      </div>

      {!semFrete && (
        <fieldset className="sp-gerais__carrier" disabled={bloqueado}>
          <legend className="sp-field__label">Transportadora</legend>

          {transportadoraRecomendadaNome && (
            <div className={`sp-reco${usandoRecomendada ? ' is-using' : ''}`}>
              <span>
                O comprador indicou <strong>{transportadoraRecomendadaNome}</strong>
                {transportadoraRecomendadaCnpj && <span className="sp-num"> ({maskCnpj(transportadoraRecomendadaCnpj)})</span>}. A indicação
                não obriga.
              </span>
              {!bloqueado &&
                (usandoRecomendada ? (
                  <span className="sp-reco__ok">Em uso</span>
                ) : (
                  <button type="button" className="sp-btn sp-btn--secondary sp-btn--sm" onClick={usarRecomendada}>
                    Usar a indicada
                  </button>
                ))}
            </div>
          )}

          {transportadoras.length > 0 ? (
            <CampoSelecao
              label="Escolha a transportadora"
              value={formGeral.transportadoraId}
              onChange={(id) => {
                const t = transportadoras.find((x) => String(x.id) === id)
                onChange({
                  ...formGeral,
                  transportadoraId: id,
                  transportadoraNome: t?.nome ?? '',
                  transportadoraCnpj: t?.cnpj ? maskCnpj(t.cnpj) : '',
                })
              }}
              opcoes={transportadoras.map((t) => ({ value: String(t.id), label: t.cnpj ? `${t.nome} (${maskCnpj(t.cnpj)})` : t.nome }))}
              placeholder="Nenhuma"
              readOnly={bloqueado}
            />
          ) : (
            <div className="sp-gerais__grid">
              <CampoTexto
                label="Razão social"
                placeholder="Nome da transportadora"
                value={formGeral.transportadoraNome}
                onChange={(v) => onChange({ ...formGeral, transportadoraId: '', transportadoraNome: v })}
                maxLength={255}
                readOnly={bloqueado}
              />
              <CampoTexto
                label="CNPJ"
                placeholder="00.000.000/0000-00"
                inputMode="numeric"
                value={formGeral.transportadoraCnpj}
                onChange={(v) => onChange({ ...formGeral, transportadoraId: '', transportadoraCnpj: maskCnpj(v) })}
                erro={erros.transportadoraCnpj}
                readOnly={bloqueado}
              />
            </div>
          )}
        </fieldset>
      )}

      <fieldset className="sp-forma" disabled={bloqueado}>
        <legend className="sp-field__label">Como os tributos aparecem nos seus preços</legend>
        <div className="sp-forma__opts">
          {FORMAS.map((forma) => (
            <label key={forma.value} className={`sp-forma__opt${formGeral.formaDestaque === forma.value ? ' is-on' : ''}`}>
              <input
                type="radio"
                name="forma-destaque"
                value={forma.value}
                checked={formGeral.formaDestaque === forma.value}
                onChange={() => set('formaDestaque', forma.value)}
              />
              <span>
                <strong>{forma.titulo}</strong>
                <span>{forma.texto}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <CampoTexto
        label="Observações gerais"
        multilinha
        placeholder="Faturamento mínimo, entregas parciais, horário de entrega..."
        value={formGeral.observacao}
        onChange={(v) => set('observacao', v)}
        maxLength={2000}
        readOnly={bloqueado}
      />
    </section>
  )
}

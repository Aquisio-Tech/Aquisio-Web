import { useState } from 'react'
import FormField from '../../../../../components/FormField'
import { formatSystemCode } from '../../../../../components/LookupModal/entityRegistry'
import { AvisoDocumento, CamposLeitura, RodapeDocumento, SecaoDocumento } from '../../../../../components/DocumentoModal'
import { dataBR, lerNumero, moeda, paraCampo } from '../../../../../components/DocumentoModal/formatos'
import { ROTULO_STATUS_OC, criarOrdem, salvarCapaOrdem, type DadosCapaOrdem, type OrdemDetalhe } from './ordemAdapter'

/* ───────────────────────────── Aba "Dados da ordem" ───────────────────────────── */

export function DadosOrdem({ ordem, onEditar }: { ordem: OrdemDetalhe; onEditar?: () => void }) {
  return (
    <>
      <SecaoDocumento
        titulo="Dados da ordem"
        descricao={ordem.status === 'aberto' ? 'A ordem só vai ao fornecedor depois da autorização do gerente de compras (tela Autorizações).' : undefined}
        acoes={
          onEditar && (
            <button type="button" className="btn-secondary" onClick={onEditar}>
              Editar dados
            </button>
          )
        }
      >
        <CamposLeitura
          campos={[
            { rotulo: 'Número', valor: ordem.codigo, numerico: true },
            { rotulo: 'Situação', valor: ROTULO_STATUS_OC[ordem.status] },
            { rotulo: 'Emissão', valor: dataBR(ordem.dataEmissao), numerico: true },
            { rotulo: 'Fornecedor', valor: ordem.fornecedorNome },
            { rotulo: 'Cotação de origem', valor: ordem.cotacaoCodigo || 'Compra direta, sem cotação' },
            { rotulo: 'Comprador responsável', valor: ordem.compradorNome },
            { rotulo: 'Frete', valor: moeda(ordem.valorFrete), numerico: true },
            { rotulo: 'Observação', valor: ordem.observacao, largo: true },
          ]}
        />
      </SecaoDocumento>
    </>
  )
}

/* ───────────────────────────── Criar ou editar a capa ───────────────────────────── */

interface FormularioCapaOrdemProps {
  modo: 'editar' | 'criar'
  ordem: OrdemDetalhe | null
  abrirBusca: (entidade: string, aoEscolher: (id: string, display: string) => void) => void
  marcarSujo: (sujo: boolean) => void
  onCancelar: () => void
  onSalvo: (id: string, criado: boolean) => void
}

export default function FormularioCapaOrdem(props: FormularioCapaOrdemProps) {
  return <CapaFormulario {...props} />
}

function CapaFormulario({ modo, ordem, abrirBusca, marcarSujo, onCancelar, onSalvo }: FormularioCapaOrdemProps) {
  const criando = modo === 'criar'
  const comCotacao = Boolean(ordem?.cotacaoId)
  const [form, setForm] = useState<DadosCapaOrdem>(() =>
    ordem && !criando
      ? { fornecedorId: ordem.fornecedorId, valorFrete: ordem.valorFrete, observacao: ordem.observacao }
      : { fornecedorId: '', valorFrete: 0, observacao: '' },
  )
  const [fornecedorRotulo, setFornecedorRotulo] = useState(() =>
    ordem && !criando && ordem.fornecedorId ? `${formatSystemCode('fornecedores', { id: ordem.fornecedorId })} - ${ordem.fornecedorNome}` : '',
  )
  const [frete, setFrete] = useState(() => paraCampo(ordem && !criando ? ordem.valorFrete : '', 2))
  const [erros, setErros] = useState<Partial<Record<'fornecedor' | 'frete' | 'geral', string>>>({})
  const [salvando, setSalvando] = useState(false)

  const salvar = async () => {
    const e: typeof erros = {}
    if (!form.fornecedorId) e.fornecedor = 'Escolha o fornecedor.'
    const valorFrete = frete.trim() === '' ? 0 : lerNumero(frete)
    if (!Number.isFinite(valorFrete) || valorFrete < 0) e.frete = 'Informe um valor válido (ex.: 120,00).'
    setErros(e)
    if (Object.keys(e).length) return
    const dados = { ...form, valorFrete }
    setSalvando(true)
    try {
      if (criando) {
        const id = await criarOrdem(dados)
        marcarSujo(false)
        onSalvo(id, true)
      } else if (ordem) {
        await salvarCapaOrdem(ordem.id, dados, comCotacao)
        marcarSujo(false)
        onSalvo(ordem.id, false)
      }
    } catch (err) {
      setErros({ geral: err instanceof Error ? err.message : 'Não foi possível salvar a capa.' })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      {criando && (
        <p className="doc-intro">
          Use esta opção para itens de solicitação que seguem direto para ordem, sem cotação. Ordens que nascem de cotação são geradas
          pela própria cotação, com a proposta vencedora.
        </p>
      )}
      <div className="doc-grade">
        <FormField
          label="Fornecedor"
          type="lookup"
          lookupEntity="fornecedores"
          required
          value={fornecedorRotulo}
          disabled={comCotacao}
          description={comCotacao ? `${ordem?.fornecedorNome ?? ''} · definido pela proposta vencedora` : undefined}
          placeholder="Buscar fornecedor..."
          error={erros.fornecedor}
          onChange={(v) => {
            setFornecedorRotulo(v)
            if (!v) setForm((f) => ({ ...f, fornecedorId: '' }))
            marcarSujo(true)
          }}
          onLookup={() =>
            abrirBusca('fornecedores', (id, display) => {
              setFornecedorRotulo(display)
              setForm((f) => ({ ...f, fornecedorId: id }))
              marcarSujo(true)
            })
          }
          onLookupMatch={(id) => id && setForm((f) => ({ ...f, fornecedorId: id }))}
        />
        <FormField
          label="Frete (R$)"
          inputMode="decimal"
          value={frete}
          placeholder="0,00"
          error={erros.frete}
          onChange={(v) => {
            setFrete(v)
            marcarSujo(true)
          }}
        />
        <FormField
          className="is-wide"
          label="Observação"
          type="textarea"
          value={form.observacao}
          placeholder="Ex.: entregar na matriz, horário de recebimento"
          onChange={(v) => {
            setForm((f) => ({ ...f, observacao: v }))
            marcarSujo(true)
          }}
        />
      </div>

      {erros.geral && (
        <AvisoDocumento tipo="erro" titulo="Os dados não foram salvos.">
          {erros.geral}
        </AvisoDocumento>
      )}

      <RodapeDocumento>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-secondary" onClick={onCancelar} disabled={salvando}>
            Cancelar
          </button>
        </div>
        <button type="button" className="btn-primary" onClick={() => void salvar()} disabled={salvando}>
          {salvando ? 'Salvando...' : criando ? 'Criar e incluir itens' : 'Salvar dados'}
        </button>
      </RodapeDocumento>
    </>
  )
}

import { useState } from 'react'
import FormField from '../../../components/FormField'
import { AvisoDocumento, RodapeDocumento } from '../../../components/DocumentoModal'

export interface AlteracaoLote {
  condicaoId: string
  condicaoRotulo: string
  /** null = manter o prazo de cada item. */
  prazo: number | null
}

interface LoteCondicaoPrazoProps {
  itens: { id: string; descricao: string }[]
  rotuloCondicao: string
  rotuloPrazo: string
  abrirBusca: (entidade: string, aoEscolher: (id: string, display: string) => void) => void
  marcarSujo: (sujo: boolean) => void
  onVoltar: () => void
  onAplicar: (alteracao: AlteracaoLote) => Promise<void>
}

/**
 * Define condição de pagamento e prazo para vários itens de uma vez
 * (cotação e ordem de compra). Campo em branco mantém o valor de cada item.
 */
export default function LoteCondicaoPrazo({ itens, rotuloCondicao, rotuloPrazo, abrirBusca, marcarSujo, onVoltar, onAplicar }: LoteCondicaoPrazoProps) {
  const [condicaoId, setCondicaoId] = useState('')
  const [condicaoRotulo, setCondicaoRotulo] = useState('')
  const [prazo, setPrazo] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  const aplicar = async () => {
    if (!condicaoId && prazo.trim() === '') {
      setErro('Escolha uma condição, um prazo ou os dois.')
      return
    }
    setSalvando(true)
    setErro(null)
    try {
      await onAplicar({ condicaoId, condicaoRotulo, prazo: prazo.trim() === '' ? null : Number(prazo) })
      marcarSujo(false)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <p className="doc-intro">
        Vale para {itens.length} {itens.length === 1 ? 'item' : 'itens'}. Campo deixado em branco mantém o valor atual de cada item.
      </p>
      <ul className="doc-confirma-lista">
        {itens.map((i) => (
          <li key={i.id}>{i.descricao}</li>
        ))}
      </ul>
      <div className="doc-grade">
        <FormField
          label={rotuloCondicao}
          type="lookup"
          lookupEntity="condicoesPagamento"
          value={condicaoRotulo}
          placeholder="Buscar condição..."
          onChange={(v) => {
            setCondicaoRotulo(v)
            if (!v) setCondicaoId('')
            marcarSujo(true)
          }}
          onLookup={() =>
            abrirBusca('condicoesPagamento', (id, display) => {
              setCondicaoId(id)
              setCondicaoRotulo(display)
              marcarSujo(true)
            })
          }
          onLookupMatch={(id) => id && setCondicaoId(id)}
        />
        <FormField
          label={rotuloPrazo}
          inputMode="numeric"
          value={prazo}
          onChange={(v) => {
            setPrazo(v.replace(/\D/g, ''))
            marcarSujo(true)
          }}
        />
      </div>
      {erro && <AvisoDocumento tipo="erro">{erro}</AvisoDocumento>}
      <RodapeDocumento>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-secondary" onClick={onVoltar} disabled={salvando}>
            Cancelar
          </button>
        </div>
        <button type="button" className="btn-primary" onClick={() => void aplicar()} disabled={salvando}>
          {salvando ? 'Salvando...' : 'Aplicar aos itens'}
        </button>
      </RodapeDocumento>
    </>
  )
}

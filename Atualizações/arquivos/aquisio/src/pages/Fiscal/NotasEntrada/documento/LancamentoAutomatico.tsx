import { useMemo, useState } from 'react'
import { AvisoDocumento, RodapeDocumento } from '../../../../components/DocumentoModal'
import { moeda, numero, percentual } from '../../../../components/DocumentoModal/formatos'
import { ordensDosItens } from './ItensNota'
import { salvarItensNota, sugerirLancamentos, type ContextoLancamento, type NotaDetalhe } from './notaAdapter'

interface LancamentoAutomaticoProps {
  nota: NotaDetalhe
  contexto: ContextoLancamento
  onVoltar: () => void
  onLancado: (mensagem: string) => void
}

const FMT = { moeda, numero: (n: number) => numero(n), percentual }

/**
 * Mostra o que será lançado sem intervenção (mesmo produto, saldo suficiente,
 * preço e tributos iguais) e grava tudo de uma vez depois da confirmação.
 */
export default function LancamentoAutomatico({ nota, contexto, onVoltar, onLancado }: LancamentoAutomaticoProps) {
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const pares = useMemo(() => sugerirLancamentos(nota.itens, contexto.candidatos, FMT), [nota.itens, contexto.candidatos])
  const pendentes = nota.itens.filter((i) => !i.ocItemId)
  const ficam = pendentes.filter((i) => !pares.some((p) => p.item.id === i.id))
  const semProduto = ficam.filter((i) => !i.produtoId).length

  const confirmar = async () => {
    setSalvando(true)
    setErro(null)
    try {
      const vinculo = new Map(pares.map((p) => [p.item.id, p.alvo.id]))
      const itens = nota.itens.map((i) => (vinculo.has(i.id) ? { ...i, ocItemId: vinculo.get(i.id) ?? '' } : i))
      await salvarItensNota(nota, itens, ordensDosItens(itens, contexto))
      const faltam = itens.filter((i) => !i.ocItemId).length
      onLancado(
        faltam === 0
          ? `${pares.length} ${pares.length === 1 ? 'item lançado' : 'itens lançados'}. A nota foi lançada.`
          : `${pares.length} ${pares.length === 1 ? 'item lançado' : 'itens lançados'}. Faltam ${faltam} para conferir.`,
      )
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível lançar os itens.')
      setSalvando(false)
    }
  }

  return (
    <>
      {pares.length === 0 ? (
        <AvisoDocumento tipo="info" titulo="Nenhum item pode ser lançado automaticamente.">
          O lançamento automático só vincula item com produto identificado, saldo suficiente e mesmo preço e tributos da ordem. Lance os itens um a um
          para conferir as diferenças.
        </AvisoDocumento>
      ) : (
        <>
          <p className="doc-intro">
            {pares.length} de {pendentes.length} {pendentes.length === 1 ? 'item pendente' : 'itens pendentes'} batem com a ordem de compra em
            produto, preço e tributos. Confira e confirme.
          </p>
          <div className="doc-lista">
            <div className="doc-lista__tabela">
              <table>
                <thead>
                  <tr>
                    <th>Item da nota</th>
                    <th>Item da ordem</th>
                    <th style={{ textAlign: 'right' }}>Quantidade</th>
                    <th style={{ textAlign: 'right' }}>Saldo da ordem</th>
                    <th style={{ textAlign: 'right' }}>Preço unit.</th>
                  </tr>
                </thead>
                <tbody>
                  {pares.map(({ item, alvo }) => (
                    <tr key={item.id}>
                      <td>
                        {item.numeroXml}. {item.descricao}
                        <span className="doc-lista__sub">
                          {item.produtoCodigo} {item.produtoNome}
                        </span>
                      </td>
                      <td>
                        {alvo.ordemCodigo}, item {alvo.numeroNaOrdem}
                        <span className="doc-lista__sub">{alvo.produtoNome}</span>
                      </td>
                      <td className="doc-num" style={{ textAlign: 'right' }}>
                        {numero(item.quantidade)} {item.unidade}
                      </td>
                      <td className="doc-num" style={{ textAlign: 'right' }}>
                        {numero(alvo.saldo)}
                      </td>
                      <td className="doc-num" style={{ textAlign: 'right' }}>
                        {moeda(item.precoUnitario)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {ficam.length > 0 && (
        <p className="doc-nota">
          {ficam.length} {ficam.length === 1 ? 'item fica' : 'itens ficam'} para lançamento manual
          {semProduto > 0 ? ` (${semProduto} sem produto identificado)` : ''}: {ficam.map((i) => i.numeroXml).join(', ')}.
        </p>
      )}

      {erro && (
        <AvisoDocumento tipo="erro" titulo="Nada foi lançado.">
          {erro}
        </AvisoDocumento>
      )}

      <RodapeDocumento>
        <div className="doc-rodape__lado">
          <button type="button" className="btn-secondary" onClick={onVoltar} disabled={salvando}>
            Cancelar
          </button>
        </div>
        {pares.length > 0 && (
          <button type="button" className="btn-primary" onClick={() => void confirmar()} disabled={salvando}>
            {salvando ? 'Lançando...' : `Lançar ${pares.length} ${pares.length === 1 ? 'item' : 'itens'}`}
          </button>
        )}
      </RodapeDocumento>
    </>
  )
}

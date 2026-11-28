import { useState } from 'react'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import StatusPill from '../../../../components/StatusPill'
import { AvisoDocumento, ListaFilha } from '../../../../components/DocumentoModal'
import { moeda, numero, percentual } from '../../../../components/DocumentoModal/formatos'
import { salvarItensNota, type ContextoLancamento, type ItemNota, type NotaDetalhe } from './notaAdapter'

interface ItensNotaProps {
  nota: NotaDetalhe
  contexto: ContextoLancamento | null
  erroContexto: string | null
  onTentarContexto: () => void
  onAbrirItem: (id: string, modo: 'ver' | 'identificar') => void
  onLancar: (id: string) => void
  onAutomatico: () => void
  onAlterado: (mensagem: string) => void
}

/** Ordens que continuam vinculadas depois de uma alteração nos itens. */
export function ordensDosItens(itens: ItemNota[], contexto: ContextoLancamento): string[] {
  return itens.filter((i) => i.ocItemId).map((i) => contexto.referencias[i.ocItemId]?.ordemId ?? '')
}

export default function ItensNota({
  nota,
  contexto,
  erroContexto,
  onTentarContexto,
  onAbrirItem,
  onLancar,
  onAutomatico,
  onAlterado,
}: ItensNotaProps) {
  const [desfazendo, setDesfazendo] = useState<ItemNota[] | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const cancelada = nota.status === 'cancelada'
  const pendentes = nota.itens.filter((i) => !i.ocItemId)
  const semProduto = pendentes.filter((i) => !i.produtoId)

  const confirmarDesfazer = async () => {
    if (!desfazendo || !contexto) return
    const ids = new Set(desfazendo.map((i) => i.id))
    const n = desfazendo.length
    setDesfazendo(null)
    setSalvando(true)
    setErro(null)
    try {
      const itens = nota.itens.map((i) => (ids.has(i.id) ? { ...i, ocItemId: '' } : i))
      await salvarItensNota(nota, itens, ordensDosItens(itens, contexto))
      onAlterado(n === 1 ? 'Lançamento desfeito.' : `${n} lançamentos desfeitos.`)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível desfazer o lançamento.')
    } finally {
      setSalvando(false)
    }
  }

  const refOrdem = (i: ItemNota) => {
    if (!i.ocItemId) return '—'
    const ref = contexto?.referencias[i.ocItemId]
    return ref ? (
      <>
        {ref.ordemCodigo}
        <span className="doc-lista__sub">item {ref.numeroNaOrdem}</span>
      </>
    ) : (
      `Item de ordem #${i.ocItemId}`
    )
  }

  return (
    <>
      {cancelada && <AvisoDocumento tipo="aviso">A nota está cancelada; os itens ficam só para consulta.</AvisoDocumento>}
      {erroContexto && (
        <AvisoDocumento
          tipo="erro"
          titulo="Não foi possível carregar as ordens de compra."
          acao={
            <button type="button" className="btn-secondary" onClick={onTentarContexto}>
              Tentar novamente
            </button>
          }
        >
          {erroContexto}
        </AvisoDocumento>
      )}
      {erro && (
        <AvisoDocumento tipo="erro" titulo="Os itens não foram salvos.">
          {erro}
        </AvisoDocumento>
      )}

      <ListaFilha
        linhas={nota.itens}
        obterId={(i) => i.id}
        somenteLeitura={cancelada || salvando || !contexto}
        descreverLinha={(i) => `item ${i.numeroXml}, ${i.descricao}`}
        onAbrir={(i) => onAbrirItem(i.id, 'ver')}
        ferramentas={
          !cancelada &&
          pendentes.length > 0 && (
            <button type="button" className="btn-primary" onClick={onAutomatico} disabled={!contexto}>
              Lançar automaticamente
            </button>
          )
        }
        exportar={{
          nomeArquivo: `nf-${(nota.numero || nota.id).toLowerCase()}-itens.xlsx`,
          nomeAba: 'Itens',
          cabecalho: ['Nº XML', 'Descrição na Nota', 'Código Produto', 'Produto Vinculado', 'Quantidade', 'Unidade', 'V. Unitário', 'IPI (%)', 'Subtotal', 'Ordem de Compra', 'Situação'],
          linha: (i) => {
            const ref = i.ocItemId ? contexto?.referencias[i.ocItemId] : undefined
            return [
              i.numeroXml,
              i.descricao,
              i.produtoCodigo || '—',
              i.produtoId ? i.produtoNome : 'Produto não identificado',
              i.quantidade,
              i.unidade,
              moeda(i.precoUnitario),
              i.aliquotaIpi,
              moeda(i.subtotal),
              !i.ocItemId ? '—' : ref ? `${ref.ordemCodigo} (item ${ref.numeroNaOrdem})` : `Item de ordem #${i.ocItemId}`,
              i.ocItemId ? 'Lançado' : 'Não lançado',
            ]
          },
        }}
        colunas={[
          { chave: 'n', titulo: 'Nº', largura: '56px', render: (i) => i.numeroXml },
          {
            chave: 'descricao',
            titulo: 'Descrição na nota',
            render: (i) => (
              <>
                {i.descricao}
                {i.produtoId ? (
                  <span className="doc-lista__sub">
                    {i.produtoCodigo} {i.produtoNome}
                  </span>
                ) : (
                  <span className="doc-lista__sub doc-falta">Produto não identificado</span>
                )}
              </>
            ),
          },
          { chave: 'qtd', titulo: 'Quantidade', alinhar: 'right', render: (i) => `${numero(i.quantidade)} ${i.unidade}` },
          { chave: 'preco', titulo: 'V. unitário', alinhar: 'right', render: (i) => moeda(i.precoUnitario) },
          { chave: 'ipi', titulo: 'IPI', alinhar: 'right', render: (i) => percentual(i.aliquotaIpi) },
          { chave: 'subtotal', titulo: 'Subtotal', alinhar: 'right', render: (i) => moeda(i.subtotal) },
          { chave: 'ordem', titulo: 'Ordem de compra', render: refOrdem },
          {
            chave: 'situacao',
            titulo: 'Situação',
            render: (i) => <StatusPill label={i.ocItemId ? 'Lançado' : 'Não lançado'} type={i.ocItemId ? 'success' : 'warning'} />,
          },
        ]}
        acoesLinha={[
          { rotulo: 'Lançar', altera: true, visivel: (i) => !i.ocItemId, onClick: (i) => onLancar(i.id) },
          {
            rotulo: 'Identificar produto',
            altera: true,
            visivel: (i) => !i.ocItemId && !i.produtoId,
            onClick: (i) => onAbrirItem(i.id, 'identificar'),
          },
          { rotulo: 'Desfazer', altera: true, visivel: (i) => Boolean(i.ocItemId), onClick: (i) => setDesfazendo([i]) },
        ]}
        acoesLote={[
          {
            rotulo: 'Desfazer lançamento',
            onClick: (ids) => {
              const alvo = nota.itens.filter((i) => ids.includes(i.id) && i.ocItemId)
              if (alvo.length) setDesfazendo(alvo)
            },
          },
        ]}
        vazio="Esta nota não tem itens."
      />

      <ConfirmDialog
        isOpen={desfazendo !== null}
        title={desfazendo && desfazendo.length > 1 ? `Desfazer ${desfazendo.length} lançamentos?` : 'Desfazer o lançamento?'}
        message="O item da nota volta a ficar sem ordem de compra, o saldo do item da ordem é devolvido e a nota volta para conferência."
        confirmLabel="Desfazer lançamento"
        cancelLabel="Voltar"
        isDestructive
        onConfirm={() => void confirmarDesfazer()}
        onCancel={() => setDesfazendo(null)}
      >
        {desfazendo && (
          <ul className="doc-confirma-lista">
            {desfazendo.map((i) => {
              const ref = contexto?.referencias[i.ocItemId]
              return (
                <li key={i.id}>
                  Item {i.numeroXml}, {i.descricao}
                  {ref && ` → ${ref.ordemCodigo}, item ${ref.numeroNaOrdem}`}
                </li>
              )
            })}
          </ul>
        )}
      </ConfirmDialog>
    </>
  )
}

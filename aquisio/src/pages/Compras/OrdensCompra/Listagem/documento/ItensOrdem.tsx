import { useState } from 'react'
import ConfirmDialog from '../../../../../components/ConfirmDialog'
import StatusPill from '../../../../../components/StatusPill'
import { AvisoDocumento, ListaFilha } from '../../../../../components/DocumentoModal'
import { moeda, numero, percentual } from '../../../../../components/DocumentoModal/formatos'
import { ROTULO_STATUS_ITEM, calcularItem, salvarItensOrdem, travaItensOrdem, type ItemOrdem, type OrdemDetalhe } from './ordemAdapter'

interface ItensOrdemProps {
  ordem: OrdemDetalhe
  onAbrirItem: (id: string, modo: 'ver' | 'editar') => void
  onIncluir: () => void
  onAlterarEmLote: (ids: string[]) => void
  onAlterado: (mensagem: string) => void
}

const TIPO_ITEM = { pendente: 'warning', parcial: 'info', atendido: 'success', cancelado: 'neutral' } as const

export default function ItensOrdem({ ordem, onAbrirItem, onIncluir, onAlterarEmLote, onAlterado }: ItensOrdemProps) {
  const [cancelando, setCancelando] = useState<ItemOrdem[] | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const trava = travaItensOrdem(ordem)
  const direta = !ordem.cotacaoId
  const semPreco = ordem.itens.filter((i) => i.status !== 'cancelado' && i.precoUnitario <= 0)

  const gravar = async (itens: ItemOrdem[], mensagem: string) => {
    setSalvando(true)
    setErro(null)
    try {
      await salvarItensOrdem(ordem.id, itens)
      onAlterado(mensagem)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar os itens.')
    } finally {
      setSalvando(false)
    }
  }

  const confirmarCancelamento = async () => {
    if (!cancelando) return
    const ids = new Set(cancelando.map((i) => i.id))
    const n = cancelando.length
    setCancelando(null)
    await gravar(
      ordem.itens.map((i) => (ids.has(i.id) ? { ...i, status: 'cancelado' } : i)),
      n === 1 ? 'Item cancelado.' : `${n} itens cancelados.`,
    )
  }

  return (
    <>
      {trava && <AvisoDocumento tipo="aviso">{trava}</AvisoDocumento>}
      {semPreco.length > 0 && !trava && (
        <AvisoDocumento tipo="aviso" titulo={`${semPreco.length} ${semPreco.length === 1 ? 'item está' : 'itens estão'} sem preço.`} />
      )}
      {erro && (
        <AvisoDocumento tipo="erro" titulo="Os itens não foram salvos.">
          {erro}
        </AvisoDocumento>
      )}

      <ListaFilha
        linhas={ordem.itens}
        obterId={(i) => i.id}
        somenteLeitura={Boolean(trava) || salvando}
        descreverLinha={(i, n) => `item ${n + 1}, ${i.nome}`}
        onAbrir={(i) => onAbrirItem(i.id, 'ver')}
        estaCancelada={(i) => i.status === 'cancelado'}
        ferramentas={
          !trava &&
          direta &&
          ordem.itens.length > 0 && (
            <button type="button" className="btn-primary" onClick={onIncluir}>
              Incluir de solicitações
            </button>
          )
        }
        exportar={{
          nomeArquivo: `${ordem.codigo.toLowerCase()}-itens.xlsx`,
          nomeAba: 'Itens',
          cabecalho: ['Nº', 'Código', 'Produto', 'Quantidade', 'Preço Unit.', 'IPI (%)', 'Subtotal', 'Prazo (dias)', 'Condição', 'Situação'],
          linha: (i, n) => [
            n + 1,
            i.codigo || '—',
            i.nome,
            i.quantidade,
            i.precoUnitario > 0 ? moeda(i.precoUnitario) : 'Sem preço',
            i.aliquotaIpi,
            moeda(calcularItem(i).subtotal),
            i.prazo ?? '—',
            i.condicaoRotulo || '—',
            ROTULO_STATUS_ITEM[i.status],
          ],
        }}
        colunas={[
          { chave: 'n', titulo: 'Nº', largura: '56px', render: (_i, n) => n + 1 },
          {
            chave: 'produto',
            titulo: 'Produto',
            render: (i) => (
              <>
                {i.nome}
                {i.codigo && <span className="doc-lista__sub">{i.codigo}</span>}
              </>
            ),
          },
          { chave: 'qtd', titulo: 'Quantidade', alinhar: 'right', render: (i) => numero(i.quantidade) },
          { chave: 'preco', titulo: 'Preço unit.', alinhar: 'right', render: (i) => (i.precoUnitario > 0 ? moeda(i.precoUnitario) : <span className="doc-falta">Sem preço</span>) },
          { chave: 'ipi', titulo: 'IPI', alinhar: 'right', render: (i) => percentual(i.aliquotaIpi) },
          { chave: 'subtotal', titulo: 'Subtotal', alinhar: 'right', render: (i) => moeda(calcularItem(i).subtotal) },
          { chave: 'prazo', titulo: 'Prazo', alinhar: 'right', render: (i) => (i.prazo === null ? '—' : `${i.prazo} dias`) },
          { chave: 'cond', titulo: 'Condição', render: (i) => i.condicaoRotulo || '—' },
          { chave: 'status', titulo: 'Situação', render: (i) => <StatusPill label={ROTULO_STATUS_ITEM[i.status]} type={TIPO_ITEM[i.status]} /> },
        ]}
        acoesLinha={[
          { rotulo: 'Editar', altera: true, visivel: (i) => i.status !== 'cancelado', onClick: (i) => onAbrirItem(i.id, 'editar') },
          { rotulo: 'Cancelar', destrutiva: true, visivel: (i) => i.status === 'pendente', onClick: (i) => setCancelando([i]) },
          {
            rotulo: 'Reativar',
            altera: true,
            visivel: (i) => i.status === 'cancelado',
            onClick: (i) => void gravar(ordem.itens.map((x) => (x.id === i.id ? { ...x, status: 'pendente' } : x)), 'Item reativado.'),
          },
        ]}
        acoesLote={[
          { rotulo: 'Definir condição e prazo', onClick: onAlterarEmLote },
          { rotulo: 'Cancelar selecionados', destrutiva: true, onClick: (ids) => setCancelando(ordem.itens.filter((i) => ids.includes(i.id) && i.status === 'pendente')) },
        ]}
        vazio={
          trava || !direta ? (
            'Esta ordem não tem itens.'
          ) : (
            <div className="doc-vazio-acao">
              <p>A ordem ainda não tem itens. Inclua itens de solicitações autorizadas que seguem direto para compra.</p>
              <button type="button" className="btn-primary" onClick={onIncluir}>
                Incluir de solicitações
              </button>
            </div>
          )
        }
      />

      <ConfirmDialog
        isOpen={cancelando !== null}
        title={cancelando && cancelando.length > 1 ? `Cancelar ${cancelando.length} itens?` : 'Cancelar este item?'}
        message="O item continua na ordem com a situação Cancelado e sai do total. Cancelar parte dos itens não cancela a ordem."
        confirmLabel="Cancelar item"
        cancelLabel="Voltar"
        isDestructive
        onConfirm={() => void confirmarCancelamento()}
        onCancel={() => setCancelando(null)}
      >
        {cancelando && (
          <ul className="doc-confirma-lista">
            {cancelando.map((i) => (
              <li key={i.id}>
                {i.nome} <span className="doc-num">({numero(i.quantidade)})</span>
              </li>
            ))}
          </ul>
        )}
      </ConfirmDialog>
    </>
  )
}

import { useState } from 'react'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import { AvisoDocumento, ListaFilha } from '../../../../components/DocumentoModal'
import { numero } from '../../../../components/DocumentoModal/formatos'
import {
  salvarItensSolicitacao,
  travaSolicitacao,
  type ItemSolicitacao,
  type SolicitacaoDetalhe,
} from './solicitacaoAdapter'

interface ItensSolicitacaoProps {
  doc: SolicitacaoDetalhe
  onAbrirItem: (id: string, modo: 'ver' | 'editar') => void
  onAdicionarItem: () => void
  onAlterado: (mensagem: string) => void
}

export default function ItensSolicitacao({
  doc,
  onAbrirItem,
  onAdicionarItem,
  onAlterado,
}: ItensSolicitacaoProps) {
  const [removendo, setRemovendo] = useState<ItemSolicitacao[] | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const trava = travaSolicitacao(doc)

  const solicitarRemocao = (candidatos: ItemSolicitacao[]) => {
    setAviso(null)
    if (doc.itens.length - candidatos.length < 1) {
      setAviso('A solicitação precisa manter ao menos 1 item. Adicione outro item antes de remover este ou cancele a solicitação.')
      return
    }
    setRemovendo(candidatos)
  }

  const confirmarRemocao = async () => {
    if (!removendo) return
    const ids = new Set(removendo.map((i) => i.id))
    const restantes = doc.itens.filter((i) => !ids.has(i.id))
    const qtdRemovida = removendo.length
    setSalvando(true)
    setAviso(null)
    try {
      await salvarItensSolicitacao(doc.id, restantes)
      setRemovendo(null)
      onAlterado(qtdRemovida === 1 ? 'Item removido da solicitação.' : `${qtdRemovida} itens removidos da solicitação.`)
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não foi possível remover os itens selecionados.')
      setRemovendo(null)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      {trava && <AvisoDocumento tipo="aviso">{trava}</AvisoDocumento>}
      {aviso && (
        <AvisoDocumento tipo="aviso" titulo="Atenção:">
          {aviso}
        </AvisoDocumento>
      )}

      <ListaFilha
        linhas={doc.itens}
        obterId={(i) => i.id}
        somenteLeitura={Boolean(trava)}
        descreverLinha={(i, n) => `item ${n + 1}, ${i.produtoNome}`}
        onAbrir={(i) => onAbrirItem(i.id, 'ver')}
        ferramentas={
          !trava && (
            <button type="button" className="btn-primary" onClick={onAdicionarItem}>
              Adicionar item
            </button>
          )
        }
        exportar={{
          nomeArquivo: `${doc.codigo.toLowerCase()}-itens.xlsx`,
          nomeAba: 'Itens',
          cabecalho: ['Nº', 'Código', 'Produto', 'Categoria', 'Unidade', 'Quantidade', 'Observação'],
          linha: (i, n) => [
            n + 1,
            i.produtoCodigo || '—',
            i.produtoNome,
            i.categoria || '—',
            i.unidade || 'UN',
            i.quantidade,
            i.observacao || '—',
          ],
        }}
        colunas={[
          { chave: 'n', titulo: 'Nº', largura: '56px', render: (_i, n) => n + 1 },
          {
            chave: 'produto',
            titulo: 'Produto',
            render: (i) => (
              <>
                {i.produtoNome}
                {(i.produtoCodigo || i.categoria) && (
                  <span className="doc-lista__sub">{[i.produtoCodigo, i.categoria].filter(Boolean).join(' · ')}</span>
                )}
              </>
            ),
          },
          { chave: 'un', titulo: 'Un.', largura: '72px', render: (i) => i.unidade || 'UN' },
          { chave: 'qtd', titulo: 'Quantidade', alinhar: 'right', largura: '120px', render: (i) => numero(i.quantidade) },
          { chave: 'obs', titulo: 'Observação', render: (i) => i.observacao || '—' },
        ]}
        acoesLinha={[
          { rotulo: 'Editar', altera: true, onClick: (i) => onAbrirItem(i.id, 'editar') },
          { rotulo: 'Remover', destrutiva: true, onClick: (i) => solicitarRemocao([i]) },
        ]}
        acoesLote={[
          {
            rotulo: 'Remover selecionados',
            destrutiva: true,
            onClick: (ids) => solicitarRemocao(doc.itens.filter((i) => ids.includes(i.id))),
          },
        ]}
        vazio={
          trava ? (
            'Esta solicitação não possui itens.'
          ) : (
            <div className="doc-vazio-acao">
              <p>Nenhum item incluído nesta solicitação.</p>
              <button type="button" className="btn-primary" onClick={onAdicionarItem}>
                Adicionar item
              </button>
            </div>
          )
        }
      />

      <ConfirmDialog
        isOpen={removendo !== null}
        title={removendo && removendo.length > 1 ? `Remover ${removendo.length} itens?` : 'Remover este item?'}
        message="Os itens removidos deixam de fazer parte da solicitação de compra."
        confirmLabel="Remover"
        cancelLabel="Voltar"
        isDestructive
        isLoading={salvando}
        onConfirm={() => void confirmarRemocao()}
        onCancel={() => setRemovendo(null)}
      >
        {removendo && (
          <ul className="doc-confirma-lista">
            {removendo.map((i) => (
              <li key={i.id}>
                {i.produtoNome} <span className="doc-num">({numero(i.quantidade)} {i.unidade || 'UN'})</span>
              </li>
            ))}
          </ul>
        )}
      </ConfirmDialog>
    </>
  )
}

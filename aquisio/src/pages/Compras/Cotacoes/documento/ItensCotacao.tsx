import { useState } from 'react'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import { AvisoDocumento, ListaFilha } from '../../../../components/DocumentoModal'
import { numero } from '../../../../components/DocumentoModal/formatos'
import { salvarItens, type CotacaoDetalhe, type ItemCotacao } from './cotacaoAdapter'

interface ItensCotacaoProps {
  doc: CotacaoDetalhe
  onAbrirItem: (id: string, modo: 'ver' | 'editar') => void
  onImportar: () => void
  onAlterarEmLote: (ids: string[]) => void
  onAlterado: () => void
}

/** Motivo para a lista ficar só de leitura (ou null quando pode editar). */
export function travaItensCotacao(doc: CotacaoDetalhe): string | null {
  if (doc.status !== 'aberto') return 'A cotação não está aberta, então os itens não podem mudar.'
  if (doc.temPropostas)
    return 'Já existem propostas. Com a API atual, alterar os itens recria todos eles e as propostas recebidas deixam de valer. Para mudar itens agora, cancele esta cotação e abra outra.'
  return null
}

export default function ItensCotacao({ doc, onAbrirItem, onImportar, onAlterarEmLote, onAlterado }: ItensCotacaoProps) {
  const [removendo, setRemovendo] = useState<ItemCotacao[] | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const trava = travaItensCotacao(doc)

  const confirmarRemocao = async () => {
    if (!removendo) return
    const ids = new Set(removendo.map((i) => i.id))
    setSalvando(true)
    setErro(null)
    try {
      await salvarItens(doc.id, doc.itens.filter((i) => !ids.has(i.id)))
      setRemovendo(null)
      onAlterado()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível remover.')
      setRemovendo(null)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      {trava && <AvisoDocumento tipo="aviso">{trava}</AvisoDocumento>}
      {erro && (
        <AvisoDocumento tipo="erro" titulo="Nada foi removido.">
          {erro}
        </AvisoDocumento>
      )}

      <ListaFilha
        linhas={doc.itens}
        obterId={(i) => i.id}
        somenteLeitura={Boolean(trava)}
        descreverLinha={(i, n) => `item ${n + 1}, ${i.nome}`}
        onAbrir={(i) => onAbrirItem(i.id, 'ver')}
        ferramentas={
          !trava &&
          doc.itens.length > 0 && (
            <button type="button" className="btn-primary" onClick={onImportar}>
              Importar de solicitações
            </button>
          )
        }
        exportar={{
          nomeArquivo: `${doc.codigo.toLowerCase()}-itens.xlsx`,
          nomeAba: 'Itens',
          cabecalho: ['Nº', 'Código', 'Produto', 'Solicitação Origem', 'Origem Extra', 'Quantidade', 'Unidade', 'Condição Sugerida', 'Prazo Sugerido (dias)'],
          linha: (i, n) => [
            n + 1,
            i.codigo || '—',
            i.nome,
            i.solicitacaoNumero || '—',
            i.origens.length > 1 ? `+${i.origens.length - 1} solicitação(ões)` : '—',
            i.quantidade,
            i.unidade || 'UN',
            i.condicaoRotulo || '—',
            i.prazo ?? '—',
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
          {
            chave: 'origem',
            titulo: 'Origem',
            render: (i) => (
              <>
                {i.solicitacaoNumero || '—'}
                {i.origens.length > 1 && <span className="doc-lista__sub">+{i.origens.length - 1} solicitação(ões)</span>}
              </>
            ),
          },
          { chave: 'qtd', titulo: 'Quantidade', alinhar: 'right', render: (i) => `${numero(i.quantidade)} ${i.unidade}` },
          { chave: 'cond', titulo: 'Condição sugerida', render: (i) => i.condicaoRotulo || '—' },
          { chave: 'prazo', titulo: 'Prazo sugerido', alinhar: 'right', render: (i) => (i.prazo === null ? '—' : `${i.prazo} dias`) },
        ]}
        acoesLinha={[
          { rotulo: 'Editar', altera: true, onClick: (i) => onAbrirItem(i.id, 'editar') },
          { rotulo: 'Remover', destrutiva: true, onClick: (i) => setRemovendo([i]) },
        ]}
        acoesLote={[
          { rotulo: 'Definir condição e prazo', onClick: onAlterarEmLote },
          {
            rotulo: 'Remover selecionados',
            destrutiva: true,
            onClick: (ids) => setRemovendo(doc.itens.filter((i) => ids.includes(i.id))),
          },
        ]}
        vazio={
          trava ? (
            'Esta cotação não tem itens.'
          ) : (
            <div className="doc-vazio-acao">
              <p>A cotação ainda não tem itens. Traga os itens das solicitações autorizadas.</p>
              <button type="button" className="btn-primary" onClick={onImportar}>
                Importar de solicitações
              </button>
            </div>
          )
        }
      />

      <ConfirmDialog
        isOpen={removendo !== null}
        title={removendo && removendo.length > 1 ? `Remover ${removendo.length} itens?` : 'Remover este item?'}
        message="O item sai da cotação e volta a ficar disponível na solicitação de origem. Os fornecedores deixam de vê-lo no próximo acesso."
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
                {i.nome} <span className="doc-num">({numero(i.quantidade)} {i.unidade})</span>
              </li>
            ))}
          </ul>
        )}
      </ConfirmDialog>
    </>
  )
}

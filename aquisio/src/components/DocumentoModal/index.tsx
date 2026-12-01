import './style.css'

/*
 * Peças dos documentos com capa e itens (cotação, ordem de compra, nota fiscal).
 * A janela é um modal com cabeçalho fixo, abas e painel lateral para edição.
 */
export { default, PainelLateral, useEdicaoDocumento } from './Janela'
export type { AbaDocumento, FatoDocumento, NumeroDocumento } from './Janela'
export { RodapeDocumento } from './rodape'
export { default as ListaFilha } from './ListaFilha'
export type { ColunaLista, AcaoLinha, AcaoLote, ExportarListaConfig } from './ListaFilha'
export { CamposLeitura, SecaoDocumento, ResumoDocumento, AvisoDocumento, EstadoCarregando } from './Partes'
export type { CampoLeitura, ItemResumo } from './Partes'
export { useLookupDocumento } from './useLookup'
export type { OpcoesLookupTravado } from './useLookup'

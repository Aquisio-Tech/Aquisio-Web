/**
 * CAMADA DE COMPATIBILIDADE — delega 100% à API real.
 *
 * Histórico: este arquivo continha mocks em memória + fallback silencioso
 * (`catch -> return [...mock]`), que listava dados falsos como reais quando
 * a API falhava. Isso foi removido: erros de API agora PROPAGAM (throw) e
 * as telas exibem estado de erro com Retry.
 *
 * Os tipos legados (camelCase) são re-exportados de viewMappers e cada
 * service delega para apiServices (que trata o envelope `data ?? direto`).
 * Nenhum dado mockado é retornado por estes services.
 */
import {
  CategoriasService as ApiCategorias,
  CondicoesPagamentoService as ApiCondicoes,
  CotacoesService as ApiCotacoes,
  DepartamentosService as ApiDepartamentos,
  FornecedoresService as ApiFornecedores,
  NotasEntradaService as ApiNotas,
  OrdensCompraService as ApiOC,
  ProdutosService as ApiProdutos,
  SolicitacoesService as ApiSolicitacoes,
  UnidadesMedidaService as ApiUnidades,
  UsuariosService as ApiUsuarios,
} from './apiServices'
import {
  mapCategoriaToView,
  mapCondicaoToView,
  mapCotacaoToView,
  mapDepartamentoToView,
  mapFornecedorToView,
  mapNotaToView,
  mapOrdemCompraToView,
  mapProdutoToView,
  mapSolicitacaoToView,
  mapUnidadeToView,
  mapUsuarioToView,
  type CategoriaView as Categoria,
  type CondicaoPagamentoView as CondicaoPagamento,
  type CotacaoView as Cotacao,
  type DepartamentoView as Departamento,
  type FornecedorView as Fornecedor,
  type NotaEntradaView as NotaEntrada,
  type OrdemCompraView as OrdemCompra,
  type ProdutoView as Produto,
  type SolicitacaoView as Solicitacao,
  type UnidadeMedidaView as UnidadeMedida,
  type UsuarioView as Usuario,
} from './viewMappers'

export type {
  Categoria,
  CondicaoPagamento,
  Cotacao,
  Departamento,
  Fornecedor,
  NotaEntrada,
  OrdemCompra,
  Produto,
  Solicitacao,
  UnidadeMedida,
  Usuario,
}

type Mapper<I, O> = (item: I, index?: number) => O

function compatList<I, O>(list: () => Promise<I[]>, map: Mapper<I, O>) {
  return async (): Promise<O[]> => (await list()).map(map)
}

async function compatCreate<I, O>(
  create: (data: Record<string, unknown>) => Promise<I>,
  map: Mapper<I, O>,
  data: Record<string, unknown>,
): Promise<O> {
  return map(await create(data))
}

async function compatUpdate<I, O>(
  update: (id: string | number, data: Record<string, unknown>) => Promise<I>,
  map: Mapper<I, O>,
  id: string,
  data: Record<string, unknown>,
): Promise<O> {
  return map(await update(id, data))
}

export const CategoriasService = {
  list: compatList(ApiCategorias.list, (c, i) => mapCategoriaToView(c, i ?? 0)),
  getById: async (id: string) => mapCategoriaToView(await ApiCategorias.getById(id)),
  create: (data: Record<string, unknown>) => compatCreate(ApiCategorias.create, (c) => mapCategoriaToView(c), data),
  update: (id: string, data: Record<string, unknown>) =>
    compatUpdate(ApiCategorias.update, (c) => mapCategoriaToView(c), id, data),
}

export const CondicoesPagamentoService = {
  list: compatList(ApiCondicoes.list, mapCondicaoToView),
  getById: async (id: string) => mapCondicaoToView(await ApiCondicoes.getById(id)),
  create: (data: Record<string, unknown>) => compatCreate(ApiCondicoes.create, mapCondicaoToView, data),
  update: (id: string, data: Record<string, unknown>) =>
    compatUpdate(ApiCondicoes.update, mapCondicaoToView, id, data),
}

export const DepartamentosService = {
  list: compatList(ApiDepartamentos.list, mapDepartamentoToView),
  getById: async (id: string) => mapDepartamentoToView(await ApiDepartamentos.getById(id)),
  create: (data: Record<string, unknown>) => compatCreate(ApiDepartamentos.create, mapDepartamentoToView, data),
  update: (id: string, data: Record<string, unknown>) =>
    compatUpdate(ApiDepartamentos.update, mapDepartamentoToView, id, data),
}

export const UsuariosService = {
  list: compatList(ApiUsuarios.list, mapUsuarioToView),
  getById: async (id: string) => mapUsuarioToView(await ApiUsuarios.getById(id)),
  create: (data: Record<string, unknown>) => compatCreate(ApiUsuarios.create, mapUsuarioToView, data),
  update: (id: string, data: Record<string, unknown>) =>
    compatUpdate(ApiUsuarios.update, mapUsuarioToView, id, data),
  setStatus: async (id: string, status: string) =>
    mapUsuarioToView(await ApiUsuarios.setStatus(id, status === 'Ativo')),
}

export const FornecedoresService = {
  list: compatList(ApiFornecedores.list, mapFornecedorToView),
  getById: async (id: string) => mapFornecedorToView(await ApiFornecedores.getById(id)),
  create: (data: Record<string, unknown>) => compatCreate(ApiFornecedores.create, mapFornecedorToView, data),
  update: (id: string, data: Record<string, unknown>) =>
    compatUpdate(ApiFornecedores.update, mapFornecedorToView, id, data),
}

export const ProdutosService = {
  list: compatList(ApiProdutos.list, mapProdutoToView),
  getById: async (id: string) => mapProdutoToView(await ApiProdutos.getById(id)),
  create: (data: Record<string, unknown>) => compatCreate(ApiProdutos.create, mapProdutoToView, data),
  update: (id: string, data: Record<string, unknown>) =>
    compatUpdate(ApiProdutos.update, mapProdutoToView, id, data),
}

export const UnidadesMedidaService = {
  list: compatList(ApiUnidades.list, (u, i) => mapUnidadeToView(u, i ?? 0)),
  getById: async (id: string) => mapUnidadeToView(await ApiUnidades.getById(id)),
  create: (data: Record<string, unknown>) => compatCreate(ApiUnidades.create, (u) => mapUnidadeToView(u), data),
  update: (id: string, data: Record<string, unknown>) =>
    compatUpdate(ApiUnidades.update, (u) => mapUnidadeToView(u), id, data),
}

export const SolicitacoesService = {
  list: compatList(ApiSolicitacoes.list, mapSolicitacaoToView),
  getById: async (id: string) => mapSolicitacaoToView(await ApiSolicitacoes.getById(id)),
  create: (data: Record<string, unknown>) => compatCreate(ApiSolicitacoes.create, mapSolicitacaoToView, data),
  update: (id: string, data: Record<string, unknown>) =>
    compatUpdate(ApiSolicitacoes.update, mapSolicitacaoToView, id, data),
}

export const CotacoesService = {
  list: compatList(ApiCotacoes.list, mapCotacaoToView),
  getById: async (id: string) => mapCotacaoToView(await ApiCotacoes.getById(id)),
  create: (data: Record<string, unknown>) => compatCreate(ApiCotacoes.create, mapCotacaoToView, data),
  update: (id: string, data: Record<string, unknown>) =>
    compatUpdate(ApiCotacoes.update, mapCotacaoToView, id, data),
}

export const OrdensCompraService = {
  list: compatList(ApiOC.list, mapOrdemCompraToView),
  getById: async (id: string) => mapOrdemCompraToView(await ApiOC.getById(id)),
  create: (data: Record<string, unknown>) => compatCreate(ApiOC.create, mapOrdemCompraToView, data),
  update: (id: string, data: Record<string, unknown>) =>
    compatUpdate(ApiOC.update, mapOrdemCompraToView, id, data),
}

export const NotasEntradaService = {
  list: compatList(ApiNotas.list, mapNotaToView),
  getById: async (id: string) => mapNotaToView(await ApiNotas.getById(id)),
  create: (data: Record<string, unknown>) => compatCreate(ApiNotas.create, mapNotaToView, data),
  update: (id: string, data: Record<string, unknown>) =>
    compatUpdate(ApiNotas.update, mapNotaToView, id, data),
}

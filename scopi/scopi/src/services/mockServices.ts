export interface Categoria {
  id: string
  codigo: string
  nome: string
  produtosVinculados?: number
  status: 'Ativo' | 'Inativo'
}

export interface CondicaoPagamento {
  id: string
  codigo: string
  descricao: string
  prazoMedio?: number
  qtdParcelas?: number
  diasParcelas?: string
  status: 'Ativo' | 'Inativo'
}

export interface Departamento {
  id: string
  codigo: string
  nome: string
  gerenteResponsavel: string
  status: 'Ativo' | 'Inativo'
}

export interface Fornecedor {
  id: string
  codigo: string
  razaoSocial: string
  cnpj: string
  ie: string
  cidadeUF: string
  responsavel: string
  status: 'Ativo' | 'Inativo'
  
  // Extra fields from docs:
  nomeFantasia?: string
  email?: string
  telefone?: string
  tipoEmpresa?: 'Matriz' | 'Filial'
  matrizVinculadaId?: string
  matrizVinculadaNome?: string
  documentoTipo?: 'CNPJ' | 'CPF'
  documento?: string
  categorias?: {id: string, nome: string}[]
  cep?: string
  logradouro?: string
  numero?: string
  complemento?: string
  bairro?: string
  pais?: string
  estado?: string
  cidade?: string
  inscricaoEstadual?: string
  categoria?: string // mantido para legado
  condicaoPagamento?: string // mantido para legado
}

export interface Produto {
  id: string
  codigo: string
  descricao: string
  unidade: string
  categoria: string
  ncm?: string
  precoEstimado?: string
  status: 'Ativo' | 'Inativo'
}

export interface UnidadeMedida {
  id: string
  codigo: string
  nome: string
  descricao?: string
  simbolo: string
  sigla?: string
  tipo?: 'unidade' | 'peso' | 'dimensão' | 'volume'
  status: 'Ativo' | 'Inativo'
}

export interface Usuario {
  id: string
  matricula: string
  nome: string
  email: string
  departamentoId: string
  perfil: string
  telefone?: string
  status: 'Ativo' | 'Inativo'
  senha?: string
  dataCadastro: string
}

export interface Solicitacao {
  id: string
  codigo: string
  departamento: string
  solicitante: string
  data: string
  status: 'Aberto' | 'Autorizado' | 'Em Cotação' | 'Concluído' | 'Cancelado'
  itens?: any[]
}

export interface Cotacao {
  id: string
  codigo: string
  comprador?: string
  periodo: string
  convidados: string
  respostas: string
  vencedor: string
  status: 'Aberta' | 'Fechada' | 'Concluída' | 'Cancelada'
}

export interface OrdemCompra {
  id: string
  codigo: string
  comprador?: string
  fornecedor: string
  fornecedorCodigo: string
  data: string
  valor: string
  status: 'Aberto' | 'Autorizado' | 'Enviado' | 'Parcialmente Atendido' | 'Concluído' | 'Cancelado'
  aceiteFornecedor?: 'Pendente' | 'Aceita' | 'Recusada'
  motivoRecusa?: string
}

export interface NotaEntrada {
  id: string
  nfe: string
  numero?: string
  serie: string
  ordemCompra: string
  fornecedor: string
  chaveAcesso?: string
  dataEntrada?: string
  naturezaOperacao?: string
  modalidadeFrete?: string
  transportadora?: string
  totais?: { produtos: string, frete: string, impostos: string, total: string }
  dataEmissao: string
  valor: string
  status: 'Não Lançada' | 'Lançada' | 'Registrada' | 'Conferida' | 'Aguardando Pagamento' | 'Paga' | 'Cancelada'
}

// ----------------- MOCKS ----------------- //

let categoriasMock: Categoria[] = [
  { id: 'cat-transportadora', codigo: 'CAT-00', nome: 'Transportadora', produtosVinculados: 0, status: 'Ativo' },
  { id: '1', codigo: 'CAT-01', nome: 'Material de Escritório', produtosVinculados: 18, status: 'Ativo' },
  { id: '2', codigo: 'CAT-02', nome: 'Matéria-Prima Industrial', produtosVinculados: 240, status: 'Ativo' },
  { id: '3', codigo: 'CAT-03', nome: 'Serviços de TI', produtosVinculados: 34, status: 'Ativo' },
  { id: '4', codigo: 'CAT-04', nome: 'Papel e Derivados', produtosVinculados: 8, status: 'Ativo' },
  { id: '5', codigo: 'CAT-05', nome: 'Manutenção Predial', produtosVinculados: 12, status: 'Inativo' },
]

let condicoesMock: CondicaoPagamento[] = [
  { id: '1', codigo: 'CP-001', descricao: 'À Vista', prazoMedio: 0, status: 'Ativo' },
  { id: '2', codigo: 'CP-002', descricao: '30 Dias', prazoMedio: 30, status: 'Ativo' },
  { id: '3', codigo: 'CP-003', descricao: '30/60 Dias', prazoMedio: 45, status: 'Ativo' },
  { id: '4', codigo: 'CP-004', descricao: '30/60/90 Dias', prazoMedio: 60, status: 'Ativo' },
  { id: '5', codigo: 'CP-005', descricao: '60 Dias', prazoMedio: 60, status: 'Inativo' },
]

let departamentosMock: Departamento[] = [
  { id: '1', codigo: 'D-001', nome: 'Compras & Suprimentos', gerenteResponsavel: 'Carlos Silva', status: 'Ativo' },
  { id: '2', codigo: 'D-002', nome: 'Tecnologia da Informação', gerenteResponsavel: 'Mariana Santos', status: 'Ativo' },
  { id: '3', codigo: 'D-003', nome: 'Financeiro & Controladoria', gerenteResponsavel: 'Roberto Souza', status: 'Ativo' },
  { id: '4', codigo: 'D-004', nome: 'Recursos Humanos', gerenteResponsavel: 'Fernanda Lima', status: 'Ativo' },
  { id: '5', codigo: 'D-005', nome: 'Logística & Armazém', gerenteResponsavel: 'Lucas Oliveira', status: 'Ativo' },
  { id: '6', codigo: 'D-006', nome: 'Jurídico & Compliance', gerenteResponsavel: 'Beatriz Costa', status: 'Ativo' },
  { id: '7', codigo: 'D-007', nome: 'Diretoria Executiva', gerenteResponsavel: 'Carlos Silva', status: 'Ativo' },
]

let fornecedoresMock: Fornecedor[] = [
  { id: '1', codigo: 'F-001', razaoSocial: 'Fornecedor Alpha Ltda', nomeFantasia: 'Alpha', documentoTipo: 'CNPJ', documento: '11.222.333/0001-44', cnpj: '11.222.333/0001-44', inscricaoEstadual: '123.456.789.001', ie: '123.456.789.001', cidade: 'São Paulo', estado: 'SP', cidadeUF: 'São Paulo/SP', responsavel: 'Contato Alpha', status: 'Ativo', tipoEmpresa: 'Matriz', categorias: [{id: '1', nome: 'Material de Escritório'}] },
  { id: '2', codigo: 'F-002', razaoSocial: 'Fornecedor Beta S/A', nomeFantasia: 'Beta', documentoTipo: 'CNPJ', documento: '22.333.444/0001-55', cnpj: '22.333.444/0001-55', inscricaoEstadual: '234.567.890.002', ie: '234.567.890.002', cidade: 'Campinas', estado: 'SP', cidadeUF: 'Campinas/SP', responsavel: 'Contato Beta', status: 'Inativo', tipoEmpresa: 'Matriz', categorias: [{id: '2', nome: 'Matéria-Prima Industrial'}] },
  { id: '3', codigo: 'F-003', razaoSocial: 'Fornecedor Gamma ME', nomeFantasia: 'Gamma', documentoTipo: 'CNPJ', documento: '33.444.555/0001-66', cnpj: '33.444.555/0001-66', inscricaoEstadual: '345.678.901.003', ie: '345.678.901.003', cidade: 'Rio de Janeiro', estado: 'RJ', cidadeUF: 'Rio de Janeiro/RJ', responsavel: 'Contato Gamma', status: 'Ativo', tipoEmpresa: 'Filial', matrizVinculadaId: '1', matrizVinculadaNome: 'Fornecedor Alpha Ltda', categorias: [{id: 'cat-transportadora', nome: 'Transportadora'}] },
  { id: '4', codigo: 'F-004', razaoSocial: 'Fornecedor Delta Eireli', nomeFantasia: 'Delta', documentoTipo: 'CNPJ', documento: '44.555.666/0001-77', cnpj: '44.555.666/0001-77', inscricaoEstadual: '456.789.012.004', ie: '456.789.012.004', cidade: 'Curitiba', estado: 'PR', cidadeUF: 'Curitiba/PR', responsavel: 'Contato Delta', status: 'Inativo', tipoEmpresa: 'Matriz', categorias: [{id: '3', nome: 'Serviços de TI'}] },
  { id: '5', codigo: 'F-005', razaoSocial: 'Fornecedor Epsilon Ltda', nomeFantasia: 'Epsilon', documentoTipo: 'CNPJ', documento: '55.666.777/0001-88', cnpj: '55.666.777/0001-88', inscricaoEstadual: '567.890.123.005', ie: '567.890.123.005', cidade: 'Belo Horizonte', estado: 'MG', cidadeUF: 'Belo Horizonte/MG', responsavel: 'Contato Epsilon', status: 'Ativo', tipoEmpresa: 'Matriz', categorias: [{id: '4', nome: 'Papel e Derivados'}] },
  { id: '6', codigo: 'F-006', razaoSocial: 'Fornecedor Zeta S/A', nomeFantasia: 'Zeta', documentoTipo: 'CNPJ', documento: '66.777.888/0001-99', cnpj: '66.777.888/0001-99', inscricaoEstadual: '678.901.234.006', ie: '678.901.234.006', cidade: 'Porto Alegre', estado: 'RS', cidadeUF: 'Porto Alegre/RS', responsavel: 'Contato Zeta', status: 'Ativo', tipoEmpresa: 'Matriz', categorias: [{id: 'cat-transportadora', nome: 'Transportadora'}] },
  { id: '7', codigo: 'F-007', razaoSocial: 'Fornecedor Eta ME', nomeFantasia: 'Eta', documentoTipo: 'CNPJ', documento: '77.888.999/0001-00', cnpj: '77.888.999/0001-00', inscricaoEstadual: '789.012.345.007', ie: '789.012.345.007', cidade: 'Brasília', estado: 'DF', cidadeUF: 'Brasília/DF', responsavel: 'Contato Eta', status: 'Ativo', tipoEmpresa: 'Matriz', categorias: [{id: '5', nome: 'Manutenção Predial'}] },
]

let produtosMock: Produto[] = [
  { id: '1', codigo: 'P-001', descricao: 'Produto Alpha', unidade: 'UN', categoria: 'Matéria-Prima', ncm: '1234.56.78', precoEstimado: 'R$ 10,00', status: 'Ativo' },
  { id: '2', codigo: 'P-002', descricao: 'Produto Beta', unidade: 'KG', categoria: 'Insumo', ncm: '9876.54.32', precoEstimado: 'R$ 25,50', status: 'Ativo' },
  { id: '3', codigo: 'P-003', descricao: 'Serviço Gamma', unidade: 'LT', categoria: 'Consumo', ncm: '0000.00.00', precoEstimado: 'R$ 100,00', status: 'Inativo' },
  { id: '4', codigo: 'P-004', descricao: 'Produto Delta', unidade: 'CX', categoria: 'Matéria-Prima', ncm: '1111.22.33', precoEstimado: 'R$ 5,00', status: 'Ativo' },
  { id: '5', codigo: 'P-005', descricao: 'Máquina Epsilon', unidade: 'MT', categoria: 'Insumo', ncm: '4444.55.66', precoEstimado: 'R$ 1.500,00', status: 'Ativo' },
]

let unidadesMock: UnidadeMedida[] = [
  { id: '1', codigo: 'UM-001', nome: 'Unidade', simbolo: 'UN', status: 'Ativo' },
  { id: '2', codigo: 'UM-002', nome: 'Quilograma', simbolo: 'KG', status: 'Ativo' },
  { id: '3', codigo: 'UM-003', nome: 'Litro', simbolo: 'LT', status: 'Ativo' },
  { id: '4', codigo: 'UM-004', nome: 'Metro', simbolo: 'MT', status: 'Ativo' },
  { id: '5', codigo: 'UM-005', nome: 'Caixa', simbolo: 'CX', status: 'Ativo' },
  { id: '6', codigo: 'UM-006', nome: 'Tonelada', simbolo: 'TON', status: 'Ativo' },
  { id: '7', codigo: 'UM-007', nome: 'Par', simbolo: 'PAR', status: 'Inativo' },
]

let usuariosMock: Usuario[] = [
  { id: '1', matricula: '10001', nome: 'Usuário Alpha', email: 'alpha@empresa.com', departamentoId: '1', perfil: 'Administrador', status: 'Ativo', dataCadastro: '10/01/2026' },
  { id: '2', matricula: '10002', nome: 'Usuário Beta', email: 'beta@empresa.com', departamentoId: '2', perfil: 'Cadastrador', status: 'Ativo', dataCadastro: '15/02/2026' },
  { id: '3', matricula: '10003', nome: 'Usuário Gamma', email: 'gamma@empresa.com', departamentoId: '3', perfil: 'Comprador', status: 'Inativo', dataCadastro: '20/03/2026' },
  { id: '4', matricula: '10004', nome: 'Usuário Delta', email: 'delta@empresa.com', departamentoId: '4', perfil: 'Gerente', status: 'Ativo', dataCadastro: '05/04/2026' },
  { id: '5', matricula: '10005', nome: 'Usuário Epsilon', email: 'epsilon@empresa.com', departamentoId: '5', perfil: 'Usuário', status: 'Ativo', dataCadastro: '12/05/2026' },
  { id: '6', matricula: '10006', nome: 'Usuário Zeta', email: 'zeta@empresa.com', departamentoId: '1', perfil: 'Comprador', status: 'Inativo', dataCadastro: '18/06/2026' },
  { id: '7', matricula: '10007', nome: 'Usuário Eta', email: 'eta@empresa.com', departamentoId: '3', perfil: 'Contabilidade', status: 'Ativo', dataCadastro: '22/07/2026' },
  { id: '8', matricula: '10008', nome: 'Usuário Theta', email: 'theta@empresa.com', departamentoId: '2', perfil: 'Administrador', status: 'Ativo', dataCadastro: '30/08/2026' },
  { id: '9', matricula: '10009', nome: 'Usuário Iota', email: 'iota@empresa.com', departamentoId: '4', perfil: 'Usuário', status: 'Ativo', dataCadastro: '02/09/2026' },
]

let solicitacoesMock: Solicitacao[] = [
  { id: '1', codigo: 'SOL-2026-001', departamento: 'Compras', solicitante: 'Usuário Alpha', data: '02/09/2026', status: 'Aberto' },
  { id: '2', codigo: 'SOL-2026-002', departamento: 'TI', solicitante: 'Usuário Beta', data: '05/09/2026', status: 'Autorizado' },
  { id: '3', codigo: 'SOL-2026-003', departamento: 'Financeiro', solicitante: 'Usuário Gamma', data: '08/09/2026', status: 'Em Cotação' },
  { id: '4', codigo: 'SOL-2026-004', departamento: 'Operações', solicitante: 'Usuário Delta', data: '10/09/2026', status: 'Concluído' },
  { id: '5', codigo: 'SOL-2026-005', departamento: 'RH', solicitante: 'Usuário Epsilon', data: '11/09/2026', status: 'Cancelado' },
  { id: '6', codigo: 'SOL-2026-006', departamento: 'Compras', solicitante: 'Usuário Zeta', data: '12/09/2026', status: 'Aberto' },
  { id: '7', codigo: 'SOL-2026-007', departamento: 'TI', solicitante: 'Usuário Eta', data: '13/09/2026', status: 'Autorizado' },
]

let cotacoesMock: Cotacao[] = [
  { id: '1', codigo: 'COT-2026-041', comprador: 'Usuário Alpha', periodo: '01/09 – 15/09/2026', convidados: '3', respostas: '2', vencedor: 'Fornecedor Alpha Ltda', status: 'Aberta' },
  { id: '2', codigo: 'COT-2026-040', comprador: 'Usuário Beta', periodo: '25/08 – 10/09/2026', convidados: '4', respostas: '4', vencedor: 'Fornecedor Beta S/A', status: 'Concluída' },
  { id: '3', codigo: 'COT-2026-039', comprador: 'Usuário Gamma', periodo: '20/08 – 05/09/2026', convidados: '2', respostas: '1', vencedor: '—', status: 'Fechada' },
  { id: '4', codigo: 'COT-2026-038', comprador: 'Usuário Delta', periodo: '15/08 – 01/09/2026', convidados: '5', respostas: '5', vencedor: 'Fornecedor Gamma ME', status: 'Concluída' },
  { id: '5', codigo: 'COT-2026-037', comprador: 'Usuário Epsilon', periodo: '10/08 – 25/08/2026', convidados: '3', respostas: '0', vencedor: '—', status: 'Cancelada' },
]

let ordensCompraMock: OrdemCompra[] = [
  { id: '1', codigo: 'OC-2026-089', comprador: 'Usuário Alpha', fornecedor: 'Fornecedor Alpha Ltda', fornecedorCodigo: 'F-001', data: '02/09/2026', valor: 'R$ 58.400,00', status: 'Enviado' },
  { id: '2', codigo: 'OC-2026-088', comprador: 'Usuário Beta', fornecedor: 'Fornecedor Beta S/A', fornecedorCodigo: 'F-002', data: '01/09/2026', valor: 'R$ 12.800,00', status: 'Aberto' },
  { id: '3', codigo: 'OC-2026-087', comprador: 'Usuário Gamma', fornecedor: 'Fornecedor Gamma ME', fornecedorCodigo: 'F-003', data: '30/08/2026', valor: 'R$ 34.200,00', status: 'Autorizado' },
  { id: '4', codigo: 'OC-2026-086', comprador: 'Usuário Delta', fornecedor: 'Fornecedor Delta Eireli', fornecedorCodigo: 'F-004', data: '28/08/2026', valor: 'R$ 8.650,00', status: 'Concluído' },
  { id: '5', codigo: 'OC-2026-085', comprador: 'Usuário Epsilon', fornecedor: 'Fornecedor Epsilon Ltda', fornecedorCodigo: 'F-005', data: '25/08/2026', valor: 'R$ 92.100,00', status: 'Parcialmente Atendido' },
  { id: '6', codigo: 'OC-2026-084', comprador: 'Usuário Zeta', fornecedor: 'Fornecedor Zeta S/A', fornecedorCodigo: 'F-006', data: '22/08/2026', valor: 'R$ 4.380,00', status: 'Cancelado' },
]

let notasEntradaMock: NotaEntrada[] = [
  { id: '1', nfe: '000891', serie: '55', chaveAcesso: '35260911222333000144550000000008911234567890', dataEntrada: '23/08/2026', naturezaOperacao: 'Compra para Industrialização', modalidadeFrete: 'CIF', transportadora: 'Transportadora Exemplo', totais: { produtos: '4.000,00', frete: '0,00', impostos: '380,00', total: '4.380,00' }, ordemCompra: 'OC-2026-084', fornecedor: 'Fornecedor Zeta S/A', dataEmissao: '22/08/2026', valor: 'R$ 4.380,00', status: 'Lançada' },
  { id: '2', nfe: '000892', serie: '55', ordemCompra: 'OC-2026-086', fornecedor: 'Fornecedor Delta Eireli', dataEmissao: '28/08/2026', valor: 'R$ 8.650,00', status: 'Lançada' },
  { id: '3', nfe: '000910', serie: '55', ordemCompra: 'OC-2026-089', fornecedor: 'Fornecedor Alpha Ltda', dataEmissao: '05/09/2026', valor: 'R$ 58.400,00', status: 'Não Lançada' },
  { id: '4', nfe: '000911', serie: '55', ordemCompra: 'OC-2026-085', fornecedor: 'Fornecedor Epsilon Ltda', dataEmissao: '07/09/2026', valor: 'R$ 31.200,00', status: 'Não Lançada' },
  { id: '5', nfe: '000912', serie: '65', ordemCompra: 'OC-2026-071', fornecedor: 'Fornecedor Beta S/A', dataEmissao: '09/09/2026', valor: 'R$ 19.800,00', status: 'Não Lançada' },
]

// ----------------- SERVICES ----------------- //

function buildCrudService<T extends { id: string, status?: any, codigo?: string, matricula?: string, numero?: string }>(
  collection: T[],
  prefix: string,
  idField: 'codigo' | 'matricula' | 'numero' = 'codigo'
) {
  return {
    list: async (): Promise<T[]> => [...collection],
    getById: async (id: string): Promise<T | undefined> => collection.find((item) => item.id === id),
    create: async (data: any): Promise<T> => {
      // Mock unique checks
      if (data[idField] && collection.some(i => i[idField] === data[idField])) {
        throw new Error(`Campo único (${idField}) já existe`)
      }
      
      const novo: T = {
        ...data,
        id: Math.random().toString(36).substr(2, 9),
      }

      if (!novo.status) {
        novo.status = 'Ativo' as any
      }

      // Se não vier com código, geramos um no padrão
      if (idField === 'codigo' && !novo.codigo) {
        novo.codigo = `${prefix}-0${collection.length + 1}`
      }
      if (idField === 'matricula' && !novo.matricula) {
        novo.matricula = `100${(collection.length + 1).toString().padStart(2, '0')}`
      }
      if (idField === 'numero' && !novo.numero) {
        novo.numero = `000.${(891 + collection.length).toString()}`
      }
      
      collection.push(novo)
      return novo
    },
    update: async (id: string, data: Partial<T>): Promise<T> => {
      const idx = collection.findIndex((item) => item.id === id)
      if (idx > -1) {
        collection[idx] = { ...collection[idx], ...data }
        return collection[idx]
      }
      throw new Error('Not found')
    },
    setStatus: async (id: string, status: any): Promise<T> => {
      const idx = collection.findIndex((item) => item.id === id)
      if (idx > -1) {
        collection[idx].status = status
        return collection[idx]
      }
      throw new Error('Not found')
    }
  }
}

export const CategoriasService = buildCrudService<Categoria>(categoriasMock, 'CAT')
export const CondicoesPagamentoService = buildCrudService<CondicaoPagamento>(condicoesMock, 'CP')
export const DepartamentosService = {
  ...buildCrudService<Departamento>(departamentosMock, 'D'),
  list: async (): Promise<Departamento[]> => {
    try {
      const res = await fetch('/api/departamentos', { headers: { Accept: 'application/json' } })
      if (res.ok) {
        const data = await res.json()
        const items = Array.isArray(data) ? data : (data.data || [])
        return items.map((d: any) => ({
          id: String(d.id),
          codigo: d.codigo,
          nome: d.nome,
          gerenteResponsavel: d.gerente_responsavel || '—',
          status: d.status ? 'Ativo' : 'Inativo',
        }))
      }
    } catch (e) {
      console.warn('Erro ao carregar departamentos da API:', e)
    }
    return [...departamentosMock]
  },
}

export const UsuariosService = {
  list: async (): Promise<Usuario[]> => {
    try {
      const res = await fetch('/api/usuarios', { headers: { Accept: 'application/json' } })
      if (res.ok) {
        const data = await res.json()
        const items = Array.isArray(data) ? data : (data.data || [])
        return items.map((u: any) => ({
          id: String(u.id),
          matricula: u.matricula || `100${String(u.id).padStart(2, '0')}`,
          nome: u.nome,
          email: u.email,
          departamentoId: String(u.departamento_id),
          perfil: u.perfil ? u.perfil.charAt(0).toUpperCase() + u.perfil.slice(1) : 'Usuário',
          status: u.status ? 'Ativo' : 'Inativo',
          telefone: u.contato,
          dataCadastro: u.criado_em ? new Date(u.criado_em).toLocaleDateString('pt-BR') : '',
        }))
      }
    } catch (e) {
      console.warn('Erro ao carregar usuários da API:', e)
    }
    return [...usuariosMock]
  },

  getById: async (id: string): Promise<Usuario | undefined> => {
    try {
      const res = await fetch(`/api/usuarios/${id}`, { headers: { Accept: 'application/json' } })
      if (res.ok) {
        const u = await res.json()
        return {
          id: String(u.id),
          matricula: u.matricula || `100${String(u.id).padStart(2, '0')}`,
          nome: u.nome,
          email: u.email,
          departamentoId: String(u.departamento_id),
          perfil: u.perfil ? u.perfil.charAt(0).toUpperCase() + u.perfil.slice(1) : 'Usuário',
          status: u.status ? 'Ativo' : 'Inativo',
          telefone: u.contato,
          dataCadastro: u.criado_em ? new Date(u.criado_em).toLocaleDateString('pt-BR') : '',
        }
      }
    } catch {
      // fallback
    }
    return usuariosMock.find((item) => item.id === id)
  },

  create: async (data: any): Promise<Usuario> => {
    const payload = {
      departamento_id: Number(data.departamentoId) || 1,
      nome: data.nome,
      email: data.email,
      senha: data.senha || 'scopi123',
      matricula: data.matricula || undefined,
      contato: data.telefone || undefined,
      perfil: (data.perfil || 'usuario').toLowerCase(),
      status: data.status === 'Ativo',
    }

    const res = await fetch('/api/usuarios', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    })

    const resData = await res.json()
    if (!res.ok) {
      const msg = resData.message || (resData.errors ? Object.values(resData.errors).flat().join(', ') : 'Erro ao cadastrar usuário')
      throw new Error(msg)
    }

    return {
      id: String(resData.id),
      matricula: resData.matricula || `100${String(resData.id).padStart(2, '0')}`,
      nome: resData.nome,
      email: resData.email,
      departamentoId: String(resData.departamento_id),
      perfil: resData.perfil ? resData.perfil.charAt(0).toUpperCase() + resData.perfil.slice(1) : 'Usuário',
      status: resData.status ? 'Ativo' : 'Inativo',
      telefone: resData.contato,
      dataCadastro: resData.criado_em ? new Date(resData.criado_em).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR'),
    }
  },

  update: async (id: string, data: Partial<Usuario>): Promise<Usuario> => {
    const payload: any = {}
    if (data.nome) payload.nome = data.nome
    if (data.email) payload.email = data.email
    if (data.departamentoId) payload.departamento_id = Number(data.departamentoId)
    if (data.perfil) payload.perfil = data.perfil.toLowerCase()
    if (data.matricula) payload.matricula = data.matricula
    if (data.telefone) payload.contato = data.telefone
    if (data.status) payload.status = data.status === 'Ativo'
    if (data.senha) payload.senha = data.senha

    const res = await fetch(`/api/usuarios/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    })

    const resData = await res.json()
    if (!res.ok) {
      const msg = resData.message || (resData.errors ? Object.values(resData.errors).flat().join(', ') : 'Erro ao atualizar usuário')
      throw new Error(msg)
    }

    return {
      id: String(resData.id),
      matricula: resData.matricula || `100${String(resData.id).padStart(2, '0')}`,
      nome: resData.nome,
      email: resData.email,
      departamentoId: String(resData.departamento_id),
      perfil: resData.perfil ? resData.perfil.charAt(0).toUpperCase() + resData.perfil.slice(1) : 'Usuário',
      status: resData.status ? 'Ativo' : 'Inativo',
      telefone: resData.contato,
      dataCadastro: resData.criado_em ? new Date(resData.criado_em).toLocaleDateString('pt-BR') : '',
    }
  },

  setStatus: async (id: string, status: any): Promise<Usuario> => {
    const res = await fetch(`/api/usuarios/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ status: status === 'Ativo' }),
    })

    const resData = await res.json()
    if (!res.ok) {
      throw new Error('Erro ao alterar status do usuário')
    }

    return {
      id: String(resData.id),
      matricula: resData.matricula || `100${String(resData.id).padStart(2, '0')}`,
      nome: resData.nome,
      email: resData.email,
      departamentoId: String(resData.departamento_id),
      perfil: resData.perfil ? resData.perfil.charAt(0).toUpperCase() + resData.perfil.slice(1) : 'Usuário',
      status: resData.status ? 'Ativo' : 'Inativo',
      telefone: resData.contato,
      dataCadastro: resData.criado_em ? new Date(resData.criado_em).toLocaleDateString('pt-BR') : '',
    }
  },
}

export const FornecedoresService = buildCrudService<Fornecedor>(fornecedoresMock, 'F')
export const ProdutosService = buildCrudService<Produto>(produtosMock, 'P')
export const UnidadesMedidaService = buildCrudService<UnidadeMedida>(unidadesMock, 'UM')
export const SolicitacoesService = buildCrudService<Solicitacao>(solicitacoesMock, 'SOL')
export const CotacoesService = buildCrudService<Cotacao>(cotacoesMock, 'COT')
export const OrdensCompraService = buildCrudService<OrdemCompra>(ordensCompraMock, 'OC')
export const NotasEntradaService = buildCrudService<NotaEntrada>(notasEntradaMock, 'NE', 'nfe' as any)


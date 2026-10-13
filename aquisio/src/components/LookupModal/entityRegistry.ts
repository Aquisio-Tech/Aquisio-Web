import { LookupEntityConfig, LookupRow } from './types'
import { CategoriasService, UnidadesMedidaService } from '../../services/apiServices'

export const ENTITY_REGISTRY: Record<string, LookupEntityConfig> = {
  unidadesMedida: {
    entityKey: 'unidadesMedida',
    title: 'Buscar Unidade de Medida',
    headers: ['Sigla', 'Descrição', 'Tipo', 'Status'],
    searchPlaceholder: 'Buscar unidade por sigla, descrição ou tipo...',
    filters: [
      { key: 'sigla', label: 'Sigla', type: 'text', placeholder: 'Ex: UN' },
      { key: 'descricao', label: 'Descrição', type: 'text', placeholder: 'Descrição da unidade...' },
      { key: 'tipo', label: 'Tipo', type: 'text', placeholder: 'Ex: unidade' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: '', label: 'Todos' },
          { value: 'ativo', label: 'Ativo' },
          { value: 'inativo', label: 'Inativo' },
        ],
      },
    ],
    rows: [],
    loadRows: async () => {
      const items = await UnidadesMedidaService.list()
      return items
        .filter((u) => u.status)
        .map((u): LookupRow => {
          const descricao = u.descricao ?? ''
          const tipo = u.tipo ?? ''
          return {
            id: String(u.id),
            display: descricao ? `${u.sigla} - ${descricao}` : u.sigla,
            cells: [u.sigla, descricao, tipo, 'Ativo'],
            data: { sigla: u.sigla, descricao, tipo, status: 'Ativo' },
          }
        })
    },
  },

  produtos: {
    entityKey: 'produtos',
    title: 'Buscar Produto',
    headers: ['Código', 'Descrição', 'Unidade', 'Categoria', 'Status'],
    searchPlaceholder: 'Buscar produto por código, descrição ou categoria...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: P-001' },
      { key: 'descricao', label: 'Descrição', type: 'text', placeholder: 'Nome ou descrição...' },
      {
        key: 'categoria',
        label: 'Categoria',
        type: 'lookup',
        placeholder: 'Selecione a categoria...',
        nestedEntity: 'categorias',
        nestedTitle: 'Buscar Categoria',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: '', label: 'Todos' },
          { value: 'ativo', label: 'Ativo' },
          { value: 'inativo', label: 'Inativo' },
        ],
      },
    ],
    rows: [
      { id: '1', display: 'P-001 - Resma Papel A4 75g', cells: ['P-001', 'Resma Papel A4 75g', 'PCT', 'Material de Escritório', 'Ativo'], data: { codigo: 'P-001', descricao: 'Resma Papel A4 75g', categoria: 'Material de Escritório', status: 'Ativo' } },
      { id: '2', display: 'P-002 - Grampeador de Mesa Metal', cells: ['P-002', 'Grampeador de Mesa Metal', 'UN', 'Material de Escritório', 'Ativo'], data: { codigo: 'P-002', descricao: 'Grampeador de Mesa Metal', categoria: 'Material de Escritório', status: 'Ativo' } },
      { id: '3', display: 'P-003 - Caneta Esferográfica Azul', cells: ['P-003', 'Caneta Esferográfica Azul', 'CX', 'Material de Escritório', 'Ativo'], data: { codigo: 'P-003', descricao: 'Caneta Esferográfica Azul', categoria: 'Material de Escritório', status: 'Ativo' } },
      { id: '4', display: 'P-004 - Cartucho Toner HP 85A', cells: ['P-004', 'Cartucho Toner HP 85A', 'UN', 'Informática / TI', 'Ativo'], data: { codigo: 'P-004', descricao: 'Cartucho Toner HP 85A', categoria: 'Informática / TI', status: 'Ativo' } },
      { id: '5', display: 'P-005 - Cabo de Rede Cat6 20m', cells: ['P-005', 'Cabo de Rede Cat6 20m', 'UN', 'Informática / TI', 'Ativo'], data: { codigo: 'P-005', descricao: 'Cabo de Rede Cat6 20m', categoria: 'Informática / TI', status: 'Ativo' } },
      { id: '6', display: 'P-006 - Licença Antivírus Corporativo', cells: ['P-006', 'Licença Antivírus Corporativo', 'LIC', 'Serviços Gerais', 'Ativo'], data: { codigo: 'P-006', descricao: 'Licença Antivírus Corporativo', categoria: 'Serviços Gerais', status: 'Ativo' } },
      { id: '7', display: 'P-007 - Café Torrado e Moído 1kg', cells: ['P-007', 'Café Torrado e Moído 1kg', 'KG', 'Limpeza e Copa', 'Ativo'], data: { codigo: 'P-007', descricao: 'Café Torrado e Moído 1kg', categoria: 'Limpeza e Copa', status: 'Ativo' } },
      { id: '8', display: 'P-008 - Detergente Neutro 5L', cells: ['P-008', 'Detergente Neutro 5L', 'GL', 'Limpeza e Copa', 'Ativo'], data: { codigo: 'P-008', descricao: 'Detergente Neutro 5L', categoria: 'Limpeza e Copa', status: 'Ativo' } },
    ],
  },

  categorias: {
    entityKey: 'categorias',
    title: 'Buscar Categoria',
    headers: ['Código', 'Descrição', 'Status'],
    searchPlaceholder: 'Buscar categoria por código ou nome...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: CAT-001' },
      { key: 'nome', label: 'Nome / Descrição', type: 'text', placeholder: 'Nome da categoria...' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: '', label: 'Todos' },
          { value: 'ativo', label: 'Ativo' },
          { value: 'inativo', label: 'Inativo' },
        ],
      },
    ],
    rows: [],
    loadRows: async () => {
      const items = await CategoriasService.list()
      return items
        .filter((c) => c.status)
        .map((c): LookupRow => {
          const codigo = `CAT-${String(c.id).padStart(3, '0')}`
          return {
            id: String(c.id),
            display: c.nome,
            cells: [codigo, c.nome, 'Ativo'],
            data: { codigo, nome: c.nome, status: 'Ativo' },
          }
        })
    },
  },

  condicoes: {
    entityKey: 'condicoes',
    title: 'Buscar Condição de Pagamento',
    headers: ['Código', 'Descrição', 'Qtd. Parcelas', 'Status'],
    searchPlaceholder: 'Buscar condição de pagamento...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: CP-01' },
      { key: 'descricao', label: 'Descrição', type: 'text', placeholder: 'Ex: 30 Dias' },
    ],
    rows: [
      { id: 'cp-1', display: 'À Vista', cells: ['CP-01', 'À Vista', '1', 'Ativo'], data: { codigo: 'CP-01', descricao: 'À Vista' } },
      { id: 'cp-2', display: '30 Dias', cells: ['CP-02', '30 Dias', '1', 'Ativo'], data: { codigo: 'CP-02', descricao: '30 Dias' } },
      { id: 'cp-3', display: '30/60 Dias', cells: ['CP-03', '30/60 Dias', '2', 'Ativo'], data: { codigo: 'CP-03', descricao: '30/60 Dias' } },
      { id: 'cp-4', display: '30/60/90 Dias', cells: ['CP-04', '30/60/90 Dias', '3', 'Ativo'], data: { codigo: 'CP-04', descricao: '30/60/90 Dias' } },
    ],
  },

  departamentos: {
    entityKey: 'departamentos',
    title: 'Buscar Departamento',
    headers: ['Código', 'Nome', 'Gerente Responsável', 'Centro de Custo', 'Status'],
    searchPlaceholder: 'Buscar departamento por código, nome ou gerente...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: DEP-01' },
      { key: 'nome', label: 'Nome do Departamento', type: 'text', placeholder: 'Nome...' },
      {
        key: 'gerente',
        label: 'Gerente Responsável',
        type: 'lookup',
        placeholder: 'Selecione o gerente...',
        nestedEntity: 'usuarios',
        nestedTitle: 'Buscar Gerente',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: '', label: 'Todos' },
          { value: 'ativo', label: 'Ativo' },
          { value: 'inativo', label: 'Inativo' },
        ],
      },
    ],
    rows: [
      { id: 'dep-1', display: 'DEP-01 - Tecnologia da Informação', cells: ['DEP-01', 'Tecnologia da Informação', 'Carlos Silva', 'CC-101', 'Ativo'], data: { codigo: 'DEP-01', nome: 'Tecnologia da Informação', gerente: 'Carlos Silva', status: 'Ativo' } },
      { id: 'dep-2', display: 'DEP-02 - Compras & Suprimentos', cells: ['DEP-02', 'Compras & Suprimentos', 'Mariana Santos', 'CC-102', 'Ativo'], data: { codigo: 'DEP-02', nome: 'Compras & Suprimentos', gerente: 'Mariana Santos', status: 'Ativo' } },
      { id: 'dep-3', display: 'DEP-03 - Financeiro & Contábil', cells: ['DEP-03', 'Financeiro & Contábil', 'Roberto Souza', 'CC-103', 'Ativo'], data: { codigo: 'DEP-03', nome: 'Financeiro & Contábil', gerente: 'Roberto Souza', status: 'Ativo' } },
      { id: 'dep-4', display: 'DEP-04 - Recursos Humanos', cells: ['DEP-04', 'Recursos Humanos', 'Fernanda Lima', 'CC-104', 'Ativo'], data: { codigo: 'DEP-04', nome: 'Recursos Humanos', gerente: 'Fernanda Lima', status: 'Ativo' } },
      { id: 'dep-5', display: 'DEP-05 - Logística & Operações', cells: ['DEP-05', 'Logística & Operações', 'Lucas Oliveira', 'CC-105', 'Ativo'], data: { codigo: 'DEP-05', nome: 'Logística & Operações', gerente: 'Lucas Oliveira', status: 'Ativo' } },
      { id: 'dep-6', display: 'DEP-06 - Comercial & Vendas', cells: ['DEP-06', 'Comercial & Vendas', 'Beatriz Costa', 'CC-106', 'Ativo'], data: { codigo: 'DEP-06', nome: 'Comercial & Vendas', gerente: 'Beatriz Costa', status: 'Ativo' } },
    ],
  },

  usuarios: {
    entityKey: 'usuarios',
    title: 'Buscar Usuário',
    headers: ['Matrícula', 'Nome', 'Departamento', 'Perfil', 'Status'],
    searchPlaceholder: 'Buscar usuário por matrícula, nome ou depto...',
    filters: [
      { key: 'matricula', label: 'Matrícula', type: 'text', placeholder: 'Ex: US-001' },
      { key: 'nome', label: 'Nome Completo', type: 'text', placeholder: 'Nome...' },
      {
        key: 'departamento',
        label: 'Departamento',
        type: 'lookup',
        placeholder: 'Selecione o depto...',
        nestedEntity: 'departamentos',
        nestedTitle: 'Buscar Departamento',
      },
      {
        key: 'perfil',
        label: 'Perfil',
        type: 'select',
        options: [
          { value: '', label: 'Todos os Perfis' },
          { value: 'administrador', label: 'Administrador' },
          { value: 'comprador', label: 'Comprador' },
          { value: 'gerente', label: 'Gerente' },
          { value: 'contabilidade', label: 'Contabilidade' },
          { value: 'usuario', label: 'Usuário' },
        ],
      },
    ],
    rows: [
      { id: 'us-1', display: 'US-001 - Carlos Silva', cells: ['US-001', 'Carlos Silva', 'Tecnologia da Informação', 'Administrador', 'Ativo'], data: { matricula: 'US-001', nome: 'Carlos Silva', departamento: 'Tecnologia da Informação', perfil: 'administrador', status: 'Ativo' } },
      { id: 'us-2', display: 'US-002 - Mariana Santos', cells: ['US-002', 'Mariana Santos', 'Compras & Suprimentos', 'Comprador', 'Ativo'], data: { matricula: 'US-002', nome: 'Mariana Santos', departamento: 'Compras & Suprimentos', perfil: 'comprador', status: 'Ativo' } },
      { id: 'us-3', display: 'US-003 - Roberto Souza', cells: ['US-003', 'Roberto Souza', 'Financeiro & Contábil', 'Gerente', 'Ativo'], data: { matricula: 'US-003', nome: 'Roberto Souza', departamento: 'Financeiro & Contábil', perfil: 'gerente', status: 'Ativo' } },
      { id: 'us-4', display: 'US-004 - Fernanda Lima', cells: ['US-004', 'Fernanda Lima', 'Recursos Humanos', 'Usuário', 'Ativo'], data: { matricula: 'US-004', nome: 'Fernanda Lima', departamento: 'Recursos Humanos', perfil: 'usuario', status: 'Ativo' } },
      { id: 'us-5', display: 'US-005 - Lucas Oliveira', cells: ['US-005', 'Lucas Oliveira', 'Logística & Operações', 'Gerente', 'Ativo'], data: { matricula: 'US-005', nome: 'Lucas Oliveira', departamento: 'Logística & Operações', perfil: 'gerente', status: 'Ativo' } },
      { id: 'us-6', display: 'US-006 - Beatriz Costa', cells: ['US-006', 'Beatriz Costa', 'Comercial & Vendas', 'Usuário', 'Ativo'], data: { matricula: 'US-006', nome: 'Beatriz Costa', departamento: 'Comercial & Vendas', perfil: 'usuario', status: 'Ativo' } },
    ],
  },

  compradores: {
    entityKey: 'compradores',
    title: 'Buscar Comprador',
    headers: ['Matrícula', 'Nome', 'Departamento', 'Status'],
    searchPlaceholder: 'Buscar comprador...',
    filters: [
      { key: 'matricula', label: 'Matrícula', type: 'text', placeholder: 'Ex: US-002' },
      { key: 'nome', label: 'Nome Completo', type: 'text', placeholder: 'Nome...' },
    ],
    rows: [
      { id: 'us-2', display: 'US-002 - Mariana Santos', cells: ['US-002', 'Mariana Santos', 'Compras & Suprimentos', 'Ativo'], data: { matricula: 'US-002', nome: 'Mariana Santos', departamento: 'Compras & Suprimentos', perfil: 'comprador', status: 'Ativo' } },
    ],
  },

  fornecedores: {
    entityKey: 'fornecedores',
    title: 'Buscar Fornecedor',
    headers: ['Código', 'Razão Social', 'CNPJ', 'Cidade/UF', 'Categoria', 'Status'],
    searchPlaceholder: 'Buscar fornecedor por razão social, CNPJ ou cidade...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: F-001' },
      { key: 'razao_social', label: 'Razão Social / Nome', type: 'text', placeholder: 'Nome ou razão...' },
      { key: 'cnpj', label: 'CNPJ', type: 'text', placeholder: '00.000.000/0000-00' },
      {
        key: 'categoria',
        label: 'Categoria',
        type: 'lookup',
        placeholder: 'Filtrar por categoria...',
        nestedEntity: 'categorias',
        nestedTitle: 'Buscar Categoria',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: '', label: 'Todos' },
          { value: 'ativo', label: 'Ativo' },
          { value: 'inativo', label: 'Inativo' },
        ],
      },
    ],
    rows: [
      { id: 'forn-1', display: 'F-001 - Fornecedor Alpha Ltda', cells: ['F-001', 'Fornecedor Alpha Ltda', '11.222.333/0001-44', 'São Paulo/SP', 'Material de Escritório', 'Ativo'], data: { codigo: 'F-001', razao_social: 'Fornecedor Alpha Ltda', cnpj: '11.222.333/0001-44', cidade: 'São Paulo/SP', categoria: 'Material de Escritório', status: 'Ativo' } },
      { id: 'forn-2', display: 'F-002 - Fornecedor Beta S/A', cells: ['F-002', 'Fornecedor Beta S/A', '22.333.444/0001-55', 'Campinas/SP', 'Informática / TI', 'Inativo'], data: { codigo: 'F-002', razao_social: 'Fornecedor Beta S/A', cnpj: '22.333.444/0001-55', cidade: 'Campinas/SP', categoria: 'Informática / TI', status: 'Inativo' } },
      { id: 'forn-3', display: 'F-003 - Fornecedor Gamma ME', cells: ['F-003', 'Fornecedor Gamma ME', '33.444.555/0001-66', 'Rio de Janeiro/RJ', 'Serviços Gerais', 'Ativo'], data: { codigo: 'F-003', razao_social: 'Fornecedor Gamma ME', cnpj: '33.444.555/0001-66', cidade: 'Rio de Janeiro/RJ', categoria: 'Serviços Gerais', status: 'Ativo' } },
      { id: 'forn-4', display: 'F-004 - Fornecedor Delta Eireli', cells: ['F-004', 'Fornecedor Delta Eireli', '44.555.666/0001-77', 'Curitiba/PR', 'Insumos Industriais', 'Inativo'], data: { codigo: 'F-004', razao_social: 'Fornecedor Delta Eireli', cnpj: '44.555.666/0001-77', cidade: 'Curitiba/PR', categoria: 'Insumos Industriais', status: 'Inativo' } },
      { id: 'forn-5', display: 'F-005 - Fornecedor Epsilon Ltda', cells: ['F-005', 'Fornecedor Epsilon Ltda', '55.666.777/0001-88', 'Belo Horizonte/MG', 'Limpeza e Copa', 'Ativo'], data: { codigo: 'F-005', razao_social: 'Fornecedor Epsilon Ltda', cnpj: '55.666.777/0001-88', cidade: 'Belo Horizonte/MG', categoria: 'Limpeza e Copa', status: 'Ativo' } },
      { id: 'forn-6', display: 'F-006 - Fornecedor Zeta S/A', cells: ['F-006', 'Fornecedor Zeta S/A', '66.777.888/0001-99', 'Porto Alegre/RS', 'Equipamentos', 'Ativo'], data: { codigo: 'F-006', razao_social: 'Fornecedor Zeta S/A', cnpj: '66.777.888/0001-99', cidade: 'Porto Alegre/RS', categoria: 'Equipamentos', status: 'Ativo' } },
      { id: 'forn-7', display: 'F-007 - Fornecedor Eta ME', cells: ['F-007', 'Fornecedor Eta ME', '77.888.999/0001-00', 'Brasília/DF', 'Informática / TI', 'Ativo'], data: { codigo: 'F-007', razao_social: 'Fornecedor Eta ME', cnpj: '77.888.999/0001-00', cidade: 'Brasília/DF', categoria: 'Informática / TI', status: 'Ativo' } },
    ],
  },

  fornecedores_convite: {
    entityKey: 'fornecedores_convite',
    title: 'Buscar Fornecedor para Convite',
    headers: ['Código', 'Razão Social', 'CNPJ', 'Cidade/UF', 'Categoria', 'Status'],
    searchPlaceholder: 'Buscar fornecedor...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: F-001' },
      { key: 'razao_social', label: 'Razão Social / Nome', type: 'text', placeholder: 'Nome ou razão...' },
      { key: 'cnpj', label: 'CNPJ', type: 'text', placeholder: '00.000.000/0000-00' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: '', label: 'Todos' },
          { value: 'ativo', label: 'Ativo' },
          { value: 'inativo', label: 'Inativo' },
        ],
      },
    ],
    rows: [
      { id: 'forn-1', display: 'F-001 - Fornecedor Alpha Ltda', cells: ['F-001', 'Fornecedor Alpha Ltda', '11.222.333/0001-44', 'São Paulo/SP', 'Material de Escritório', 'Ativo'], data: { codigo: 'F-001', razao_social: 'Fornecedor Alpha Ltda', cnpj: '11.222.333/0001-44', cidade: 'São Paulo/SP', categoria: 'Material de Escritório', status: 'Ativo' } },
      { id: 'forn-2', display: 'F-002 - Fornecedor Beta S/A', cells: ['F-002', 'Fornecedor Beta S/A', '22.333.444/0001-55', 'Campinas/SP', 'Informática / TI', 'Inativo'], data: { codigo: 'F-002', razao_social: 'Fornecedor Beta S/A', cnpj: '22.333.444/0001-55', cidade: 'Campinas/SP', categoria: 'Informática / TI', status: 'Inativo' } },
      { id: 'forn-4', display: 'F-004 - Fornecedor Delta Eireli', cells: ['F-004', 'Fornecedor Delta Eireli', '44.555.666/0001-77', 'Curitiba/PR', 'Insumos Industriais', 'Inativo'], data: { codigo: 'F-004', razao_social: 'Fornecedor Delta Eireli', cnpj: '44.555.666/0001-77', cidade: 'Curitiba/PR', categoria: 'Insumos Industriais', status: 'Inativo' } },
      { id: 'forn-5', display: 'F-005 - Fornecedor Epsilon Ltda', cells: ['F-005', 'Fornecedor Epsilon Ltda', '55.666.777/0001-88', 'Belo Horizonte/MG', 'Limpeza e Copa', 'Ativo'], data: { codigo: 'F-005', razao_social: 'Fornecedor Epsilon Ltda', cnpj: '55.666.777/0001-88', cidade: 'Belo Horizonte/MG', categoria: 'Limpeza e Copa', status: 'Ativo' } },
      { id: 'forn-6', display: 'F-006 - Fornecedor Zeta S/A', cells: ['F-006', 'Fornecedor Zeta S/A', '66.777.888/0001-99', 'Porto Alegre/RS', 'Equipamentos', 'Ativo'], data: { codigo: 'F-006', razao_social: 'Fornecedor Zeta S/A', cnpj: '66.777.888/0001-99', cidade: 'Porto Alegre/RS', categoria: 'Equipamentos', status: 'Ativo' } },
      { id: 'forn-7', display: 'F-007 - Fornecedor Eta ME', cells: ['F-007', 'Fornecedor Eta ME', '77.888.999/0001-00', 'Brasília/DF', 'Informática / TI', 'Ativo'], data: { codigo: 'F-007', razao_social: 'Fornecedor Eta ME', cnpj: '77.888.999/0001-00', cidade: 'Brasília/DF', categoria: 'Informática / TI', status: 'Ativo' } },
    ],
  },

  transportadoras: {
    entityKey: 'transportadoras',
    title: 'Buscar Transportadora',
    headers: ['Código', 'Razão Social', 'CNPJ', 'Cidade/UF', 'Categoria', 'Status'],
    searchPlaceholder: 'Buscar transportadora...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: F-001' },
      { key: 'razao_social', label: 'Razão Social / Nome', type: 'text', placeholder: 'Nome ou razão...' },
      { key: 'cnpj', label: 'CNPJ', type: 'text', placeholder: '00.000.000/0000-00' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: '', label: 'Todos' },
          { value: 'ativo', label: 'Ativo' },
          { value: 'inativo', label: 'Inativo' },
        ],
      },
    ],
    rows: [
      { id: 'forn-3', display: 'F-003 - Fornecedor Gamma ME', cells: ['F-003', 'Fornecedor Gamma ME', '33.444.555/0001-66', 'Rio de Janeiro/RJ', 'Transportadora', 'Ativo'], data: { codigo: 'F-003', razao_social: 'Fornecedor Gamma ME', cnpj: '33.444.555/0001-66', cidade: 'Rio de Janeiro/RJ', categoria: 'Transportadora', status: 'Ativo' } },
      { id: 'forn-6', display: 'F-006 - Fornecedor Zeta S/A', cells: ['F-006', 'Fornecedor Zeta S/A', '66.777.888/0001-99', 'Porto Alegre/RS', 'Transportadora', 'Ativo'], data: { codigo: 'F-006', razao_social: 'Fornecedor Zeta S/A', cnpj: '66.777.888/0001-99', cidade: 'Porto Alegre/RS', categoria: 'Transportadora', status: 'Ativo' } },
    ],
  },

  condicoes_pagamento: {
    entityKey: 'condicoes_pagamento',
    title: 'Buscar Condição de Pagamento',
    headers: ['Código', 'Descrição', 'Parcelas', 'Dias', 'Status'],
    searchPlaceholder: 'Buscar condição por código ou descrição...',
    filters: [
      { key: 'codigo', label: 'Código', type: 'text', placeholder: 'Ex: CP-01' },
      { key: 'descricao', label: 'Descrição', type: 'text', placeholder: 'Descrição...' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: '', label: 'Todos' },
          { value: 'ativo', label: 'Ativo' },
          { value: 'inativo', label: 'Inativo' },
        ],
      },
    ],
    rows: [
      { id: 'cp-1', display: 'CP-01 - À Vista (PIX / Depósito)', cells: ['CP-01', 'À Vista (PIX / Depósito)', '1x', '0 dias', 'Ativo'], data: { codigo: 'CP-01', descricao: 'À Vista', status: 'Ativo' } },
      { id: 'cp-2', display: 'CP-02 - Boleto Bancário 30 Dias', cells: ['CP-02', 'Boleto Bancário 30 Dias', '1x', '30 dias', 'Ativo'], data: { codigo: 'CP-02', descricao: 'Boleto 30 Dias', status: 'Ativo' } },
      { id: 'cp-3', display: 'CP-03 - Parcelado 30 / 60 Dias', cells: ['CP-03', 'Parcelado 30 / 60 Dias', '2x', '60 dias', 'Ativo'], data: { codigo: 'CP-03', descricao: 'Parcelado 30/60', status: 'Ativo' } },
      { id: 'cp-4', display: 'CP-04 - Parcelado 30 / 60 / 90 Dias', cells: ['CP-04', 'Parcelado 30 / 60 / 90 Dias', '3x', '90 dias', 'Ativo'], data: { codigo: 'CP-04', descricao: 'Parcelado 30/60/90', status: 'Ativo' } },
      { id: 'cp-5', display: 'CP-05 - 14 Dias DDL', cells: ['CP-05', '14 Dias DDL', '1x', '14 dias', 'Ativo'], data: { codigo: 'CP-05', descricao: '14 Dias DDL', status: 'Ativo' } },
    ],
  },

  ordens: {
    entityKey: 'ordens',
    title: 'Buscar Ordem de Compra',
    headers: ['Número OC', 'Fornecedor', 'Data Emissão', 'Valor Total', 'Status'],
    searchPlaceholder: 'Buscar ordem por número ou fornecedor...',
    filters: [
      { key: 'numero', label: 'Número da OC', type: 'text', placeholder: 'Ex: OC-2024-001' },
      {
        key: 'fornecedor',
        label: 'Fornecedor',
        type: 'lookup',
        placeholder: 'Selecione o fornecedor...',
        nestedEntity: 'fornecedores',
        nestedTitle: 'Buscar Fornecedor',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: '', label: 'Todos' },
          { value: 'aprovada', label: 'Aprovada' },
          { value: 'pendente', label: 'Pendente' },
          { value: 'entregue', label: 'Entregue' },
        ],
      },
    ],
    rows: [
      { id: 'oc-1', display: 'OC-2024-001 - Fornecedor Alpha Ltda', cells: ['OC-2024-001', 'Fornecedor Alpha Ltda', '12/05/2024', 'R$ 12.450,00', 'Aprovada'], data: { numero: 'OC-2024-001', fornecedor: 'Fornecedor Alpha Ltda', status: 'Aprovada' } },
      { id: 'oc-2', display: 'OC-2024-002 - Fornecedor Beta S/A', cells: ['OC-2024-002', 'Fornecedor Beta S/A', '15/05/2024', 'R$ 8.320,00', 'Pendente'], data: { numero: 'OC-2024-002', fornecedor: 'Fornecedor Beta S/A', status: 'Pendente' } },
      { id: 'oc-3', display: 'OC-2024-003 - Fornecedor Gamma ME', cells: ['OC-2024-003', 'Fornecedor Gamma ME', '18/05/2024', 'R$ 3.100,00', 'Aprovada'], data: { numero: 'OC-2024-003', fornecedor: 'Fornecedor Gamma ME', status: 'Aprovada' } },
      { id: 'oc-4', display: 'OC-2024-004 - Fornecedor Delta Eireli', cells: ['OC-2024-004', 'Fornecedor Delta Eireli', '22/05/2024', 'R$ 19.800,00', 'Entregue'], data: { numero: 'OC-2024-004', fornecedor: 'Fornecedor Delta Eireli', status: 'Entregue' } },
      { id: 'oc-5', display: 'OC-2024-005 - Fornecedor Epsilon Ltda', cells: ['OC-2024-005', 'Fornecedor Epsilon Ltda', '26/05/2024', 'R$ 5.640,00', 'Aprovada'], data: { numero: 'OC-2024-005', fornecedor: 'Fornecedor Epsilon Ltda', status: 'Aprovada' } },
    ],
  },

  ordensItens: {
    entityKey: 'ordensItens',
    title: 'Buscar Item na OC',
    headers: ['Produto', 'Qtd', 'Preço Unit.', 'Status'],
    searchPlaceholder: 'Buscar item...',
    filters: [
      { key: 'produto', label: 'Produto', type: 'text', placeholder: 'Nome...' },
    ],
    rows: [
      { id: 'oci-1', display: 'Resma Papel A4 75g (100 UN)', cells: ['Resma Papel A4 75g', '100', 'R$ 25,00', 'Pendente'], data: {} },
      { id: 'oci-2', display: 'Grampeador de Mesa Metal (50 UN)', cells: ['Grampeador de Mesa Metal', '50', 'R$ 12,00', 'Pendente'], data: {} },
      { id: 'oci-3', display: 'Caneta Esferográfica Azul (200 CX)', cells: ['Caneta Esferográfica Azul', '200', 'R$ 4,50', 'Pendente'], data: {} },
    ],
  },

  cotacoes: {
    entityKey: 'cotacoes',
    title: 'Buscar Cotação',
    headers: ['Número Cotação', 'Solicitante', 'Data Abertura', 'Status'],
    searchPlaceholder: 'Buscar cotação por número ou solicitante...',
    filters: [
      { key: 'numero', label: 'Número Cotação', type: 'text', placeholder: 'Ex: COT-2024-089' },
      {
        key: 'usuario',
        label: 'Usuário Solicitante',
        type: 'lookup',
        placeholder: 'Selecione o solicitante...',
        nestedEntity: 'usuarios',
        nestedTitle: 'Buscar Usuário',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: '', label: 'Todos' },
          { value: 'aberta', label: 'Aberta' },
          { value: 'fechada', label: 'Fechada' },
          { value: 'concluida', label: 'Concluída' },
        ],
      },
    ],
    rows: [
      { id: 'cot-1', display: 'COT-2024-089 - Carlos Silva', cells: ['COT-2024-089', 'Carlos Silva', '10/05/2024', 'Concluída'], data: { numero: 'COT-2024-089', usuario: 'Carlos Silva', status: 'Concluída' } },
      { id: 'cot-2', display: 'COT-2024-090 - Mariana Santos', cells: ['COT-2024-090', 'Mariana Santos', '14/05/2024', 'Aberta'], data: { numero: 'COT-2024-090', usuario: 'Mariana Santos', status: 'Aberta' } },
      { id: 'cot-3', display: 'COT-2024-091 - Roberto Souza', cells: ['COT-2024-091', 'Roberto Souza', '18/05/2024', 'Em Análise'], data: { numero: 'COT-2024-091', usuario: 'Roberto Souza', status: 'Em Análise' } },
      { id: 'cot-4', display: 'COT-2024-092 - Fernanda Lima', cells: ['COT-2024-092', 'Fernanda Lima', '22/05/2024', 'Aberta'], data: { numero: 'COT-2024-092', usuario: 'Fernanda Lima', status: 'Aberta' } },
    ],
  },

  solicitacoes: {
    entityKey: 'solicitacoes',
    title: 'Buscar Solicitação',
    headers: ['Número', 'Departamento', 'Solicitante', 'Data', 'Status'],
    searchPlaceholder: 'Buscar solicitação por número, departamento...',
    filters: [
      { key: 'numero', label: 'Número da Solicitação', type: 'text', placeholder: 'Ex: SOL-2024-0101' },
      {
        key: 'departamento',
        label: 'Departamento',
        type: 'lookup',
        placeholder: 'Selecione o depto...',
        nestedEntity: 'departamentos',
        nestedTitle: 'Buscar Departamento',
      },
      {
        key: 'solicitante',
        label: 'Solicitante',
        type: 'lookup',
        placeholder: 'Selecione o solicitante...',
        nestedEntity: 'usuarios',
        nestedTitle: 'Buscar Solicitante',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: '', label: 'Todos' },
          { value: 'aprovada', label: 'Aprovada' },
          { value: 'pendente', label: 'Pendente' },
          { value: 'reprovada', label: 'Reprovada' },
        ],
      },
    ],
    rows: [
      { id: 'sol-1', display: 'SOL-2024-0101 - Tecnologia da Informação', cells: ['SOL-2024-0101', 'Tecnologia da Informação', 'Carlos Silva', '02/05/2024', 'Aprovada'], data: { numero: 'SOL-2024-0101', departamento: 'Tecnologia da Informação', solicitante: 'Carlos Silva', status: 'Aprovada' } },
      { id: 'sol-2', display: 'SOL-2024-0102 - Compras & Suprimentos', cells: ['SOL-2024-0102', 'Compras & Suprimentos', 'Mariana Santos', '05/05/2024', 'Pendente'], data: { numero: 'SOL-2024-0102', departamento: 'Compras & Suprimentos', solicitante: 'Mariana Santos', status: 'Pendente' } },
      { id: 'sol-3', display: 'SOL-2024-0103 - Financeiro & Contábil', cells: ['SOL-2024-0103', 'Financeiro & Contábil', 'Roberto Souza', '08/05/2024', 'Aprovada'], data: { numero: 'SOL-2024-0103', departamento: 'Financeiro & Contábil', solicitante: 'Roberto Souza', status: 'Aprovada' } },
      { id: 'sol-4', display: 'SOL-2024-0104 - Recursos Humanos', cells: ['SOL-2024-0104', 'Recursos Humanos', 'Fernanda Lima', '12/05/2024', 'Reprovada'], data: { numero: 'SOL-2024-0104', departamento: 'Recursos Humanos', solicitante: 'Fernanda Lima', status: 'Reprovada' } },
    ],
  },
}

/**
 * Heuristic helper: infers an entity key from a title if entity is not explicitly supplied.
 */
export function inferEntityKey(title?: string): string | undefined {
  if (!title) return undefined
  const t = title.toLowerCase()
  if (t.includes('categoria')) return 'categorias'
  if (t.includes('departamento')) return 'departamentos'
  if (t.includes('produto')) return 'produtos'
  if (t.includes('fornecedor')) return 'fornecedores'
  if (t.includes('transportadora')) return 'transportadoras'
  if (t.includes('usuário') || t.includes('usuario') || t.includes('gerente') || t.includes('solicitante')) return 'usuarios'
  if (t.includes('comprador')) return 'compradores'
  if (t.includes('ordem') || t.includes('oc')) return 'ordens'
  if (t.includes('cotação') || t.includes('cotacao')) return 'cotacoes'
  if (t.includes('solicitação') || t.includes('solicitacao')) return 'solicitacoes'
  if (t.includes('condição') || t.includes('condicao')) return 'condicoes_pagamento'
  return undefined
}

export function resolveLookupDisplays(entity: string, value: string): string[] {
  if (!value) return [];
  const config = ENTITY_REGISTRY[entity];
  if (!config) return [value.toLowerCase()];
  
  const valLower = value.toLowerCase();
  const matches = config.rows.filter((nr: any) => 
    nr.id.toLowerCase().includes(valLower) || 
    nr.display.toLowerCase().includes(valLower) ||
    (nr.data?.codigo && nr.data.codigo.toLowerCase().includes(valLower))
  );
  if (matches.length > 0) {
    return matches.map((m: any) => 
      (m.display.includes(' - ') ? m.display.split(' - ').slice(1).join(' - ') : m.display).toLowerCase()
    );
  }
  return [valLower];
}

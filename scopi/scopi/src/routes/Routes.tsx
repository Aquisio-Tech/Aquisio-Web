import { Suspense, lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { Route, Routes as ReactRoutes } from 'react-router-dom'
import DashboardLayout from '../layouts/DashboardLayout'
import type { Permission } from '../types/permissions'
import PrivateRoute from './PrivateRoute'

const LoginUsuario = lazy(() => import('../pages/LoginUsuario'))
const EsqueciSenha = lazy(() => import('../pages/RecuperarSenha/Solicitar'))
const RedefinirSenha = lazy(() => import('../pages/RecuperarSenha/Redefinir'))
const Inicio = lazy(() => import('../pages/Inicio'))

// Cadastros
const Usuarios = lazy(() => import('../pages/Cadastros/Usuarios'))
const Departamentos = lazy(() => import('../pages/Cadastros/Departamentos'))
const Fornecedores = lazy(() => import('../pages/Cadastros/Fornecedores'))
const Produtos = lazy(() => import('../pages/Cadastros/Produtos'))
const Categorias = lazy(() => import('../pages/Cadastros/Categorias'))
const CondicoesPagamento = lazy(() => import('../pages/Cadastros/CondicoesPagamento'))
const UnidadesMedida = lazy(() => import('../pages/Cadastros/UnidadesMedida'))

// Solicitações
const SolicitacoesListagem = lazy(() => import('../pages/Solicitacoes/Listagem'))
const SolicitacoesAutorizacoes = lazy(() => import('../pages/Solicitacoes/Autorizacoes'))

// Compras
const Cotacoes = lazy(() => import('../pages/Compras/Cotacoes'))
const OrdensCompra = lazy(() => import('../pages/Compras/OrdensCompra'))
const ComprasAutorizacoes = lazy(() => import('../pages/Compras/Autorizacoes'))

// Fiscal
const NotasEntrada = lazy(() => import('../pages/Fiscal/NotasEntrada'))
const ImportarNFe = lazy(() => import('../pages/Fiscal/ImportarNFe'))

// Portal do Fornecedor (público, acesso via token)
const PortalCotacao = lazy(() => import('../pages/PortalFornecedor/Cotacao'))
const PortalOrdemCompra = lazy(() => import('../pages/PortalFornecedor/OrdemCompra'))

type ProtectedRouteConfig = {
  path: string
  component: LazyExoticComponent<ComponentType<unknown>>
  permission: Permission
}

// TODO(futuro): para exigir permissão por tela, basta preencher/descomentar o
// `requiredPermission` de cada rota — o chunk lazy correspondente só é baixado
// após passar no PrivateRoute. Permissão ausente = permite (não quebra rotas atuais).
const PROTECTED_ROUTES: ProtectedRouteConfig[] = [
  { path: '/inicio', component: Inicio, permission: 'dashboard.view' },
  { path: '/cadastros/usuarios', component: Usuarios, permission: 'usuarios.view' },
  { path: '/cadastros/departamentos', component: Departamentos, permission: 'departamentos.view' },
  { path: '/cadastros/fornecedores', component: Fornecedores, permission: 'fornecedores.view' },
  { path: '/cadastros/produtos', component: Produtos, permission: 'produtos.view' },
  { path: '/cadastros/categorias', component: Categorias, permission: 'categorias.view' },
  { path: '/cadastros/condicoes-pagamento', component: CondicoesPagamento, permission: 'condicoes.view' },
  { path: '/cadastros/unidades-medida', component: UnidadesMedida, permission: 'unidades.view' },
  { path: '/solicitacoes', component: SolicitacoesListagem, permission: 'solicitacoes.view' },
  { path: '/solicitacoes/autorizacoes', component: SolicitacoesAutorizacoes, permission: 'solicitacoes.authorize' },
  { path: '/cotacoes', component: Cotacoes, permission: 'cotacoes.view' },
  { path: '/ordens-compra', component: OrdensCompra, permission: 'ordens.view' },
  { path: '/ordens-compra/autorizacoes', component: ComprasAutorizacoes, permission: 'ordens.authorize' },
  { path: '/notas-fiscais', component: NotasEntrada, permission: 'notas.view' },
  { path: '/notas-fiscais/importar', component: ImportarNFe, permission: 'notas.import' },
]

function Routes() {
  return (
    <Suspense fallback={<div>Carregando...</div>}>
      <ReactRoutes>
        <Route path="/" element={<LoginUsuario />} />
        <Route path="/esqueci-senha" element={<EsqueciSenha />} />
        <Route path="/redefinir-senha" element={<RedefinirSenha />} />
        <Route path="/fornecedor/cotacao/:token" element={<PortalCotacao />} />
        <Route path="/fornecedor/ordem/:token" element={<PortalOrdemCompra />} />

        <Route element={<PrivateRoute />}>
          <Route element={<DashboardLayout />}>
            {PROTECTED_ROUTES.map(({ path, component: Component, permission }) => (
              <Route
                key={path}
                path={path}
                element={
                  <PrivateRoute requiredPermission={permission}>
                    <Component />
                  </PrivateRoute>
                }
              />
            ))}
          </Route>
        </Route>
      </ReactRoutes>
    </Suspense>
  )
}

export default Routes

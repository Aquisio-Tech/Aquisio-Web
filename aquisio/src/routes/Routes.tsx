import { Suspense, lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { Route, Routes as ReactRoutes, Navigate } from 'react-router-dom'
import DashboardLayout from '../layouts/DashboardLayout'
import ErrorBoundary from '../components/ErrorBoundary'
import GlobalLoader from '../components/GlobalLoader'
import Erro500 from '../pages/Erros/Erro500'
import PortalCotacao from '../pages/PortalFornecedor/Cotacao'
import type { Permission } from '../types/permissions'
import PrivateRoute, { RequireAuth } from './PrivateRoute'

const LandingPage = lazy(() => import('../pages/LandingPage'))
const LoginUsuario = lazy(() => import('../pages/LoginUsuario'))
const EsqueciSenha = lazy(() => import('../pages/RecuperarSenha/Solicitar'))
const RedefinirSenha = lazy(() => import('../pages/RecuperarSenha/Redefinir'))
const Inicio = lazy(() => import('../pages/Inicio'))
const Superadmin = lazy(() => import('../pages/Superadmin'))
const SaasCustomers = lazy(() => import('../pages/Superadmin/Clientes'))
const OnboardingEmpresa = lazy(() => import('../pages/Onboarding/Empresa'))
const PortalCotacaoAcesso = lazy(() => import('../pages/PortalFornecedor/Acesso'))

// Páginas de Erro
const Erro403 = lazy(() => import('../pages/Erros/Erro403'))
const Erro404 = lazy(() => import('../pages/Erros/Erro404'))
const Erro503 = lazy(() => import('../pages/Erros/Erro503'))

// Cadastros
const Usuarios = lazy(() => import('../pages/Cadastros/Usuarios'))
const Departamentos = lazy(() => import('../pages/Cadastros/Departamentos'))
const Fornecedores = lazy(() => import('../pages/Cadastros/Fornecedores'))
const Produtos = lazy(() => import('../pages/Cadastros/Produtos'))
const Categorias = lazy(() => import('../pages/Cadastros/Categorias'))
const CondicoesPagamento = lazy(() => import('../pages/Cadastros/CondicoesPagamento'))
const UnidadesMedida = lazy(() => import('../pages/Cadastros/UnidadesMedida'))
const Empresas = lazy(() => import('../pages/Cadastros/Empresas'))

// Solicitações
const SolicitacoesListagem = lazy(() => import('../pages/Solicitacoes/Listagem'))
const SolicitacoesAutorizacoes = lazy(() => import('../pages/Solicitacoes/Autorizacoes'))

// Compras
const Cotacoes = lazy(() => import('../pages/Compras/Cotacoes'))
const OrdensCompra = lazy(() => import('../pages/Compras/OrdensCompra/Listagem'))
const ComprasAutorizacoes = lazy(() => import('../pages/Compras/Autorizacoes'))

// Fiscal
const NotasEntrada = lazy(() => import('../pages/Fiscal/NotasEntrada'))
const ImportarNFe = lazy(() => import('../pages/Fiscal/ImportarNFe'))

type ProtectedRouteConfig = {
  path: string
  component: LazyExoticComponent<ComponentType<unknown>>
  permission: Permission
  requiredRole?: 'superadmin'
}

// Cada rota protegida DECLARA sua permissão (deny-by-default no PrivateRoute).
// Sem `permission` aqui o acesso é negado para /403 — nunca "permite por omissão".
const PROTECTED_ROUTES: ProtectedRouteConfig[] = [
  { path: '/inicio', component: Inicio, permission: 'dashboard.view' },
  { path: '/superadmin', component: Superadmin, permission: 'superadmin.view', requiredRole: 'superadmin' },
  { path: '/superadmin/clientes', component: SaasCustomers, permission: 'superadmin.view', requiredRole: 'superadmin' },
  { path: '/cadastros/usuarios', component: Usuarios, permission: 'usuarios.view' },
  { path: '/cadastros/departamentos', component: Departamentos, permission: 'departamentos.view' },
  { path: '/cadastros/fornecedores', component: Fornecedores, permission: 'fornecedores.view' },
  { path: '/cadastros/produtos', component: Produtos, permission: 'produtos.view' },
  { path: '/cadastros/categorias', component: Categorias, permission: 'categorias.view' },
  { path: '/cadastros/condicoes-pagamento', component: CondicoesPagamento, permission: 'condicoes.view' },
  { path: '/cadastros/unidades-medida', component: UnidadesMedida, permission: 'unidades.view' },
  { path: '/cadastros/empresas', component: Empresas, permission: 'usuarios.manage' },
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
    <ErrorBoundary>
      <Suspense fallback={<GlobalLoader />}>
        <ReactRoutes>
          {/* Rotas Públicas */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/sobre" element={<LandingPage />} />
          <Route path="/login" element={<LoginUsuario />} />
          <Route path="/esqueci-senha" element={<EsqueciSenha />} />
          <Route path="/redefinir-senha" element={<RedefinirSenha />} />
          {/* Portal do Fornecedor */}
          <Route path="/portal" element={<Navigate to="/login" replace />} />
          <Route path="/portal/cotacao/:token" element={<PortalCotacaoAcesso />} />
          <Route path="/portal/cotacao/:token/preencher" element={<PortalCotacao />} />
          {/* Páginas de Erro Públicas ou Diretas */}
          <Route path="/500" element={<Erro500 />} />
          <Route path="/503" element={<Erro503 />} />

          {/* Rotas Protegidas no Layout Principal */}
          <Route element={<RequireAuth />}>
            <Route path="/onboarding/empresa" element={<OnboardingEmpresa />} />
            <Route element={<DashboardLayout />}>
              <Route path="/403" element={<Erro403 />} />
              <Route path="/404" element={<Erro404 />} />
              <Route path="/ordens" element={<Navigate to="/ordens-compra" replace />} />
              <Route path="/compras/ordens" element={<Navigate to="/ordens-compra" replace />} />
              <Route path="/compras/ordens-compra" element={<Navigate to="/ordens-compra" replace />} />
              <Route path="/compras/ordens-compra/autorizacoes" element={<Navigate to="/ordens-compra/autorizacoes" replace />} />
              <Route path="/compras/cotacoes" element={<Navigate to="/cotacoes" replace />} />
              <Route path="/cotacao" element={<Navigate to="/cotacoes" replace />} />
              <Route path="/solicitacao" element={<Navigate to="/solicitacoes" replace />} />
              <Route path="/compras/autorizacoes" element={<Navigate to="/ordens-compra/autorizacoes" replace />} />
              <Route path="/usuarios" element={<Navigate to="/cadastros/usuarios" replace />} />
              <Route path="/fornecedores" element={<Navigate to="/cadastros/fornecedores" replace />} />
              <Route path="/produtos" element={<Navigate to="/cadastros/produtos" replace />} />
              <Route path="/departamentos" element={<Navigate to="/cadastros/departamentos" replace />} />
              <Route path="/categorias" element={<Navigate to="/cadastros/categorias" replace />} />

              {PROTECTED_ROUTES.map(({ path, component: Component, permission, requiredRole }) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    <PrivateRoute requiredPermission={permission} requiredRole={requiredRole}>
                      <Component />
                    </PrivateRoute>
                  }
                />
              ))}
            </Route>
          </Route>

          {/* Rota Coringa 404 (Não Encontrado) */}
          <Route path="*" element={<Erro404 />} />
        </ReactRoutes>
      </Suspense>
    </ErrorBoundary>
  )
}

export default Routes

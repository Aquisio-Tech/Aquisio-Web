import { Route, Routes as ReactRoutes } from 'react-router-dom'
import DashboardLayout from '../layouts/DashboardLayout'
import LoginUsuario from '../pages/LoginUsuario'
import EsqueciSenha from '../pages/RecuperarSenha/Solicitar'
import RedefinirSenha from '../pages/RecuperarSenha/Redefinir'
import Inicio from '../pages/Inicio'

// Cadastros
import Usuarios from '../pages/Cadastros/Usuarios'
import Departamentos from '../pages/Cadastros/Departamentos'
import Fornecedores from '../pages/Cadastros/Fornecedores'
import Produtos from '../pages/Cadastros/Produtos'
import Categorias from '../pages/Cadastros/Categorias'
import CondicoesPagamento from '../pages/Cadastros/CondicoesPagamento'
import UnidadesMedida from '../pages/Cadastros/UnidadesMedida'

// Solicitações
import SolicitacoesListagem from '../pages/Solicitacoes/Listagem'
import SolicitacoesAutorizacoes from '../pages/Solicitacoes/Autorizacoes'

// Compras
import Cotacoes from '../pages/Compras/Cotacoes'
import OrdensCompra from '../pages/Compras/OrdensCompra'
import ComprasAutorizacoes from '../pages/Compras/Autorizacoes'

// Fiscal
import NotasEntrada from '../pages/Fiscal/NotasEntrada'
import ImportarNFe from '../pages/Fiscal/ImportarNFe'

// Portal do Fornecedor
import PortalCotacao from '../pages/PortalFornecedor/Cotacao'
import PortalOrdemCompra from '../pages/PortalFornecedor/OrdemCompra'

function Routes() {
  return (
    <ReactRoutes>
      <Route path="/" element={<LoginUsuario />} />
      <Route path="/esqueci-senha" element={<EsqueciSenha />} />
      <Route path="/redefinir-senha" element={<RedefinirSenha />} />
      <Route path="/fornecedor/cotacao/:token" element={<PortalCotacao />} />
      <Route path="/fornecedor/ordem/:token" element={<PortalOrdemCompra />} />

      <Route element={<DashboardLayout />}>
        <Route path="/inicio" element={<Inicio />} />

        {/* Cadastros */}
        <Route path="/cadastros/usuarios" element={<Usuarios />} />
        <Route path="/cadastros/departamentos" element={<Departamentos />} />
        <Route path="/cadastros/fornecedores" element={<Fornecedores />} />
        <Route path="/cadastros/produtos" element={<Produtos />} />
        <Route path="/cadastros/categorias" element={<Categorias />} />
        <Route path="/cadastros/condicoes-pagamento" element={<CondicoesPagamento />} />
        <Route path="/cadastros/unidades-medida" element={<UnidadesMedida />} />

        {/* Solicitações */}
        <Route path="/solicitacoes" element={<SolicitacoesListagem />} />
        <Route path="/solicitacoes/autorizacoes" element={<SolicitacoesAutorizacoes />} />

        {/* Compras */}
        <Route path="/cotacoes" element={<Cotacoes />} />
        <Route path="/ordens-compra" element={<OrdensCompra />} />
        <Route path="/ordens-compra/autorizacoes" element={<ComprasAutorizacoes />} />

        {/* Fiscal */}
        <Route path="/notas-fiscais" element={<NotasEntrada />} />
        <Route path="/notas-fiscais/importar" element={<ImportarNFe />} />
      </Route>
    </ReactRoutes>
  )
}

export default Routes

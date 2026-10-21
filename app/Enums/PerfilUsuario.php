<?php

namespace App\Enums;

enum PerfilUsuario: string
{
    case Superadmin = 'superadmin';
    case Administrador = 'administrador';
    case Cadastrador = 'cadastrador';
    case Comprador = 'comprador';
    case Gerente = 'gerente';
    case Contabilidade = 'contabilidade';
    case Usuario = 'usuario';

    /**
     * Retorna a lista de permissões associadas a cada perfil.
     *
     * @return array<int, string>
     */
    public function permissoes(): array
    {
        return match ($this) {
            self::Superadmin => [
                'dashboard.view',
                'admin.global-view', 'admin.configuration', 'admin.audit', 'admin.data-migration',
                'empresas.view', 'empresas.manage',
                'usuarios.view', 'usuarios.manage',
                'departamentos.view', 'departamentos.manage',
                'fornecedores.view', 'fornecedores.manage',
                'produtos.view', 'produtos.manage',
                'categorias.view', 'categorias.manage',
                'condicoes.view', 'condicoes.manage',
                'unidades.view', 'unidades.manage',
                'solicitacoes.view', 'solicitacoes.create', 'solicitacoes.create.delegated', 'solicitacoes.authorize',
                'cotacoes.view', 'cotacoes.manage',
                'ordens.view', 'ordens.manage', 'ordens.authorize',
                'notas.view', 'notas.manage', 'notas.import',
            ],
            self::Administrador => [
                'dashboard.view',
                'usuarios.view', 'usuarios.manage',
                'departamentos.view', 'departamentos.manage',
                'fornecedores.view', 'fornecedores.manage',
                'produtos.view', 'produtos.manage',
                'categorias.view', 'categorias.manage',
                'condicoes.view', 'condicoes.manage',
                'unidades.view', 'unidades.manage',
                'solicitacoes.view', 'solicitacoes.create', 'solicitacoes.create.delegated', 'solicitacoes.authorize',
                'cotacoes.view', 'cotacoes.manage',
                'ordens.view', 'ordens.manage', 'ordens.authorize',
                'notas.view', 'notas.manage', 'notas.import',
            ],
            self::Cadastrador => [
                'dashboard.view',
                'departamentos.view', 'departamentos.manage',
                'fornecedores.view', 'fornecedores.manage',
                'produtos.view', 'produtos.manage',
                'categorias.view', 'categorias.manage',
                'condicoes.view', 'condicoes.manage',
                'unidades.view', 'unidades.manage',
                'solicitacoes.view', 'solicitacoes.create',
            ],
            self::Comprador => [
                'dashboard.view',
                'departamentos.view',
                'fornecedores.view',
                'produtos.view',
                'categorias.view',
                'condicoes.view',
                'unidades.view',
                'solicitacoes.view', 'solicitacoes.create',
                'cotacoes.view', 'cotacoes.manage',
                'ordens.view', 'ordens.manage',
                'notas.view',
            ],
            self::Gerente => [
                'dashboard.view',
                'usuarios.view',
                'departamentos.view',
                'fornecedores.view',
                'produtos.view',
                'categorias.view',
                'condicoes.view',
                'unidades.view',
                'solicitacoes.view', 'solicitacoes.create', 'solicitacoes.authorize',
                'cotacoes.view',
                'ordens.view', 'ordens.authorize',
                'notas.view',
            ],
            self::Contabilidade => [
                'dashboard.view',
                'departamentos.view',
                'fornecedores.view',
                'produtos.view',
                'categorias.view',
                'condicoes.view',
                'unidades.view',
                'solicitacoes.view',
                'cotacoes.view',
                'ordens.view',
                'notas.view', 'notas.manage', 'notas.import',
            ],
            self::Usuario => [
                'dashboard.view',
                'fornecedores.view',
                'produtos.view',
                'solicitacoes.view', 'solicitacoes.create',
            ],
        };
    }
}

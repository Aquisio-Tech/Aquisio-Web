@extends('errors.layout')

@section('title', 'Acesso Não Autorizado (403)')

@section('content')
    <div class="icon-circle" style="background: #fef2f2; border: 2px solid #fecaca; color: #dc2626;">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            <circle cx="12" cy="16" r="1"></circle>
        </svg>
    </div>
    <div>
        <span class="code-badge" style="background: #fee2e2; color: #b91c1c;">Erro 403 • Proibido</span>
    </div>
    <h1>Acesso Não Autorizado</h1>
    <p>Você não possui as permissões necessárias para acessar este recurso corporativo. Se acredita que isto é um erro, contate o administrador do sistema.</p>
    <div class="actions">
        <a href="javascript:history.back()" class="btn btn-primary">Voltar à página anterior</a>
        <a href="{{ url('/') }}" class="btn btn-secondary">Página Inicial</a>
    </div>
@endsection

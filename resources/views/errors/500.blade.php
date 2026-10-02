@extends('errors.layout')

@section('title', 'Erro Interno do Servidor (500)')

@section('content')
    <div class="icon-circle" style="background: #fff7ed; border: 2px solid #fed7aa; color: #ea580c;">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
        </svg>
    </div>
    <div>
        <span class="code-badge" style="background: #ffedd5; color: #c2410c;">Erro 500 • Falha Interna</span>
    </div>
    <h1>Algo deu errado no servidor</h1>
    <p>Ocorreu uma falha inesperada durante a execução da operação no servidor. A equipe técnica já foi notificada para investigação.</p>
    <div class="actions">
        <a href="javascript:location.reload()" class="btn btn-primary">Tentar novamente</a>
        <a href="{{ url('/') }}" class="btn btn-secondary">Página Inicial</a>
    </div>
@endsection

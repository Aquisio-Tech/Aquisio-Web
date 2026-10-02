@extends('errors.layout')

@section('title', 'Página Não Encontrada (404)')

@section('content')
    <div class="icon-circle" style="background: #eff6ff; border: 2px solid #bfdbfe; color: #1e40af;">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            <line x1="8" y1="11" x2="14" y2="11"></line>
        </svg>
    </div>
    <div>
        <span class="code-badge" style="background: #dbeafe; color: #1d4ed8;">Erro 404 • Não Encontrado</span>
    </div>
    <h1>Página Não Encontrada</h1>
    <p>O recurso que você tentou acessar não existe, foi transferido ou está temporariamente indisponível.</p>
    <div class="actions">
        <a href="javascript:history.back()" class="btn btn-primary">Voltar à página anterior</a>
        <a href="{{ url('/') }}" class="btn btn-secondary">Página Inicial</a>
    </div>
@endsection

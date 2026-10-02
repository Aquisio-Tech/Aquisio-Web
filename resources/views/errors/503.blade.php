@extends('errors.layout')

@section('title', 'Sistema em Manutenção (503)')

@section('content')
    <div class="icon-circle" style="background: #f8fafc; border: 2px solid #cbd5e1; color: #475569;">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
        </svg>
    </div>
    <div>
        <span class="code-badge" style="background: #e2e8f0; color: #334155;">Erro 503 • Manutenção</span>
    </div>
    <h1>Sistema em Manutenção</h1>
    <p>O AQUISIO está temporariamente indisponível para atualização programada de segurança e manutenção de rotina. Retornaremos em instantes.</p>
    <div class="actions">
        <a href="javascript:location.reload()" class="btn btn-primary">Verificar disponibilidade</a>
    </div>
@endsection

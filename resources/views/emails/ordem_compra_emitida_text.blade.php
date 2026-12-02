@php
    $itensAtivos = $ordem->itens->where('status', '!=', 'cancelado');
    $somaProdutos = (float) $ordem->valor_produtos > 0
        ? (float) $ordem->valor_produtos
        : (float) $itensAtivos->sum(fn ($i) => (float) $i->quantidade * (float) $i->preco_unitario);
    $somaImpostos = (float) $ordem->valor_impostos > 0
        ? (float) $ordem->valor_impostos
        : (float) $itensAtivos->sum(fn ($i) => (float) $i->valor_impostos);
    $somaTotal = (float) $ordem->valor_total > 0
        ? (float) $ordem->valor_total
        : ($somaProdutos + $somaImpostos + (float) $ordem->valor_frete);
    $empresaNome = $ordem->empresa?->nome_fantasia ?: $ordem->empresa?->razao_social ?: 'AQUISIO';
    $fornecedorNome = $ordem->fornecedor?->nome_fantasia ?: $ordem->fornecedor?->razao_social ?: 'Fornecedor';
@endphp
Olá, {{ $fornecedorNome }},

Segue em anexo a Ordem de Compra {{ $codigoOrdem }} emitida por {{ $empresaNome }}.

Resumo:
- Número: {{ $codigoOrdem }}
- Valor total: R$ {{ number_format($somaTotal, 2, ',', '.') }} ({{ count($itensAtivos) }} item(ns))
- Condição de pagamento: {{ $ordem->condicaoPagamento?->descricao ?: 'Conforme combinado' }}
- Frete: {{ $ordem->modalidadeFrete?->descricao ?: 'Conforme combinado' }}
- Prazo de entrega: {{ $ordem->prazo_entrega ? $ordem->prazo_entrega.' dia(s)' : 'A combinar' }}
- Comprador: {{ $ordem->compradorResponsavel?->nome ?: 'Setor de Compras' }}
@if ($ordem->observacao)
- Observações: {{ $ordem->observacao }}
@endif

Você também pode visualizar ou baixar o PDF oficial pelo link:
{{ $pdfUrl }}

Atenciosamente,
{{ $empresaNome }} · AQUISIO

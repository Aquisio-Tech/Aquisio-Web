@php
    $moeda = fn ($valorMonetario) => 'R$ '.number_format((float) $valorMonetario, 2, ',', '.');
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
@endphp
AQUISIO — ORDEM DE COMPRA {{ $codigoOrdem }} ({{ $ordem->status === 'enviado' ? 'Enviada ao fornecedor' : 'Autorizada' }})

Prezado(a) {{ $ordem->fornecedor?->nome_fantasia ?: $ordem->fornecedor?->razao_social }},

Informamos a emissão da ordem de compra abaixo.

1. DADOS DA ORDEM
- Empresa compradora: {{ $ordem->empresa?->nome_fantasia ?: $ordem->empresa?->razao_social ?: 'AQUISIO' }}
- Estabelecimento: {{ $ordem->estabelecimento?->nome ?: 'Matriz' }}
- Comprador: {{ $ordem->compradorResponsavel?->nome ?: 'Setor de Compras' }}
- Emissão: {{ $ordem->data_emissao ? $ordem->data_emissao->format('d/m/Y') : now()->format('d/m/Y') }}
- Prazo de entrega: {{ $ordem->prazo_entrega ? $ordem->prazo_entrega.' dias' : '—' }}
- Condição de pagamento: {{ $ordem->condicaoPagamento?->descricao ?: '—' }}
- Modalidade de frete: {{ $ordem->modalidadeFrete?->descricao ?: '—' }}
- Documento do fornecedor: {{ $ordem->fornecedor?->cnpj ?: $ordem->fornecedor?->cpf ?: '—' }}
@if ($ordem->observacao)
- Observações: {{ $ordem->observacao }}
@endif

2. ITENS
@foreach ($itensAtivos as $item)
- [{{ $item->produto?->codigo ?: 'ITEM-'.$item->id }}] {{ $item->produto?->nome ?: 'Produto' }} — {{ number_format((float) $item->quantidade, 2, ',', '.') }} {{ $item->produto?->unidadeMedida?->sigla ?: 'UN' }} x {{ $moeda($item->preco_unitario) }} = {{ $moeda((float) $item->quantidade * (float) $item->preco_unitario + (float) $item->valor_impostos) }}
@endforeach

3. TOTAIS
- Produtos: {{ $moeda($somaProdutos) }}
- Impostos: {{ $moeda($somaImpostos) }}
- Frete: {{ $moeda($ordem->valor_frete) }}
- Total da ordem: {{ $moeda($somaTotal) }}

4. DOCUMENTO EM PDF
Acesse o PDF oficial da Ordem de Compra: {{ $pdfUrl }}

AQUISIO · Gestão de Compras e Cotações


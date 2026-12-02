<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Ordem de Compra {{ $codigoOrdem }}</title>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; font-size: 14px; line-height: 1.6;">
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
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
        <tr>
            <td style="padding: 16px 24px; border-bottom: 1px solid #e2e8f0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                        <td align="left" style="font-size: 17px; font-weight: 700; color: #1e40af;">AQUISIO</td>
                        <td align="right" style="font-size: 12px; color: #64748b;">Ordem de Compra {{ $codigoOrdem }}</td>
                    </tr>
                </table>
            </td>
        </tr>
        <tr>
            <td style="padding: 24px;">
                <p style="margin: 0 0 14px 0;">
                    Olá, <strong>{{ $fornecedorNome }}</strong>,
                </p>
                <p style="margin: 0 0 16px 0; color: #334155;">
                    Segue em anexo a Ordem de Compra <strong>{{ $codigoOrdem }}</strong> emitida por <strong>{{ $empresaNome }}</strong>{{ $ordem->estabelecimento?->nome ? ' (' . $ordem->estabelecimento->nome . ')' : '' }}.
                </p>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; margin-bottom: 18px;">
                    <tr>
                        <td style="padding: 14px 16px; font-size: 13px; color: #334155; line-height: 1.7;">
                            <div><strong>Número:</strong> {{ $codigoOrdem }}</div>
                            <div><strong>Valor total:</strong> R$ {{ number_format($somaTotal, 2, ',', '.') }} ({{ count($itensAtivos) }} {{ count($itensAtivos) === 1 ? 'item' : 'itens' }})</div>
                            <div><strong>Condição de pagamento:</strong> {{ $ordem->condicaoPagamento?->descricao ?: 'Conforme combinado' }}</div>
                            <div><strong>Frete:</strong> {{ $ordem->modalidadeFrete?->descricao ?: 'Conforme combinado' }}</div>
                            <div><strong>Prazo de entrega:</strong> {{ $ordem->prazo_entrega ? $ordem->prazo_entrega . ' dia(s)' : 'A combinar' }}</div>
                            <div><strong>Comprador:</strong> {{ $ordem->compradorResponsavel?->nome ?: 'Setor de Compras' }}</div>
                            @if ($ordem->observacao)
                                <div><strong>Observações:</strong> {{ $ordem->observacao }}</div>
                            @endif
                        </td>
                    </tr>
                </table>

                <p style="margin: 0 0 18px 0; font-size: 13px; color: #475569;">
                    Todos os itens, dados cadastrais e valores detalhados estão no PDF oficial em anexo. Você também pode acessá-lo pelo link abaixo:
                </p>

                <p style="margin: 0 0 8px 0;">
                    <a href="{{ $pdfUrl }}" target="_blank" style="display: inline-block; background-color: #1e40af; color: #ffffff !important; text-decoration: none; font-weight: 600; font-size: 13px; padding: 10px 20px; border-radius: 6px;">Visualizar / Baixar PDF da Ordem</a>
                </p>
            </td>
        </tr>
        <tr>
            <td style="padding: 12px 24px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                Enviado por {{ $empresaNome }} via AQUISIO
            </td>
        </tr>
    </table>
</body>
</html>

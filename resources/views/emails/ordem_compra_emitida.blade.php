<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <title>Ordem de Compra - {{ $codigoOrdem }}</title>
    <style>
        body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
        table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        body {
            margin: 0 !important;
            padding: 24px 12px !important;
            background-color: #f8fafc;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #0f172a;
            font-size: 13px;
            line-height: 1.5;
        }
        @media only screen and (max-width: 600px) {
            .email-card { width: 100% !important; max-width: 100% !important; }
            .col-stack { display: block !important; width: 100% !important; padding-right: 0 !important; margin-bottom: 12px !important; }
            .kpi-cell { display: block !important; width: 100% !important; border-left: 0 !important; border-bottom: 1px solid #e2e8f0 !important; box-sizing: border-box !important; }
            .kpi-cell-last { border-bottom: 0 !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a;">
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
    @endphp
    <center>
        <table role="presentation" class="email-card" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 720px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);">
            <!-- Top Header (Separado em 2 células de tabela para nunca sobrepor) -->
            <tr>
                <td style="padding: 16px 24px; border-bottom: 1px solid #e2e8f0; background-color: #ffffff;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                            <td align="left" style="font-size: 18px; font-weight: 700; color: #1e40af; letter-spacing: 0.02em;">AQUISIO</td>
                            <td align="right" style="font-size: 12.5px; font-weight: 500; color: #64748b;">Compras &middot; Ordem de Compra</td>
                        </tr>
                    </table>
                </td>
            </tr>

            <!-- Capa do Documento com Estilo Original -->
            <tr>
                <td style="padding: 18px 24px 16px; background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 14px;">
                        <tr>
                            <td align="left" style="vertical-align: middle;">
                                <h1 style="margin: 0; font-size: 16px; font-weight: 700; color: #0f172a; line-height: 1.3;">
                                    Ordem de Compra - <span style="white-space: nowrap;">{{ $codigoOrdem }}</span>
                                </h1>
                            </td>
                            <td align="right" style="vertical-align: middle; white-space: nowrap;">
                                <span style="display: inline-block; font-size: 12px; font-weight: 600; color: #15803d; background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 2px 10px; border-radius: 999px;">
                                    {{ $ordem->status === 'enviado' ? 'Enviada ao fornecedor' : 'Autorizada' }}
                                </span>
                            </td>
                        </tr>
                    </table>

                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 14px;">
                        <tr>
                            <td class="col-stack" width="25%" style="width: 25%; padding: 0 16px 0 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Fornecedor</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 600; color: #0f172a;">{{ $ordem->fornecedor?->nome_fantasia ?: $ordem->fornecedor?->razao_social ?: '—' }}</span>
                            </td>
                            <td class="col-stack" width="25%" style="width: 25%; padding: 0 16px 0 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Comprador</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 600; color: #0f172a;">{{ $ordem->compradorResponsavel?->nome ?: 'Setor de Compras' }}</span>
                            </td>
                            <td class="col-stack" width="25%" style="width: 25%; padding: 0 16px 0 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Emissão</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 600; color: #0f172a;">{{ $ordem->data_emissao ? $ordem->data_emissao->format('d/m/Y') : now()->format('d/m/Y') }}</span>
                            </td>
                            <td class="col-stack" width="25%" style="width: 25%; padding: 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Prazo de entrega</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 600; color: #0f172a;">{{ $ordem->prazo_entrega ? $ordem->prazo_entrega . ' dias' : '—' }}</span>
                            </td>
                        </tr>
                    </table>

                    <!-- Faixa de Totais em 4 Colunas no Estilo Original -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; border-collapse: separate; border-spacing: 0; overflow: hidden;">
                        <tr>
                            <td class="kpi-cell" width="25%" style="width: 25%; padding: 10px 14px; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b;">Produtos</span>
                                <span style="display: block; margin-top: 2px; color: #0f172a; font-size: 15px; font-weight: 600; white-space: nowrap;">R$ {{ number_format($somaProdutos, 2, ',', '.') }}</span>
                            </td>
                            <td class="kpi-cell" width="25%" style="width: 25%; padding: 10px 14px; border-left: 1px solid #e2e8f0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b;">Impostos</span>
                                <span style="display: block; margin-top: 2px; color: #0f172a; font-size: 15px; font-weight: 600; white-space: nowrap;">R$ {{ number_format($somaImpostos, 2, ',', '.') }}</span>
                            </td>
                            <td class="kpi-cell" width="25%" style="width: 25%; padding: 10px 14px; border-left: 1px solid #e2e8f0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b;">Frete</span>
                                <span style="display: block; margin-top: 2px; color: #0f172a; font-size: 15px; font-weight: 600; white-space: nowrap;">R$ {{ number_format((float) $ordem->valor_frete, 2, ',', '.') }}</span>
                            </td>
                            <td class="kpi-cell kpi-cell-last" width="25%" bgcolor="#eff6ff" style="width: 25%; padding: 10px 14px; background-color: #eff6ff; border-left: 1px solid #e2e8f0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #1e40af;">Total da ordem</span>
                                <span style="display: block; margin-top: 2px; color: #1e40af; font-size: 17px; font-weight: 700; white-space: nowrap;">R$ {{ number_format($somaTotal, 2, ',', '.') }}</span>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>

            <!-- Corpo -->
            <tr>
                <td style="padding: 20px 24px 24px;">
                    <h3 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: #0f172a;">Dados gerais</h3>

                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                            <td class="col-stack" width="33.33%" style="width: 33.33%; padding: 0 16px 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Empresa compradora</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 400; color: #0f172a;">{{ $ordem->empresa?->nome_fantasia ?: $ordem->empresa?->razao_social ?: 'AQUISIO' }}</span>
                            </td>
                            <td class="col-stack" width="33.33%" style="width: 33.33%; padding: 0 16px 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Estabelecimento</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 400; color: #0f172a;">{{ $ordem->estabelecimento?->nome ?: 'Matriz' }}</span>
                            </td>
                            <td class="col-stack" width="33.33%" style="width: 33.33%; padding: 0 0 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Documento fornecedor</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 400; color: #0f172a;">{{ $ordem->fornecedor?->cnpj ?: $ordem->fornecedor?->cpf ?: '—' }}</span>
                            </td>
                        </tr>
                        <tr>
                            <td class="col-stack" width="33.33%" style="width: 33.33%; padding: 0 16px 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Condição de pagamento</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 400; color: #0f172a;">{{ $ordem->condicaoPagamento?->descricao ?: '—' }}</span>
                            </td>
                            <td class="col-stack" width="33.33%" style="width: 33.33%; padding: 0 16px 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Modalidade de frete</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 400; color: #0f172a;">{{ $ordem->modalidadeFrete?->descricao ?: '—' }}</span>
                            </td>
                            <td class="col-stack" width="33.33%" style="width: 33.33%; padding: 0 0 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Origem</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 400; color: #0f172a;">{{ $ordem->cotacao ? 'Cotação #' . $ordem->cotacao->numero : 'Compra direta' }}</span>
                            </td>
                        </tr>
                        @if ($ordem->observacao)
                            <tr>
                                <td colspan="3" style="padding: 0 0 4px 0; vertical-align: top;">
                                    <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Observações</span>
                                    <span style="display: block; font-size: 13.5px; font-weight: 400; color: #0f172a;">{{ $ordem->observacao }}</span>
                                </td>
                            </tr>
                        @endif
                    </table>

                    <div style="border-top: 1px solid #e2e8f0; margin: 6px 0 18px 0;"></div>

                    <!-- Tabela de Itens com Todas as 7 Colunas Originais -->
                    <h3 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: #0f172a;">Itens ({{ count($itensAtivos) }})</h3>

                    <div style="width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 18px;">
                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="min-width: 580px; border-collapse: collapse; font-size: 13px;">
                            <thead>
                                <tr style="background-color: #f1f5f9; border-bottom: 1px solid #cbd5e1;">
                                    <th align="left" style="height: 40px; padding: 0 12px; color: #475569; font-size: 12.5px; font-weight: 700; white-space: nowrap;">Código</th>
                                    <th align="left" style="height: 40px; padding: 0 12px; color: #475569; font-size: 12.5px; font-weight: 700;">Produto</th>
                                    <th align="center" style="height: 40px; padding: 0 12px; color: #475569; font-size: 12.5px; font-weight: 700; white-space: nowrap;">Unid.</th>
                                    <th align="right" style="height: 40px; padding: 0 12px; color: #475569; font-size: 12.5px; font-weight: 700; white-space: nowrap;">Qtd.</th>
                                    <th align="right" style="height: 40px; padding: 0 12px; color: #475569; font-size: 12.5px; font-weight: 700; white-space: nowrap;">Preço unit.</th>
                                    <th align="right" style="height: 40px; padding: 0 12px; color: #475569; font-size: 12.5px; font-weight: 700; white-space: nowrap;">Impostos</th>
                                    <th align="right" style="height: 40px; padding: 0 12px; color: #475569; font-size: 12.5px; font-weight: 700; white-space: nowrap;">Subtotal</th>
                                </tr>
                            </thead>
                            <tbody>
                                @foreach ($itensAtivos as $item)
                                    <tr style="border-bottom: 1px solid #e2e8f0;">
                                        <td align="left" style="height: 44px; padding: 6px 12px; font-weight: 600; color: #0f172a; white-space: nowrap;">
                                            {{ $item->produto?->codigo ?: 'ITEM-' . $item->id }}
                                        </td>
                                        <td align="left" style="height: 44px; padding: 6px 12px; color: #0f172a;">
                                            {{ $item->produto?->nome ?: 'Produto #' . $item->produto_id }}
                                        </td>
                                        <td align="center" style="height: 44px; padding: 6px 12px; color: #64748b; white-space: nowrap;">
                                            {{ $item->produto?->unidadeMedida?->sigla ?: 'UN' }}
                                        </td>
                                        <td align="right" style="height: 44px; padding: 6px 12px; color: #0f172a; white-space: nowrap;">
                                            {{ number_format((float) $item->quantidade, 2, ',', '.') }}
                                        </td>
                                        <td align="right" style="height: 44px; padding: 6px 12px; color: #0f172a; white-space: nowrap;">
                                            R$ {{ number_format((float) $item->preco_unitario, 2, ',', '.') }}
                                        </td>
                                        <td align="right" style="height: 44px; padding: 6px 12px; color: #0f172a; white-space: nowrap;">
                                            R$ {{ number_format((float) $item->valor_impostos, 2, ',', '.') }}
                                        </td>
                                        <td align="right" style="height: 44px; padding: 6px 12px; font-weight: 600; color: #0f172a; white-space: nowrap;">
                                            R$ {{ number_format((float) ($item->quantidade * $item->preco_unitario + $item->valor_impostos), 2, ',', '.') }}
                                        </td>
                                    </tr>
                                @endforeach
                            </tbody>
                        </table>
                    </div>

                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top: 1px solid #e2e8f0; margin-top: 18px;">
                        <tr>
                            <td align="left" style="padding-top: 16px; font-size: 12px; color: #64748b;">
                                Consulte o documento completo da ordem de compra em formato PDF.
                            </td>
                            <td align="right" style="padding-top: 16px;">
                                <a href="{{ $pdfUrl }}" target="_blank" class="btn-mobile" style="display: inline-block; background-color: #1e40af; color: #ffffff !important; text-decoration: none; font-weight: 600; font-size: 13px; padding: 10px 22px; border-radius: 4px; text-align: center; white-space: nowrap;">Visualizar / Baixar PDF da Ordem</a>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>

            <!-- Rodapé -->
            <tr>
                <td style="padding: 12px 24px; background-color: #f8fafc; border-top: 1px solid #e2e8f0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                            <td align="left" style="font-size: 12px; color: #64748b;">AQUISIO &middot; Gestão de Compras e Cotações</td>
                            <td align="right" style="font-size: 12px; color: #64748b;">{{ date('Y') }}</td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </center>
</body>
</html>

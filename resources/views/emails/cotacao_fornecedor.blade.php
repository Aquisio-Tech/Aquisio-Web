<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <title>Cotação - COT-{{ str_pad((string) $cotacao->numero, 4, '0', STR_PAD_LEFT) }}</title>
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
            .action-stack { display: block !important; width: 100% !important; text-align: center !important; margin-bottom: 12px !important; }
            .btn-mobile { display: block !important; width: 100% !important; text-align: center !important; box-sizing: border-box !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a;">
    <center>
        <table role="presentation" class="email-card" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 680px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);">
            <!-- Top Header (Separado em 2 células de tabela para nunca sobrepor) -->
            <tr>
                <td style="padding: 16px 24px; border-bottom: 1px solid #e2e8f0; background-color: #ffffff;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                            <td align="left" style="font-size: 18px; font-weight: 700; color: #1e40af; letter-spacing: 0.02em;">AQUISIO</td>
                            <td align="right" style="font-size: 12.5px; font-weight: 500; color: #64748b;">Portal do Fornecedor</td>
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
                                    Cotação - COT-{{ str_pad((string) $cotacao->numero, 4, '0', STR_PAD_LEFT) }}
                                </h1>
                            </td>
                            <td align="right" style="vertical-align: middle; white-space: nowrap;">
                                <span style="display: inline-block; font-size: 12px; font-weight: 600; color: #1e40af; background-color: #eff6ff; border: 1px solid #bfdbfe; padding: 2px 10px; border-radius: 999px;">
                                    Convite para proposta
                                </span>
                            </td>
                        </tr>
                    </table>

                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                            <td class="col-stack" width="25%" style="width: 25%; padding: 0 16px 0 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Empresa compradora</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 600; color: #0f172a;">{{ $cotacao->empresa?->nome_fantasia ?: $cotacao->empresa?->razao_social ?: 'AQUISIO' }}</span>
                            </td>
                            <td class="col-stack" width="25%" style="width: 25%; padding: 0 16px 0 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Estabelecimento</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 600; color: #0f172a;">{{ $cotacao->estabelecimento?->nome ?: 'Matriz' }}</span>
                            </td>
                            <td class="col-stack" width="25%" style="width: 25%; padding: 0 16px 0 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Comprador</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 600; color: #0f172a;">{{ $comprador?->nome ?: 'Setor de Compras' }}</span>
                            </td>
                            <td class="col-stack" width="25%" style="width: 25%; padding: 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Encerramento</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 600; color: #0f172a;">{{ $cotacao->data_encerramento?->format('d/m/Y H:i') ?: '—' }}</span>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>

            <!-- Corpo -->
            <tr>
                <td style="padding: 20px 24px 24px;">
                    <p style="margin: 0 0 16px 0; font-size: 13px; color: #64748b; line-height: 1.5;">
                        Olá, <strong>{{ $fornecedor->nome_fantasia ?: $fornecedor->razao_social }}</strong>. Sua empresa foi convidada a registrar proposta comercial para os itens abaixo.
                    </p>

                    <h3 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: #0f172a;">Dados de acesso ao portal</h3>

                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                            <td class="col-stack" width="50%" style="width: 50%; padding: 0 16px 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Razão social</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 400; color: #0f172a;">{{ $fornecedor->razao_social }}</span>
                            </td>
                            <td class="col-stack" width="50%" style="width: 50%; padding: 0 0 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">{{ $fornecedor->tipo_documento === 'cpf' ? 'CPF' : 'CNPJ' }}</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 400; color: #0f172a;">{{ $fornecedor->tipo_documento === 'cpf' ? $fornecedor->cpf : $fornecedor->cnpj }}</span>
                            </td>
                        </tr>
                        <tr>
                            <td colspan="2" style="padding: 0 0 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 4px;">Token do convite</span>
                                <div style="display: block; padding: 8px 12px; background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 4px; color: #1e40af; font-size: 13px; font-weight: 600; word-break: break-all;">
                                    {{ $token }}
                                </div>
                            </td>
                        </tr>
                        @if ($cotacao->observacao)
                            <tr>
                                <td colspan="2" style="padding: 0 0 4px 0; vertical-align: top;">
                                    <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Observações da cotação</span>
                                    <span style="display: block; font-size: 13.5px; font-weight: 400; color: #0f172a;">{{ $cotacao->observacao }}</span>
                                </td>
                            </tr>
                        @endif
                    </table>

                    <div style="border-top: 1px solid #e2e8f0; margin: 6px 0 18px 0;"></div>

                    <!-- Tabela de Itens com Todas as 5 Colunas Originais -->
                    <h3 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: #0f172a;">Itens solicitados ({{ count($itens) }})</h3>

                    <div style="width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 18px;">
                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="min-width: 520px; border-collapse: collapse; font-size: 13px;">
                            <thead>
                                <tr style="background-color: #f1f5f9; border-bottom: 1px solid #cbd5e1;">
                                    <th align="left" style="height: 40px; padding: 0 12px; color: #475569; font-size: 12.5px; font-weight: 700; white-space: nowrap;">Código</th>
                                    <th align="left" style="height: 40px; padding: 0 12px; color: #475569; font-size: 12.5px; font-weight: 700;">Produto</th>
                                    <th align="center" style="height: 40px; padding: 0 12px; color: #475569; font-size: 12.5px; font-weight: 700; white-space: nowrap;">Unid.</th>
                                    <th align="right" style="height: 40px; padding: 0 12px; color: #475569; font-size: 12.5px; font-weight: 700; white-space: nowrap;">Quantidade</th>
                                    <th align="right" style="height: 40px; padding: 0 12px; color: #475569; font-size: 12.5px; font-weight: 700; white-space: nowrap;">Prazo sugerido</th>
                                </tr>
                            </thead>
                            <tbody>
                                @foreach ($itens as $item)
                                    <tr style="border-bottom: 1px solid #e2e8f0;">
                                        <td align="left" style="height: 44px; padding: 6px 12px; font-weight: 600; color: #0f172a; white-space: nowrap;">
                                            {{ $item->produto?->codigo ?: 'ITEM-' . $item->id }}
                                        </td>
                                        <td align="left" style="height: 44px; padding: 6px 12px; color: #0f172a;">
                                            {{ $item->produto?->nome ?: 'Produto' }}
                                        </td>
                                        <td align="center" style="height: 44px; padding: 6px 12px; color: #64748b; white-space: nowrap;">
                                            {{ $item->produto?->unidadeMedida?->sigla ?: 'UN' }}
                                        </td>
                                        <td align="right" style="height: 44px; padding: 6px 12px; font-weight: 600; color: #0f172a; white-space: nowrap;">
                                            {{ number_format((float) $item->quantidade_solicitada, 2, ',', '.') }}
                                        </td>
                                        <td align="right" style="height: 44px; padding: 6px 12px; color: #0f172a; white-space: nowrap;">
                                            {{ $item->prazo_entrega_sugerido ? $item->prazo_entrega_sugerido . ' dias' : '—' }}
                                        </td>
                                    </tr>
                                @endforeach
                            </tbody>
                        </table>
                    </div>

                    <!-- Aviso Informativo -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 4px; margin: 16px 0;">
                        <tr>
                            <td style="padding: 10px 14px; font-size: 13px; color: #1e3a8a; line-height: 1.5;">
                                O link abaixo dá acesso direto ao Portal do Fornecedor enquanto a cotação estiver aberta. Você poderá preencher e atualizar sua proposta dentro do prazo de validade.
                            </td>
                        </tr>
                    </table>

                    <!-- Ações: Link e Botão Estruturados em Tabela para NUNCA Sobrepor -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top: 1px solid #e2e8f0; padding-top: 16px;">
                        <tr>
                            <td class="action-stack" align="left" style="vertical-align: middle; padding-right: 12px; font-size: 12px; color: #64748b; word-break: break-all;">
                                Link direto: <a href="{{ $portalUrl }}" style="color: #1e40af; text-decoration: underline; word-break: break-all;">{{ $portalUrl }}</a>
                            </td>
                            <td class="action-stack" align="right" style="vertical-align: middle; white-space: nowrap;">
                                <a href="{{ $portalUrl }}" target="_blank" class="btn-mobile" style="display: inline-block; background-color: #1e40af; color: #ffffff !important; text-decoration: none; font-weight: 600; font-size: 13px; padding: 10px 20px; border-radius: 4px; text-align: center; white-space: nowrap;">Abrir Portal do Fornecedor</a>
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

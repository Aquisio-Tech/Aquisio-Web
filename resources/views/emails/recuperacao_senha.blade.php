<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <title>Recuperação de Senha - AQUISIO</title>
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
            .btn-mobile { display: block !important; width: 100% !important; text-align: center !important; box-sizing: border-box !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a;">
    <center>
        <table role="presentation" class="email-card" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);">
            <!-- Top Header -->
            <tr>
                <td style="padding: 16px 24px; border-bottom: 1px solid #e2e8f0; background-color: #ffffff;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                            <td align="left" style="font-size: 18px; font-weight: 700; color: #1e40af; letter-spacing: 0.02em;">AQUISIO</td>
                            <td align="right" style="font-size: 12.5px; font-weight: 500; color: #64748b;">Acesso Corporativo</td>
                        </tr>
                    </table>
                </td>
            </tr>

            <!-- Capa do Documento -->
            <tr>
                <td style="padding: 18px 24px 16px; background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
                    <h1 style="margin: 0 0 4px 0; font-size: 16px; font-weight: 700; color: #0f172a; line-height: 1.3;">Redefinição de senha</h1>
                    <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.5;">Olá, {{ $usuario->nome }}. Recebemos uma solicitação para redefinir a senha da sua conta.</p>
                </td>
            </tr>

            <!-- Corpo -->
            <tr>
                <td style="padding: 20px 24px 24px;">
                    <h3 style="margin: 0 0 14px 0; font-size: 14px; font-weight: 700; color: #0f172a;">Conta solicitante</h3>

                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                            <td class="col-stack" width="50%" style="width: 50%; padding: 0 16px 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Nome completo</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 600; color: #0f172a;">{{ $usuario->nome }}</span>
                            </td>
                            <td class="col-stack" width="50%" style="width: 50%; padding: 0 0 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Matrícula</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 600; color: #0f172a;">{{ $usuario->matricula ?: '—' }}</span>
                            </td>
                        </tr>
                        <tr>
                            <td class="col-stack" width="50%" style="width: 50%; padding: 0 16px 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">E-mail corporativo</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 500; color: #1e40af; word-break: break-all;">{{ $usuario->email }}</span>
                            </td>
                            <td class="col-stack" width="50%" style="width: 50%; padding: 0 0 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Perfil</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 500; color: #0f172a;">{{ ucfirst($usuario->perfil ?: 'usuario') }}</span>
                            </td>
                        </tr>
                    </table>

                    <div style="border-top: 1px solid #e2e8f0; margin: 6px 0 18px 0;"></div>

                    <!-- Aviso de Validade -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 4px; margin-bottom: 18px;">
                        <tr>
                            <td style="padding: 10px 14px; font-size: 13px; color: #92400e; line-height: 1.5;">
                                <strong>Validade do link:</strong> este endereço é de uso único e expira em <strong>1 hora</strong>. Caso você não tenha solicitado a alteração, basta ignorar este e-mail.
                            </td>
                        </tr>
                    </table>

                    <!-- Caixa de Endereço com Word-break Seguro (Sem Duplicação de URL) -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 4px; margin-bottom: 18px;">
                        <tr>
                            <td style="padding: 10px 12px; font-size: 12px; color: #64748b; word-break: break-all;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 4px;">Endereço para redefinição</span>
                                <a href="{{ $resetUrl }}" style="color: #1e40af; text-decoration: underline; word-break: break-all;">{{ $resetUrl }}</a>
                            </td>
                        </tr>
                    </table>

                    <!-- Botão CTA à direita -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top: 1px solid #e2e8f0;">
                        <tr>
                            <td align="right" style="padding-top: 16px;">
                                <a href="{{ $resetUrl }}" target="_blank" class="btn-mobile" style="display: inline-block; background-color: #1e40af; color: #ffffff !important; text-decoration: none; font-weight: 600; font-size: 13px; padding: 10px 22px; border-radius: 4px; text-align: center;">Redefinir senha</a>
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

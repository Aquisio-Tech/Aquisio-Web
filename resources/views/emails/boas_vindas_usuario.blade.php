<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <title>Bem-vindo ao AQUISIO — Credenciais de Primeiro Acesso</title>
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
            <!-- Top Header (Separado em 2 colunas para nunca colidir) -->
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
                    <h1 style="margin: 0 0 4px 0; font-size: 16px; font-weight: 700; color: #0f172a; line-height: 1.3;">Olá, {{ $usuario->nome }}</h1>
                    <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.5;">
                        @if ($isPasswordReset ?? false)
                            Uma nova senha provisória de acesso foi gerada para sua conta. Confira seus dados e utilize a credencial abaixo para acessar o sistema.
                        @else
                            Seu cadastro foi concluído. Confira seus dados de lotação e sua senha provisória de acesso.
                        @endif
                    </p>
                </td>
            </tr>

            <!-- Corpo -->
            <tr>
                <td style="padding: 20px 24px 24px;">
                    <h3 style="margin: 0 0 14px 0; font-size: 14px; font-weight: 700; color: #0f172a;">Dados do usuário</h3>

                    <!-- Grade de Dados com Nome Completo adicionado -->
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
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Departamento</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 500; color: #0f172a;">{{ $usuario->departamento ? ($usuario->departamento->codigo . ' · ' . $usuario->departamento->nome) : '—' }}</span>
                            </td>
                        </tr>
                        <tr>
                            <td class="col-stack" width="50%" style="width: 50%; padding: 0 16px 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Empresa</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 500; color: #0f172a;">{{ $usuario->empresa?->nome_fantasia ?: $usuario->empresa?->razao_social ?: 'AQUISIO' }}</span>
                            </td>
                            <td class="col-stack" width="50%" style="width: 50%; padding: 0 0 14px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 2px;">Perfil de acesso</span>
                                <span style="display: block; font-size: 13.5px; font-weight: 500; color: #0f172a;">{{ ucfirst($usuario->perfil ?: 'usuario') }}</span>
                            </td>
                        </tr>
                        <tr>
                            <td colspan="2" style="padding: 0 0 4px 0; vertical-align: top;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 4px;">Situação</span>
                                <span style="display: inline-block; font-size: 12px; font-weight: 600; color: #15803d; background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 2px 10px; border-radius: 999px;">{{ $usuario->status ? 'Ativo' : 'Inativo' }}</span>
                            </td>
                        </tr>
                    </table>

                    <div style="border-top: 1px solid #e2e8f0; margin: 16px 0 18px 0;"></div>

                    <!-- Credencial de Primeiro Acesso -->
                    <h3 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: #0f172a;">Credencial de primeiro acesso</h3>

                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 16px;">
                        <tr>
                            <td style="padding: 14px 16px;">
                                <span style="display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 4px;">Senha provisória</span>
                                <span style="display: inline-block; padding: 6px 12px; background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 4px; color: #1e40af; font-size: 14px; font-weight: 600; letter-spacing: 0.02em;">{{ $senhaProvisoria }}</span>
                            </td>
                        </tr>
                    </table>

                    <!-- Aviso de Segurança -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 4px; margin-bottom: 20px;">
                        <tr>
                            <td style="padding: 10px 14px; font-size: 13px; color: #92400e; line-height: 1.5;">
                                <strong>Recomendação de segurança:</strong> utilize a senha provisória acima para entrar no sistema e altere-a no menu do usuário (canto superior direito &rarr; <em>Alterar senha</em>).
                            </td>
                        </tr>
                    </table>

                    <!-- Ações (Botão à direita no PC, responsivo no mobile) -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top: 1px solid #e2e8f0; padding-top: 16px;">
                        <tr>
                            <td align="right" style="padding-top: 16px;">
                                <a href="{{ $loginUrl }}" target="_blank" class="btn-mobile" style="display: inline-block; background-color: #1e40af; color: #ffffff !important; text-decoration: none; font-weight: 600; font-size: 13px; padding: 10px 22px; border-radius: 4px; text-align: center;">Entrar no AQUISIO</a>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>

            <!-- Rodapé (Com espaçamento correto antes do ano) -->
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

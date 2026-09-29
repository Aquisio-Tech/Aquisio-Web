<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Recuperação de Senha - SCOPi</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background-color: #f4f6f8;
            margin: 0;
            padding: 24px;
            color: #1f2937;
        }
        .container {
            max-width: 580px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 12px;
            border: 1px solid #e5e7eb;
            overflow: hidden;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
        }
        .header {
            background-color: #0b192c;
            padding: 32px 24px;
            text-align: center;
        }
        .header h1 {
            color: #ffffff;
            font-size: 24px;
            font-weight: 700;
            margin: 0;
            letter-spacing: 1px;
        }
        .header span {
            color: #10b981;
        }
        .content {
            padding: 32px 28px;
            line-height: 1.6;
        }
        .greeting {
            font-size: 18px;
            font-weight: 600;
            color: #111827;
            margin-bottom: 16px;
        }
        p {
            font-size: 15px;
            color: #4b5563;
            margin: 14px 0;
        }
        .btn-wrapper {
            text-align: center;
            margin: 32px 0;
        }
        .btn {
            display: inline-block;
            background-color: #1b4965;
            color: #ffffff !important;
            text-decoration: none;
            font-weight: 600;
            font-size: 15px;
            padding: 14px 32px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(27, 73, 101, 0.2);
        }
        .badge-info {
            background-color: #eff6ff;
            border-left: 4px solid #3b82f6;
            padding: 12px 16px;
            border-radius: 4px;
            margin: 20px 0;
            font-size: 14px;
            color: #1e40af;
        }
        .token-fallback {
            background-color: #f9fafb;
            border: 1px dashed #d1d5db;
            padding: 14px;
            border-radius: 6px;
            font-size: 13px;
            word-break: break-all;
            color: #6b7280;
            margin-top: 24px;
        }
        .footer {
            background-color: #f9fafb;
            border-top: 1px solid #e5e7eb;
            padding: 20px;
            text-align: center;
            font-size: 13px;
            color: #9ca3af;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>SCOP<span>i</span></h1>
        </div>
        <div class="content">
            <div class="greeting">Olá, {{ $usuario->nome }}!</div>
            <p>Recebemos uma solicitação para redefinir a senha de acesso à sua conta corporativa no sistema <strong>SCOPi</strong>.</p>
            <p>Para criar uma nova senha, clique no botão seguro abaixo:</p>

            <div class="btn-wrapper">
                <a href="{{ $resetUrl }}" class="btn" target="_blank">Redefinir Minha Senha</a>
            </div>

            <div class="badge-info">
                ⏰ Este link é válido por <strong>1 hora</strong> a partir do envio desta mensagem.
            </div>

            <p style="font-size: 14px; color: #6b7280;">Se você não solicitou a redefinição de senha, nenhuma ação é necessária. Sua senha atual permanecerá segura.</p>

            <div class="token-fallback">
                <strong>Problemas com o botão?</strong> Copie e cole o endereço abaixo no seu navegador:<br>
                <a href="{{ $resetUrl }}" style="color: #1b4965;">{{ $resetUrl }}</a>
            </div>
        </div>
        <div class="footer">
            &copy; {{ date('Y') }} SCOPi — Sistema de Compras e Cotações Corporativas. Todos os direitos reservados.
        </div>
    </div>
</body>
</html>

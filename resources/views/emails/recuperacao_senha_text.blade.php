AQUISIO — REDEFINIÇÃO DE SENHA

Olá, {{ $usuario->nome }}.

Recebemos uma solicitação para redefinir a senha da sua conta no AQUISIO.

CONTA SOLICITANTE
- Nome completo: {{ $usuario->nome }}
- E-mail corporativo: {{ $usuario->email }}
- Matrícula: {{ $usuario->matricula ?: '—' }}
- Perfil: {{ ucfirst($usuario->perfil ?: 'usuario') }}
- Solicitado em: {{ now()->format('d/m/Y H:i') }}

Para redefinir sua senha, acesse o link abaixo (válido por 1 hora, uso único):
{{ $resetUrl }}

Se você não solicitou a alteração, ignore este e-mail. Sua senha atual continua válida.

AQUISIO · Gestão de Compras e Cotações


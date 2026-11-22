AQUISIO — {{ ($isPasswordReset ?? false) ? 'NOVA SENHA PROVISÓRIA' : 'BEM-VINDO(A)' }}

Olá, {{ $usuario->nome }}.

{{ ($isPasswordReset ?? false) ? 'Uma nova senha provisória de acesso foi gerada para sua conta no AQUISIO.' : 'Seu cadastro no AQUISIO foi concluído.' }}

1. DADOS DO USUÁRIO
- Nome completo: {{ $usuario->nome }}
- E-mail corporativo (login): {{ $usuario->email }}
- Matrícula: {{ $usuario->matricula ?: '—' }}
- Perfil de acesso: {{ ucfirst($usuario->perfil ?: 'usuario') }}
- Empresa: {{ $usuario->empresa?->nome_fantasia ?: $usuario->empresa?->razao_social ?: 'AQUISIO' }}
- Departamento: {{ $usuario->departamento ? ($usuario->departamento->codigo.' · '.$usuario->departamento->nome) : '—' }}
- Situação: {{ $usuario->status ? 'Ativo' : 'Inativo' }}

2. CREDENCIAL DE PRIMEIRO ACESSO
- Senha provisória: {{ $senhaProvisoria }}

Recomendação de segurança: entre com seu e-mail e a senha provisória acima e altere-a no menu do usuário (canto superior direito → Alterar senha).

Acesse: {{ $loginUrl }}

AQUISIO · Gestão de Compras e Cotações


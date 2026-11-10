AQUISIO — CONVITE PARA COTAÇÃO #{{ $cotacao->numero }}

Prezado(a) {{ $fornecedor->nome_fantasia ?: $fornecedor->razao_social }},

Você foi convidado a enviar uma proposta comercial para a Cotação #{{ $cotacao->numero }}.

1. DADOS DA COTAÇÃO
- Empresa Compradora: {{ $cotacao->empresa?->nome_fantasia ?: $cotacao->empresa?->razao_social }}
- Unidade: {{ $cotacao->estabelecimento?->nome ?: 'Matriz' }}
- Comprador Responsável: {{ $comprador?->nome ?: 'Equipe de compras' }}
- Prazo Limite: {{ $cotacao->data_encerramento?->format('d/m/Y H:i') ?: 'Não informado' }}

2. CREDENCIAIS DE ACESSO AO PORTAL
- Razão Social: {{ $fornecedor->razao_social }}
- Documento ({{ $fornecedor->tipo_documento === 'cpf' ? 'CPF' : 'CNPJ' }}): {{ $fornecedor->tipo_documento === 'cpf' ? $fornecedor->cpf : $fornecedor->cnpj }}
- Token do Convite: {{ $token }}

3. ITENS SOLICITADOS
@foreach ($itens as $item)
- [{{ $item->produto?->codigo ?: 'ITEM' }}] {{ $item->produto?->nome ?: 'Produto' }} — Qtd: {{ number_format((float) $item->quantidade_solicitada, 2, ',', '.') }} {{ $item->produto?->unidadeMedida?->sigla ?: 'UN' }}
@endforeach

Acesse o Portal do Fornecedor pelo link abaixo para preencher e enviar sua proposta:
{{ $portalUrl }}

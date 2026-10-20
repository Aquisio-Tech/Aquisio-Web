Olá, {{ $fornecedor->nome_fantasia ?: $fornecedor->razao_social }}.

Você foi convidado a enviar uma proposta para a cotação nº {{ $cotacao->numero }}.
Empresa compradora: {{ $cotacao->empresa?->nome_fantasia ?: $cotacao->empresa?->razao_social }}
Comprador: {{ $comprador?->nome ?: 'Equipe de compras' }}
Prazo: {{ $cotacao->data_encerramento?->format('d/m/Y H:i') ?: 'não informado' }}

Itens:
@foreach ($itens as $item)
- {{ $item->produto?->nome ?: 'Produto' }} — {{ $item->quantidade_solicitada }}
@endforeach

Acesse o portal, confira os itens e envie sua proposta até o prazo informado:
{{ $portalUrl }}

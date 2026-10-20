<p>Olá, {{ $fornecedor->nome_fantasia ?: $fornecedor->razao_social }}.</p>
<p>Você foi convidado a enviar uma proposta para a cotação nº {{ $cotacao->numero }}.</p>
<p>Empresa compradora: {{ $cotacao->empresa?->nome_fantasia ?: $cotacao->empresa?->razao_social }}<br>
Comprador: {{ $comprador?->nome ?: 'Equipe de compras' }}<br>
Prazo: {{ $cotacao->data_encerramento?->format('d/m/Y H:i') ?: 'não informado' }}</p>
<ul>
@foreach ($itens as $item)
    <li>{{ $item->produto?->nome ?: 'Produto' }} — {{ $item->quantidade_solicitada }}</li>
@endforeach
</ul>
<p>Acesse o portal, confira os itens e envie sua proposta até o prazo informado. Em caso de dúvidas, contate o comprador pelo canal habitual da empresa.</p>
<p><a href="{{ $portalUrl }}">Acessar cotação e enviar proposta</a></p>

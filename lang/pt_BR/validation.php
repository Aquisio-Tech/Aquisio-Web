<?php

/*
|--------------------------------------------------------------------------
| Linhas de idioma de validação (pt-BR)
|--------------------------------------------------------------------------
|
| Mensagens em português para as regras de validação utilizadas pelo
| SCOPI-6P. O locale da aplicação é pt_BR (config/app.php + .env),
| mas o Laravel não distribui tradução — sem este arquivo, os erros
| chegam ao front como chaves cruas ("validation.required").
|
*/

return [
    'accepted' => 'O campo :attribute deve ser aceito.',
    'active_url' => 'O campo :attribute deve ser uma URL válida.',
    'after' => 'O campo :attribute deve ser uma data posterior a :date.',
    'array' => 'O campo :attribute deve ser uma lista.',
    'boolean' => 'O campo :attribute deve ser verdadeiro ou falso.',
    'confirmed' => 'A confirmação do campo :attribute não confere.',
    'date' => 'O campo :attribute deve ser uma data válida.',
    'digits' => 'O campo :attribute deve ter :digits dígitos.',
    'distinct' => 'O campo :attribute possui valor duplicado.',
    'email' => 'O campo :attribute deve ser um e-mail válido.',
    'exists' => 'O :attribute selecionado é inválido.',
    'gt' => [
        'numeric' => 'O campo :attribute deve ser maior que :value.',
    ],
    'in' => 'O :attribute selecionado é inválido.',
    'integer' => 'O campo :attribute deve ser um número inteiro.',
    'max' => [
        'numeric' => 'O campo :attribute não pode ser maior que :max.',
        'string' => 'O campo :attribute não pode ter mais que :max caracteres.',
        'array' => 'O campo :attribute não pode ter mais que :max itens.',
    ],
    'min' => [
        'numeric' => 'O campo :attribute deve ser no mínimo :min.',
        'string' => 'O campo :attribute deve ter ao menos :min caracteres.',
        'array' => 'O campo :attribute deve ter ao menos :min itens.',
    ],
    'nullable' => 'O campo :attribute é opcional.',
    'numeric' => 'O campo :attribute deve ser um número.',
    'required' => 'O campo :attribute é obrigatório.',
    'required_with' => 'O campo :attribute é obrigatório.',
    'same' => 'Os campos :attribute e :other devem ser iguais.',
    'size' => [
        'string' => 'O campo :attribute deve ter :size caracteres.',
    ],
    'string' => 'O campo :attribute deve ser um texto.',
    'unique' => 'Este :attribute já está em uso.',
    'url' => 'O campo :attribute deve ser uma URL válida.',

    'password' => [
        'letters' => 'A :attribute deve conter ao menos uma letra.',
        'mixed' => 'A :attribute deve conter ao menos uma letra maiúscula e uma minúscula.',
        'numbers' => 'A :attribute deve conter ao menos um número.',
        'symbols' => 'A :attribute deve conter ao menos um símbolo.',
        'uncompromised' => 'A :attribute informada apareceu em vazamentos de dados. Escolha outra :attribute.',
    ],

    'attributes' => [
        'nome' => 'nome',
        'email' => 'e-mail',
        'senha' => 'senha',
        'senha_confirmacao' => 'confirmação de senha',
        'token' => 'token',
        'matricula' => 'matrícula',
        'departamento_id' => 'departamento',
        'departamento_solicitante_id' => 'departamento solicitante',
        'usuario_solicitante_id' => 'usuário solicitante',
        'contato' => 'contato',
        'perfil' => 'perfil',
        'status' => 'status',
        'codigo' => 'código',
        'descricao' => 'descrição',
        'categoria_id' => 'categoria',
        'ncm' => 'NCM',
        'sigla' => 'sigla',
        'tipo' => 'tipo',
        'dias_medio' => 'prazo médio',
        'razao_social' => 'razão social',
        'nome_fantasia' => 'nome fantasia',
        'cnpj' => 'CNPJ',
        'telefone' => 'telefone',
        'justificativa' => 'justificativa',
        'itens' => 'itens',
        'numero' => 'número',
        'serie' => 'série',
        'chave_acesso' => 'chave de acesso',
        'fornecedor_id' => 'fornecedor',
        'usuario_responsavel_id' => 'responsável',
        'data_emissao' => 'data de emissão',
        'xml' => 'arquivo XML',
        'xml_conteudo' => 'conteúdo XML',
        'ordem_compra_id' => 'ordem de compra',
        'condicao_pagamento_id' => 'condição de pagamento',
        'condicao_pagamento_ofertada_id' => 'condição de pagamento',
        'valor_total' => 'valor total',
        'preco_unitario' => 'preço unitário',
        'quantidade' => 'quantidade',
        'quantidade_disponivel' => 'quantidade disponível',
        'prazo_entrega' => 'prazo de entrega',
        'cotacao_item_id' => 'item da cotação',
        'disponivel' => 'disponibilidade',
        'validade_proposta' => 'validade da proposta',
        'observacao' => 'observação',
    ],
];

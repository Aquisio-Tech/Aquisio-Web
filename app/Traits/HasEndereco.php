<?php

namespace App\Traits;

use App\Models\Endereco;
use Illuminate\Database\Eloquent\Relations\MorphOne;

trait HasEndereco
{
    public function endereco(): MorphOne
    {
        return $this->morphOne(Endereco::class, 'endereçavel');
    }

    public function salvarEndereco(array $dados): Endereco
    {
        // Nunca aceite os campos polimórficos do payload. Eles são definidos
        // exclusivamente pela relação do model atual; caso contrário um
        // endereço enviado para um fornecedor poderia ser reatribuído a
        // qualquer outro registro (inclusive de outro tenant).
        $dados = array_intersect_key($dados, array_flip([
            'pais',
            'estado',
            'cidade',
            'cep',
            'logradouro',
            'numero',
            'complemento',
            'bairro',
        ]));

        return $this->endereco()->updateOrCreate(
            [],
            $dados,
        );
    }
}

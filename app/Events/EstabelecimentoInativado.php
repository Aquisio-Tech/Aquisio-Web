<?php

namespace App\Events;

use App\Models\Estabelecimento;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;

class EstabelecimentoInativado implements ShouldDispatchAfterCommit
{
    public function __construct(public Estabelecimento $estabelecimento) {}
}

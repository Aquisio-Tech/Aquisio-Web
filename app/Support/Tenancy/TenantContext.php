<?php

namespace App\Support\Tenancy;

final class TenantContext
{
    public function __construct(public readonly EmpresaContext $empresaContext) {}

    public function empresaId(): ?int
    {
        return $this->empresaContext->empresaId();
    }

    public function estabelecimentoId(): ?int
    {
        return $this->empresaContext->estabelecimentoId();
    }
}

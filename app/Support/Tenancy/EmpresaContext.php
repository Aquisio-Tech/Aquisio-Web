<?php

namespace App\Support\Tenancy;

use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Usuario;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

final class EmpresaContext
{
    private ?Empresa $empresa = null;

    private ?Estabelecimento $estabelecimento = null;

    public function resolve(Request $request, Usuario $usuario): self
    {
        $empresaId = $request->header('X-Empresa-Id');
        $empresaId = $empresaId !== null ? (int) $empresaId : $usuario->empresa_id;
        if ($empresaId === null && $this->isSuperAdmin($usuario)) {
            $empresaId = Empresa::query()->where('status', true)->value('id');
        }

        if ($empresaId < 1 || (! $this->isSuperAdmin($usuario) && $empresaId !== (int) $usuario->empresa_id)) {
            throw new AccessDeniedHttpException('Empresa não autorizada para este usuário.');
        }

        $empresa = Empresa::query()->whereKey($empresaId)->where('status', true)->first();
        if (! $empresa) {
            throw new AccessDeniedHttpException('Empresa não encontrada ou inativa.');
        }

        $estabelecimentoId = $request->header('X-Estabelecimento-Id');
        $estabelecimentos = $this->isSuperAdmin($usuario)
            ? $empresa->estabelecimentos()
            : $usuario->estabelecimentos()->where('empresa_id', $empresaId)->wherePivot('status', true);

        if ($estabelecimentoId !== null) {
            $estabelecimento = $estabelecimentos->whereKey((int) $estabelecimentoId)->where('estabelecimento.status', true)->first();
        } elseif ($this->isSuperAdmin($usuario)) {
            $estabelecimento = $estabelecimentos->where('estabelecimento.status', true)->where('matriz', true)->first()
                ?? $estabelecimentos->where('estabelecimento.status', true)->first();
        } else {
            $estabelecimento = $estabelecimentos->where('estabelecimento.status', true)->wherePivot('principal', true)->first();
        }

        if ($estabelecimentoId !== null && ! $estabelecimento) {
            throw new AccessDeniedHttpException('Estabelecimento não autorizado para este usuário.');
        }

        $this->empresa = $empresa;
        $this->estabelecimento = $estabelecimento;

        return $this;
    }

    public function empresa(): ?Empresa
    {
        return $this->empresa;
    }

    public function estabelecimento(): ?Estabelecimento
    {
        return $this->estabelecimento;
    }

    public function empresaId(): ?int
    {
        return $this->empresa?->id;
    }

    public function estabelecimentoId(): ?int
    {
        return $this->estabelecimento?->id;
    }

    private function isSuperAdmin(Usuario $usuario): bool
    {
        return $usuario->perfil === 'superadmin';
    }
}

<?php

namespace App\Support\Tenancy;

use App\Models\Empresa;
use App\Models\Estabelecimento;
use App\Models\Usuario;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

final class EmpresaContext
{
    private ?Empresa $empresa = null;

    private ?Estabelecimento $estabelecimento = null;

    public function resolve(Request $request, Usuario $usuario): self
    {
        $empresaId = $request->header('X-Empresa-Id');
        $empresaId = $empresaId !== null ? (int) $empresaId : $usuario->empresa_id;
        if ($empresaId === null && $usuario->isRoot()) {
            $empresaId = Empresa::query()->ativaParaContexto()
                ->orderBy('id', 'asc')
                ->value('id');
        }

        if ($empresaId === null) {
            throw ValidationException::withMessages([
                'empresa_id' => ['Selecione uma empresa antes de acessar este recurso.'],
            ]);
        }

        // Only the canonical root account may cross tenant boundaries. A
        // profile named superadmin is not a substitute for that identity.
        $empresaAutorizada = $usuario->isRoot()
            || ($usuario->empresa_id !== null && (int) $usuario->empresa_id === $empresaId);
        if ($empresaId < 1 || ! $empresaAutorizada) {
            throw new AccessDeniedHttpException('Empresa não autorizada para este usuário.');
        }

        $empresa = Empresa::query()->ativaParaContexto()
            ->whereKey($empresaId)
            ->first();
        if (! $empresa) {
            throw new AccessDeniedHttpException('Empresa não encontrada ou inativa.');
        }

        $estabelecimentoId = $request->header('X-Estabelecimento-Id');
        $usuarioAdministraEmpresa = $usuario->isRoot() || $this->isTenantAdministrator($usuario);
        $estabelecimentos = $usuarioAdministraEmpresa
            ? $empresa->estabelecimentos()
            : $usuario->estabelecimentos()->where('empresa_id', $empresaId)->wherePivot('status', true);
        $estabelecimentos
            ->where('estabelecimento.status', true)
            ->whereHas('empresa', fn ($empresaQuery) => $empresaQuery->ativaParaContexto());

        if ($estabelecimentoId !== null) {
            $estabelecimento = $estabelecimentos->whereKey((int) $estabelecimentoId)->first();
        } elseif ($usuarioAdministraEmpresa) {
            $estabelecimento = $estabelecimentos->orderByDesc('matriz')->first();
        } else {
            $estabelecimento = $estabelecimentos->wherePivot('principal', true)->first();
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

    private function isTenantAdministrator(Usuario $usuario): bool
    {
        return $usuario->hasPerfil('administrador');
    }
}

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
        $this->empresa = null;
        $this->estabelecimento = null;
        $sessionEmpresaId = $request->hasSession() ? $request->session()->get('tenant.empresa_id') : null;
        $sessionEstabelecimentoId = $request->hasSession() ? $request->session()->get('tenant.estabelecimento_id') : null;
        $headerEmpresaId = $request->header('X-Empresa-Id');
        $headerEstabelecimentoId = $request->header('X-Estabelecimento-Id');
        if ($headerEmpresaId !== null && $sessionEmpresaId !== null && (int) $headerEmpresaId !== (int) $sessionEmpresaId) {
            throw new AccessDeniedHttpException('O contexto informado não corresponde ao contexto da sessão.');
        }
        if ($headerEstabelecimentoId !== null && $sessionEstabelecimentoId !== null && (int) $headerEstabelecimentoId !== (int) $sessionEstabelecimentoId) {
            throw new AccessDeniedHttpException('O estabelecimento informado não corresponde ao contexto da sessão.');
        }
        $empresaId = $headerEmpresaId !== null ? (int) $headerEmpresaId : ($sessionEmpresaId !== null ? (int) $sessionEmpresaId : $usuario->empresa_id);
        if ($empresaId === null && $usuario->isRoot()) {
            $empresaId = Empresa::query()->ativaParaContexto()->value('id');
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

        $estabelecimentoId = $headerEstabelecimentoId !== null ? (int) $headerEstabelecimentoId : ($sessionEstabelecimentoId !== null ? (int) $sessionEstabelecimentoId : null);
        $usuarioAdministraEmpresa = $usuario->isRoot() || $this->isTenantAdministrator($usuario);
        $estabelecimentos = $usuarioAdministraEmpresa
            ? $empresa->estabelecimentos()
            : $usuario->estabelecimentos()->where('empresa_id', $empresaId)->where('usuario_estabelecimento.status', true);
        $estabelecimentos
            ->where('estabelecimento.status', true)
            ->whereHas('empresa', fn ($empresaQuery) => $empresaQuery->ativaParaContexto());

        if ($estabelecimentoId !== null) {
            $estabelecimento = $estabelecimentos->whereKey((int) $estabelecimentoId)->first();
        } else {
            $estabelecimento = $usuarioAdministraEmpresa
                ? $estabelecimentos->orderByDesc('estabelecimento.matriz')->first()
                : $estabelecimentos->where('usuario_estabelecimento.principal', true)->first();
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

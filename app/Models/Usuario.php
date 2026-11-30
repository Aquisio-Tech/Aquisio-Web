<?php

namespace App\Models;

use App\Enums\PerfilUsuario;
use App\Support\CodigoPadrao;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Usuario extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    protected $table = 'usuario';

    protected $fillable = [
        'matricula',
        'departamento_id',
        'nome',
        'email',
        'senha',
        'contato',
        'cliente_saas_id',
        'empresa_id',
        'perfil',
        'status',
        'tentativas_falhas',
        'ultima_tentativa',
    ];

    protected $hidden = [
        'senha',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    protected static function booted(): void
    {
        static::creating(function (Usuario $usuario): void {
            if (empty($usuario->matricula)) {
                $ehGlobal = $usuario->empresa_id === null && $usuario->perfil === PerfilUsuario::Superadmin->value;
                $usuario->matricula = $ehGlobal
                    ? CodigoPadrao::proximoSequencial('usuario', 'matricula', 'ROOT', null, 3)
                    : CodigoPadrao::proximoSequencial('usuario', 'matricula', 'US', $usuario->empresa_id ? (int) $usuario->empresa_id : null, 3);
            }
        });
    }

    public function casts(): array
    {
        return [
            'status' => 'boolean',
            'tentativas_falhas' => 'integer',
            'ultima_tentativa' => 'datetime',
        ];
    }

    public function isBloqueado(): bool
    {
        if ($this->tentativas_falhas >= 5 && $this->ultima_tentativa) {
            return $this->ultima_tentativa->diffInMinutes(now()) < 15;
        }

        return false;
    }

    public function minutosRestantesBloqueio(): int
    {
        if (! $this->isBloqueado()) {
            return 0;
        }

        $passados = $this->ultima_tentativa->diffInMinutes(now());

        return max(1, 15 - (int) $passados);
    }

    /**
     * Retorna a lista de permissões ativas para o usuário baseado em seu perfil.
     *
     * @return array<int, string>
     */
    public function getPermissoesAttribute(): array
    {
        $perfilEnum = PerfilUsuario::tryFrom((string) $this->perfil);

        return $perfilEnum ? $perfilEnum->permissoes() : [];
    }

    /**
     * Permissões efetivas preservando a identidade global do root.
     * O contexto de empresa continua sendo aplicado pelas policies e queries.
     *
     * @return array<int, string>
     */
    public function getPermissoesEfetivasAttribute(): array
    {
        $permissions = $this->permissoes;

        if ($this->isRoot() || $this->hasPerfil(['administrador', 'superadmin'])) {
            $permissions = array_values(array_unique(array_merge($permissions, [
                'solicitacoes.create', 'solicitacoes.create.delegated', 'cotacoes.view', 'cotacoes.manage',
                'ordens.view', 'ordens.manage', 'ordens.authorize',
            ])));
        }

        if ($this->isGerenteDeCompras()) {
            $permissions = array_values(array_unique(array_merge($permissions, [
                'cotacoes.view', 'ordens.view', 'ordens.authorize', 'notas.view',
            ])));
        }

        return $permissions;
    }

    public function isGerenteDeCompras(): bool
    {
        if ($this->perfil !== PerfilUsuario::Gerente->value) {
            return false;
        }

        if ($this->relationLoaded('departamento') && $this->departamento) {
            if ($this->departamento->eh_compras) {
                return true;
            }
            $codigo = mb_strtolower(trim((string) $this->departamento->codigo));
            $nome = mb_strtolower(trim((string) $this->departamento->nome));

            return in_array($codigo, ['com', 'compras'], true) || str_contains($nome, 'compra');
        }

        return $this->departamento()
            ->where(function ($query): void {
                $query->where('eh_compras', true)
                    ->orWhereRaw('LOWER(codigo) IN (?, ?)', ['com', 'compras'])
                    ->orWhereRaw('LOWER(nome) LIKE ?', ['%compra%']);
            })
            ->exists();
    }

    public function podeOperarCompras(): bool
    {
        return $this->status && ($this->isRoot() || $this->hasPerfil(['administrador', 'superadmin', 'comprador']) || $this->isGerenteDeCompras());
    }

    public function podeGerenciarCompras(): bool
    {
        return $this->status && ($this->isRoot() || $this->hasPerfil(['administrador', 'superadmin']) || $this->isGerenteDeCompras());
    }

    /**
     * Verifica se o usuário possui algum dos perfis informados.
     */
    public function hasPerfil(string|array $perfis): bool
    {
        $perfisLista = is_array($perfis) ? $perfis : [$perfis];

        return in_array($this->perfil, $perfisLista, true);
    }

    /**
     * Identifica a conta root canônica sem substituir autenticação ou o status da conta.
     */
    public function isRoot(): bool
    {
        return $this->perfil === PerfilUsuario::Superadmin->value
            && in_array(mb_strtolower(trim((string) $this->email)), ['root@scopi.com', 'root@aquisio.com'], true);
    }

    public function canViewAllSolicitacoes(): bool
    {
        if (in_array($this->perfil, [
            PerfilUsuario::Superadmin->value,
            PerfilUsuario::Administrador->value,
        ], true)) {
            return true;
        }

        return $this->departamento()
            ->whereRaw('LOWER(codigo) IN (?, ?, ?, ?)', ['com', 'compras', 'ti', 'depti'])
            ->exists();
    }

    public function getAuthPasswordName(): string
    {
        return 'senha';
    }

    public function getRememberTokenName(): string
    {
        return '';
    }

    public function departamento()
    {
        return $this->belongsTo(Departamento::class, 'departamento_id', 'id');
    }

    public function empresa()
    {
        return $this->belongsTo(Empresa::class);
    }

    public function estabelecimentos()
    {
        return $this->belongsToMany(Estabelecimento::class, 'usuario_estabelecimento', 'usuario_id', 'estabelecimento_id')
            ->withPivot(['departamento_id', 'perfil', 'principal', 'status']);
    }

    public function recuperacaoSenha()
    {
        return $this->hasOne(RecuperacaoSenha::class, 'usuario_id', 'id');
    }

    public function notificacoes()
    {
        return $this->hasMany(Notificacao::class, 'usuario_destinatario_id', 'id');
    }

    public function solicitacoes()
    {
        return $this->hasMany(SolicitacaoProduto::class, 'usuario_solicitante_id', 'id');
    }
}

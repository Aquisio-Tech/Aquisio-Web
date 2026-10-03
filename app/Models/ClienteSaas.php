<?php

namespace App\Models;

use App\Enums\ClienteSaasStatus;
use App\Enums\PlanoSaas;
use App\Traits\HasEndereco;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Validation\ValidationException;

class ClienteSaas extends Model
{
    use HasEndereco, HasFactory, SoftDeletes;

    protected $table = 'cliente_saas';

    protected $fillable = [
        'tipo_pessoa', 'documento', 'razao_social', 'nome_fantasia', 'email', 'telefone',
        'status', 'plano', 'observacoes', 'max_empresas', 'max_matrizes', 'max_filiais', 'max_usuarios',
    ];

    protected $hidden = ['documento'];

    public const CREATED_AT = 'criado_em';

    public const UPDATED_AT = 'modificado_em';

    public const DELETED_AT = 'deletado_em';

    protected function casts(): array
    {
        return [
            'status' => ClienteSaasStatus::class,
            'plano' => PlanoSaas::class,
            'max_empresas' => 'integer',
            'max_matrizes' => 'integer',
            'max_filiais' => 'integer',
            'max_usuarios' => 'integer',
        ];
    }

    public function empresas(): HasMany
    {
        return $this->hasMany(Empresa::class, 'cliente_saas_id');
    }

    public function contatos(): HasMany
    {
        return $this->hasMany(ClienteSaasContato::class, 'cliente_saas_id');
    }

    public function dadosFaturamento(): HasOne
    {
        return $this->hasOne(ClienteSaasFaturamento::class, 'cliente_saas_id');
    }

    public function usuarios(): HasManyThrough
    {
        return $this->hasManyThrough(Usuario::class, Empresa::class, 'cliente_saas_id', 'empresa_id');
    }

    public function usuariosSaas(): HasMany
    {
        return $this->hasMany(Usuario::class, 'cliente_saas_id');
    }

    public function assertCanCreateEmpresa(): void
    {
        if ($this->empresas()->count() >= $this->max_empresas) {
            throw ValidationException::withMessages(['empresa' => ['O limite de empresas contratado foi atingido.']]);
        }
    }

    public function assertCanCreateEstabelecimento(bool $matriz): void
    {
        $query = Estabelecimento::query()->whereHas('empresa', fn ($empresa) => $empresa->where('cliente_saas_id', $this->id));

        if ($matriz) {
            if ($query->where('matriz', true)->count() >= $this->max_matrizes) {
                throw ValidationException::withMessages(['matriz' => ['O limite de matrizes contratado foi atingido.']]);
            }
        } elseif ($query->where('matriz', false)->count() >= $this->max_filiais) {
            throw ValidationException::withMessages(['filial' => ['O limite de filiais contratado foi atingido.']]);
        }
    }

    public function assertCanCreateUsuario(): void
    {
        $empresaIds = $this->empresas()->pluck('id');
        $usuarios = Usuario::query()->where('status', true)->where(function ($query) use ($empresaIds): void {
            $query->where('cliente_saas_id', $this->id)->orWhereIn('empresa_id', $empresaIds);
        });

        if ($usuarios->count() >= $this->max_usuarios) {
            throw ValidationException::withMessages(['usuario' => ['O limite de usuários contratado foi atingido.']]);
        }
    }
}

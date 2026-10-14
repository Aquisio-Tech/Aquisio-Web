<?php

namespace App\Models;

use App\Enums\ClienteSaasStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Empresa extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'empresa';

    protected $fillable = ['cliente_saas_id', 'razao_social', 'nome_fantasia', 'cnpj', 'status'];

    protected $hidden = ['cnpj'];

    public const CREATED_AT = 'criado_em';

    public const UPDATED_AT = 'modificado_em';

    public const DELETED_AT = 'deletado_em';

    protected function casts(): array
    {
        return ['status' => 'boolean'];
    }

    public function scopeAtivaParaContexto(Builder $query): Builder
    {
        return $query->where('status', true)
            ->where(function (Builder $query): void {
                $query->whereNull('cliente_saas_id')
                    ->orWhereHas('clienteSaas', fn (Builder $cliente): Builder => $cliente->where('status', ClienteSaasStatus::Ativo->value));
            });
    }

    public function estabelecimentos(): HasMany
    {
        return $this->hasMany(Estabelecimento::class);
    }

    public function clienteSaas(): BelongsTo
    {
        return $this->belongsTo(ClienteSaas::class, 'cliente_saas_id');
    }

    public function usuarios(): HasMany
    {
        return $this->hasMany(Usuario::class);
    }

    public function departamentos(): HasMany
    {
        return $this->hasMany(Departamento::class);
    }
}

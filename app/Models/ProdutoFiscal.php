<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ProdutoFiscal extends Model
{
    use SoftDeletes;

    protected $table = 'produto_fiscal';

    protected $fillable = [
        'produto_id',
        'cfop_codigo',
        'cst_codigo',
    ];

    public $timestamps = true;

    const CREATED_AT = 'criado_em';

    const UPDATED_AT = 'modificado_em';

    const DELETED_AT = 'deletado_em';

    public function produto()
    {
        return $this->belongsTo(Produto::class);
    }

    public function cfop()
    {
        return $this->belongsTo(Cfop::class, 'cfop_codigo', 'codigo');
    }

    public function cst()
    {
        return $this->belongsTo(Cst::class, 'cst_codigo', 'codigo');
    }
}

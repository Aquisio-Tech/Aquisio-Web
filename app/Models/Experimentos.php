<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Experimentos extends Model
{
    protected $table = 'experimentos';

    protected $primaryKey = 'experimentos_id';

    public function casts(): array
    {
        return [
            'experimentos_inicio' => 'date',
            'experimentos_final' => 'date',
        ];
    }
}

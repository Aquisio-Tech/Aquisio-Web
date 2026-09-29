<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('condicao_pagamento', function (Blueprint $table) {
            $table->id();
            $table->string('codigo', 30);
            $table->string('descricao', 255);
            $table->decimal('dias_medio', 10, 2)->nullable();
            $table->boolean('status')->default(true);
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique('codigo', 'uk_condicao_pagamento_codigo');
            $table->index('status', 'idx_condicao_pagamento_status');
            $table->index('deletado_em', 'idx_condicao_pagamento_deletado_em');
        });

        DB::statement('ALTER TABLE `condicao_pagamento` ADD CONSTRAINT `chk_condicao_pagamento_dias_medio` CHECK (((`dias_medio` is null) or (`dias_medio` >= 0)))');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE `condicao_pagamento` DROP CONSTRAINT `chk_condicao_pagamento_dias_medio`');
        Schema::dropIfExists('condicao_pagamento');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('departamento') && ! Schema::hasColumn('departamento', 'eh_compras')) {
            Schema::table('departamento', function (Blueprint $table) {
                $table->boolean('eh_compras')->default(false)->after('nome');
            });

            DB::table('departamento')
                ->whereRaw("LOWER(codigo) IN ('com', 'compras') OR LOWER(nome) LIKE '%compra%'")
                ->update(['eh_compras' => true]);
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('departamento') && Schema::hasColumn('departamento', 'eh_compras')) {
            Schema::table('departamento', function (Blueprint $table) {
                $table->dropColumn('eh_compras');
            });
        }
    }
};

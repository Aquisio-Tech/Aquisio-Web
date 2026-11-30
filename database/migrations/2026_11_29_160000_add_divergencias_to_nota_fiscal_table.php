<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('nota_fiscal', 'divergencias')) {
            Schema::table('nota_fiscal', function (Blueprint $table): void {
                $table->json('divergencias')->nullable()->after('observacao');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('nota_fiscal', 'divergencias')) {
            Schema::table('nota_fiscal', function (Blueprint $table): void {
                $table->dropColumn('divergencias');
            });
        }
    }
};

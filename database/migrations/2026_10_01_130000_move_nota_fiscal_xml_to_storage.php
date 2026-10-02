<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('nota_fiscal', function (Blueprint $table): void {
            $table->string('xml_path', 255)->nullable()->after('xml_conteudo');
            $table->mediumText('xml_conteudo')->nullable()->change();
            $table->index('xml_hash_sha256', 'idx_nota_fiscal_xml_hash');
        });
    }

    public function down(): void
    {
        Schema::table('nota_fiscal', function (Blueprint $table): void {
            $table->dropIndex('idx_nota_fiscal_xml_hash');
            $table->dropColumn('xml_path');
        });
    }
};

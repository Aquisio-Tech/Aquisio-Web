<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('cotacao_proposta_historico', function (Blueprint $table) {
            if (! Schema::hasColumn('cotacao_proposta_historico', 'aliquota_icms')) {
                $table->decimal('aliquota_icms', 5, 2)->default(0)->after('preco_unitario');
            }
            if (! Schema::hasColumn('cotacao_proposta_historico', 'aliquota_ipi')) {
                $table->decimal('aliquota_ipi', 5, 2)->default(0)->after('aliquota_icms');
            }
            if (! Schema::hasColumn('cotacao_proposta_historico', 'valor_frete')) {
                $table->decimal('valor_frete', 18, 2)->default(0)->after('taxas_adicionais');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('cotacao_proposta_historico', function (Blueprint $table) {
            $table->dropColumn(['aliquota_icms', 'aliquota_ipi', 'valor_frete']);
        });
    }
};

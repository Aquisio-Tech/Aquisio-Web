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
        Schema::table('nota_fiscal', function (Blueprint $table) {
            if (! Schema::hasColumn('nota_fiscal', 'valor_frete')) {
                $table->decimal('valor_frete', 18, 2)->default(0)->after('valor_impostos');
            }
            if (! Schema::hasColumn('nota_fiscal', 'valor_seguro')) {
                $table->decimal('valor_seguro', 18, 2)->default(0)->after('valor_frete');
            }
        });

        Schema::table('nota_fiscal_item', function (Blueprint $table) {
            if (! Schema::hasColumn('nota_fiscal_item', 'aliquota_icms')) {
                $table->decimal('aliquota_icms', 5, 2)->default(0)->after('preco_unitario');
            }
            if (! Schema::hasColumn('nota_fiscal_item', 'aliquota_ipi')) {
                $table->decimal('aliquota_ipi', 5, 2)->default(0)->after('aliquota_icms');
            }
            if (! Schema::hasColumn('nota_fiscal_item', 'valor_impostos')) {
                $table->decimal('valor_impostos', 18, 2)->default(0)->after('aliquota_ipi');
            }
            if (! Schema::hasColumn('nota_fiscal_item', 'unidade_comercial')) {
                $table->string('unidade_comercial', 10)->nullable()->after('valor_impostos');
            }
        });

        Schema::table('cotacao_proposta', function (Blueprint $table) {
            if (! Schema::hasColumn('cotacao_proposta', 'aliquota_icms')) {
                $table->decimal('aliquota_icms', 5, 2)->default(0)->after('preco_unitario');
            }
            if (! Schema::hasColumn('cotacao_proposta', 'aliquota_ipi')) {
                $table->decimal('aliquota_ipi', 5, 2)->default(0)->after('aliquota_icms');
            }
            if (! Schema::hasColumn('cotacao_proposta', 'valor_frete')) {
                $table->decimal('valor_frete', 18, 2)->default(0)->after('taxas_adicionais');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('nota_fiscal', function (Blueprint $table) {
            $table->dropColumn(['valor_frete', 'valor_seguro']);
        });

        Schema::table('nota_fiscal_item', function (Blueprint $table) {
            $table->dropColumn(['aliquota_icms', 'aliquota_ipi', 'valor_impostos', 'unidade_comercial']);
        });

        Schema::table('cotacao_proposta', function (Blueprint $table) {
            $table->dropColumn(['aliquota_icms', 'aliquota_ipi', 'valor_frete']);
        });
    }
};

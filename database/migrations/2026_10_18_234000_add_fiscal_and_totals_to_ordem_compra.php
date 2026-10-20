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
        Schema::table('ordem_compra', function (Blueprint $table) {
            $table->decimal('valor_produtos', 18, 2)->default(0)->after('prazo_entrega');
            $table->decimal('valor_impostos', 18, 2)->default(0)->after('valor_produtos');
            $table->decimal('valor_frete', 18, 2)->default(0)->after('valor_impostos');
        });

        Schema::table('ordem_compra_item', function (Blueprint $table) {
            $table->decimal('aliquota_icms', 5, 2)->default(0)->after('preco_unitario');
            $table->decimal('aliquota_ipi', 5, 2)->default(0)->after('aliquota_icms');
            $table->decimal('valor_impostos', 18, 2)->default(0)->after('aliquota_ipi');
            $table->string('cfop', 10)->nullable()->after('valor_impostos');
            $table->text('complemento')->nullable()->after('cfop');
            $table->date('data_entrega_prevista')->nullable()->after('prazo_entrega');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('ordem_compra', function (Blueprint $table) {
            $table->dropColumn(['valor_produtos', 'valor_impostos', 'valor_frete']);
        });

        Schema::table('ordem_compra_item', function (Blueprint $table) {
            $table->dropColumn([
                'aliquota_icms',
                'aliquota_ipi',
                'valor_impostos',
                'cfop',
                'complemento',
                'data_entrega_prevista',
            ]);
        });
    }
};

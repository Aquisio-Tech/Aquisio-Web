<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fornecedor', function (Blueprint $table) {
            $table->id();
            $table->string('razao_social', 255);
            $table->string('nome_fantasia', 255)->nullable();
            $table->char('cnpj', 14);
            $table->string('email', 255)->nullable();
            $table->string('telefone', 30)->nullable();
            $table->boolean('status')->default(true);
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique('cnpj', 'uk_fornecedor_cnpj');
            $table->index('razao_social', 'idx_fornecedor_razao_social');
            $table->index('status', 'idx_fornecedor_status');
            $table->index('deletado_em', 'idx_fornecedor_deletado_em');
        });

        try {
            DB::statement("ALTER TABLE `fornecedor` ADD CONSTRAINT `chk_fornecedor_cnpj` CHECK ((regexp_like(`cnpj`, '^[0-9]{14}$')))");
        } catch (Throwable) {
        }
    }

    public function down(): void
    {
        try {
            DB::statement('ALTER TABLE `fornecedor` DROP CHECK `chk_fornecedor_cnpj`');
        } catch (Throwable) {
        }
        Schema::dropIfExists('fornecedor');
    }
};

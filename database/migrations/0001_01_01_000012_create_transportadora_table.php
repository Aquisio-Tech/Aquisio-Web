<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transportadora', function (Blueprint $table) {
            $table->id();
            $table->string('razao_social', 255);
            $table->string('nome_fantasia', 255)->nullable();
            $table->char('cnpj', 14)->nullable();
            $table->boolean('status')->default(true);
            $table->dateTime('criado_em')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->dateTime('modificado_em')->default(DB::raw('CURRENT_TIMESTAMP'))->useCurrentOnUpdate();
            $table->dateTime('deletado_em')->nullable();

            $table->unique('cnpj', 'uk_transportadora_cnpj');
            $table->index('razao_social', 'idx_transportadora_razao_social');
            $table->index('status', 'idx_transportadora_status');
            $table->index('deletado_em', 'idx_transportadora_deletado_em');
        });

        try {
            DB::statement("ALTER TABLE `transportadora` ADD CONSTRAINT `chk_transportadora_cnpj` CHECK (((`cnpj` is null) or (regexp_like(`cnpj`, '^[0-9]{14}$'))))");
        } catch (Throwable) {
        }
    }

    public function down(): void
    {
        try {
            DB::statement('ALTER TABLE `transportadora` DROP CHECK `chk_transportadora_cnpj`');
        } catch (Throwable) {
        }
        Schema::dropIfExists('transportadora');
    }
};

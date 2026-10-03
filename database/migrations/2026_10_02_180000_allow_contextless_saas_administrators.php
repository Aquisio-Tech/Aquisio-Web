<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('usuario', function (Blueprint $table): void {
            $table->unsignedBigInteger('cliente_saas_id')->nullable()->after('empresa_id');
            $table->foreign('cliente_saas_id', 'fk_usuario_cliente_saas')
                ->references('id')->on('cliente_saas')->nullOnDelete();
            $table->index('cliente_saas_id', 'idx_usuario_cliente_saas');
            $table->unsignedBigInteger('departamento_id')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('usuario', function (Blueprint $table): void {
            $table->dropForeign('fk_usuario_cliente_saas');
            $table->dropIndex('idx_usuario_cliente_saas');
            $table->dropColumn('cliente_saas_id');
            $table->unsignedBigInteger('departamento_id')->nullable(false)->change();
        });
    }
};

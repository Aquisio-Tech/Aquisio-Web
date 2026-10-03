<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('usuario', 'cliente_saas_id')) {
            Schema::table('usuario', function (Blueprint $table): void {
                $table->unsignedBigInteger('cliente_saas_id')->nullable()->after('empresa_id');
            });
        }

        if (! $this->hasForeignKey('fk_usuario_cliente_saas')) {
            Schema::table('usuario', function (Blueprint $table): void {
                $table->foreign('cliente_saas_id', 'fk_usuario_cliente_saas')
                    ->references('id')->on('cliente_saas')->nullOnDelete();
            });
        }

        if (! $this->hasIndex('idx_usuario_cliente_saas')) {
            Schema::table('usuario', function (Blueprint $table): void {
                $table->index('cliente_saas_id', 'idx_usuario_cliente_saas');
            });
        }

        Schema::table('usuario', function (Blueprint $table): void {
            $table->unsignedBigInteger('departamento_id')->nullable()->change();
        });
    }

    /**
     * This migration only repairs schemas where the preceding migration was
     * skipped or recorded without applying all of its DDL. Its owner remains
     * 2026_10_02_180000, so rollback is intentionally handled there.
     */
    public function down(): void {}

    private function hasIndex(string $indexName): bool
    {
        return DB::table('information_schema.statistics')
            ->where('table_schema', DB::getDatabaseName())
            ->where('table_name', 'usuario')
            ->where('index_name', $indexName)
            ->exists();
    }

    private function hasForeignKey(string $constraintName): bool
    {
        return DB::table('information_schema.table_constraints')
            ->where('constraint_schema', DB::getDatabaseName())
            ->where('table_name', 'usuario')
            ->where('constraint_name', $constraintName)
            ->where('constraint_type', 'FOREIGN KEY')
            ->exists();
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('endereco')) {
            return;
        }

        Schema::table('endereco', function (Blueprint $table): void {
            if (! Schema::hasColumn('endereco', 'enderecavel_type')) {
                $table->string('enderecavel_type', 100)->nullable()->after('id');
            }

            if (! Schema::hasColumn('endereco', 'enderecavel_id')) {
                $table->unsignedBigInteger('enderecavel_id')->nullable()->after('enderecavel_type');
            }
        });

        if (! $this->hasIndex('idx_endereco_morph')) {
            Schema::table('endereco', function (Blueprint $table): void {
                $table->index(['enderecavel_type', 'enderecavel_id'], 'idx_endereco_morph');
            });
        }
    }

    public function down(): void
    {
        if (! Schema::hasTable('endereco')) {
            return;
        }

        if ($this->hasIndex('idx_endereco_morph')) {
            Schema::table('endereco', function (Blueprint $table): void {
                $table->dropIndex('idx_endereco_morph');
            });
        }

        Schema::table('endereco', function (Blueprint $table): void {
            if (Schema::hasColumn('endereco', 'enderecavel_type')) {
                $table->dropColumn('enderecavel_type');
            }

            if (Schema::hasColumn('endereco', 'enderecavel_id')) {
                $table->dropColumn('enderecavel_id');
            }
        });
    }

    private function hasIndex(string $index): bool
    {
        return DB::selectOne(
            'SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ? LIMIT 1',
            ['endereco', $index],
        ) !== null;
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasColumn('endereco', 'endere??avel_type')) {
            DB::statement('ALTER TABLE `endereco` CHANGE COLUMN `endere??avel_type` `enderecavel_type` VARCHAR(100) NOT NULL');
        }

        if (Schema::hasColumn('endereco', 'endere??avel_id')) {
            DB::statement('ALTER TABLE `endereco` CHANGE COLUMN `endere??avel_id` `enderecavel_id` BIGINT UNSIGNED NOT NULL');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasColumn('endereco', 'enderecavel_type')) {
            DB::statement('ALTER TABLE `endereco` CHANGE COLUMN `enderecavel_type` `endere??avel_type` VARCHAR(100) NOT NULL');
        }

        if (Schema::hasColumn('endereco', 'enderecavel_id')) {
            DB::statement('ALTER TABLE `endereco` CHANGE COLUMN `enderecavel_id` `endere??avel_id` BIGINT UNSIGNED NOT NULL');
        }
    }
};

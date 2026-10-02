<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Coluna criada como NULL na baseline 000025; esta migration faz
        // nullable -> backfill -> NOT NULL sem travar com dados existentes.
        if (! Schema::hasColumn('nota_fiscal', 'xml_hash_sha256')) {
            DB::statement('ALTER TABLE `nota_fiscal` ADD COLUMN `xml_hash_sha256` BINARY(32) NULL AFTER `xml_conteudo`');
        }

        // Backfill: deriva o hash binario (32 bytes) do conteudo XML.
        // SHA2() retorna hex (64 chars); UNHEX() converte para BINARY(32).
        DB::statement('UPDATE `nota_fiscal` SET `xml_hash_sha256` = UNHEX(SHA2(`xml_conteudo`, 256)) WHERE `xml_hash_sha256` IS NULL AND `xml_conteudo` IS NOT NULL');

        DB::statement('ALTER TABLE `nota_fiscal` MODIFY COLUMN `xml_hash_sha256` BINARY(32) NOT NULL');
    }

    public function down(): void
    {
        // Reverte apenas a promocao para NOT NULL; a coluna pertence a baseline.
        DB::statement('ALTER TABLE `nota_fiscal` MODIFY COLUMN `xml_hash_sha256` BINARY(32) NULL');
    }
};

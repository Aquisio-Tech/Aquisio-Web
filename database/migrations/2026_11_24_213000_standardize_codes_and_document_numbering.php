<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Adicionar coluna `codigo` nos cadastros que ainda não possuíam e vínculo em `transportadora`
        if (! Schema::hasColumn('categoria', 'codigo')) {
            Schema::table('categoria', function (Blueprint $table): void {
                $table->string('codigo', 30)->nullable()->after('id');
                $table->index(['empresa_id', 'codigo'], 'idx_categoria_empresa_codigo');
            });
        }

        if (! Schema::hasColumn('unidade_medida', 'codigo')) {
            Schema::table('unidade_medida', function (Blueprint $table): void {
                $table->string('codigo', 30)->nullable()->after('id');
                $table->index(['empresa_id', 'codigo'], 'idx_unidade_medida_empresa_codigo');
            });
        }

        if (! Schema::hasColumn('fornecedor', 'codigo')) {
            Schema::table('fornecedor', function (Blueprint $table): void {
                $table->string('codigo', 30)->nullable()->after('id');
            });
        }

        Schema::table('transportadora', function (Blueprint $table): void {
            if (! Schema::hasColumn('transportadora', 'fornecedor_id')) {
                $table->foreignId('fornecedor_id')
                    ->nullable()
                    ->after('empresa_id')
                    ->constrained('fornecedor')
                    ->nullOnDelete();
            }
            if (! Schema::hasColumn('transportadora', 'codigo')) {
                $table->string('codigo', 30)->nullable()->after('fornecedor_id');
            }
        });

        // 2. Adicionar `exercicio` nos documentos transacionais e garantir índice de suporte para FK composta
        foreach (['solicitacao_produto', 'cotacao', 'ordem_compra'] as $docTable) {
            Schema::table($docTable, function (Blueprint $table) use ($docTable): void {
                if (! Schema::hasColumn($docTable, 'exercicio')) {
                    $table->unsignedSmallInteger('exercicio')->default((int) date('Y'))->after('estabelecimento_id');
                }
                $table->index(['empresa_id', 'estabelecimento_id'], 'idx_'.$docTable.'_empresa_estab');
            });

            Schema::table($docTable, function (Blueprint $table) use ($docTable): void {
                $table->dropUnique('uk_'.$docTable.'_contexto_numero');
            });
        }

        // 3. Backfill e padronização sem hífen nos dados existentes
        $this->padronizarEstabelecimentos();
        $this->padronizarDepartamentosECondicoes();
        $this->padronizarUsuarios();
        $this->padronizarCategorias();
        $this->padronizarUnidadesMedida();
        $this->padronizarProdutos();
        $this->padronizarFornecedoresETransportadoras();
        $this->padronizarDocumentosENumeracao();

        // 4. Tornar `codigo` obrigatório e criar índices únicos definitivos
        Schema::table('categoria', function (Blueprint $table): void {
            $table->string('codigo', 30)->nullable(false)->change();
        });

        Schema::table('unidade_medida', function (Blueprint $table): void {
            $table->string('codigo', 30)->nullable(false)->change();
        });

        Schema::table('fornecedor', function (Blueprint $table): void {
            $table->string('codigo', 30)->nullable(false)->change();
            $table->unique(['empresa_id', 'codigo'], 'uk_fornecedor_empresa_codigo');
        });

        Schema::table('transportadora', function (Blueprint $table): void {
            $table->string('codigo', 30)->nullable(false)->change();
            $table->unique(['empresa_id', 'codigo'], 'uk_transportadora_empresa_codigo');
        });

        foreach (['solicitacao_produto', 'cotacao', 'ordem_compra'] as $docTable) {
            Schema::table($docTable, function (Blueprint $table) use ($docTable): void {
                $table->unique(
                    ['empresa_id', 'estabelecimento_id', 'exercicio', 'numero'],
                    'uk_'.$docTable.'_contexto_exercicio_numero'
                );
            });
        }
    }

    public function down(): void
    {
        foreach (['ordem_compra', 'cotacao', 'solicitacao_produto'] as $docTable) {
            Schema::table($docTable, function (Blueprint $table) use ($docTable): void {
                $table->dropUnique('uk_'.$docTable.'_contexto_exercicio_numero');
                $table->unique(['empresa_id', 'estabelecimento_id', 'numero'], 'uk_'.$docTable.'_contexto_numero');
                $table->dropIndex('idx_'.$docTable.'_empresa_estab');
                $table->dropColumn('exercicio');
            });
        }

        Schema::table('transportadora', function (Blueprint $table): void {
            $table->dropUnique('uk_transportadora_empresa_codigo');
            $table->dropConstrainedForeignId('fornecedor_id');
            $table->dropColumn('codigo');
        });

        Schema::table('fornecedor', function (Blueprint $table): void {
            $table->dropUnique('uk_fornecedor_empresa_codigo');
            $table->dropColumn('codigo');
        });

        Schema::table('unidade_medida', function (Blueprint $table): void {
            $table->dropIndex('idx_unidade_medida_empresa_codigo');
            $table->dropColumn('codigo');
        });

        Schema::table('categoria', function (Blueprint $table): void {
            $table->dropIndex('idx_categoria_empresa_codigo');
            $table->dropColumn('codigo');
        });
    }

    private function padronizarEstabelecimentos(): void
    {
        $porEmpresa = DB::table('estabelecimento')->orderBy('id')->get()->groupBy('empresa_id');

        foreach ($porEmpresa as $rows) {
            $usados = [];
            $seqFilial = 1;
            foreach ($rows as $row) {
                $atual = mb_strtoupper(trim((string) $row->codigo));
                if (preg_match('/^FIL(?:IAL)?-?(\d+)$/i', $atual, $m) === 1) {
                    $novo = 'FIL'.str_pad((string) ((int) $m[1]), 3, '0', STR_PAD_LEFT);
                } else {
                    $novo = str_replace('-', '', $atual);
                    if ($novo === '') {
                        $novo = $row->matriz ? 'MATRIZ' : 'FIL'.str_pad((string) $seqFilial++, 3, '0', STR_PAD_LEFT);
                    }
                }

                while (isset($usados[$novo])) {
                    $novo = 'FIL'.str_pad((string) $seqFilial++, 3, '0', STR_PAD_LEFT);
                }
                $usados[$novo] = true;

                if ($novo !== $row->codigo) {
                    DB::table('estabelecimento')->where('id', $row->id)->update(['codigo' => $novo]);
                }
            }
        }
    }

    private function padronizarDepartamentosECondicoes(): void
    {
        foreach (['departamento' => 'DEP', 'condicao_pagamento' => 'CP'] as $tabela => $prefixo) {
            $grupos = DB::table($tabela)->orderBy('id')->get()->groupBy(fn ($r) => (string) ($r->empresa_id ?? 'global'));
            foreach ($grupos as $rows) {
                $usados = [];
                $seq = 1;
                foreach ($rows as $row) {
                    $limpo = mb_strtoupper(str_replace('-', '', trim((string) $row->codigo)));
                    if ($limpo === '' || isset($usados[$limpo])) {
                        do {
                            $limpo = $prefixo.str_pad((string) $seq++, 3, '0', STR_PAD_LEFT);
                        } while (isset($usados[$limpo]));
                    }
                    $usados[$limpo] = true;
                    if ($limpo !== $row->codigo) {
                        DB::table($tabela)->where('id', $row->id)->update(['codigo' => $limpo]);
                    }
                }
            }
        }
    }

    private function padronizarUsuarios(): void
    {
        $globais = DB::table('usuario')->whereNull('empresa_id')->orderBy('id')->get();
        $seqRoot = 1;
        foreach ($globais as $u) {
            $novo = 'ROOT'.str_pad((string) $seqRoot++, 3, '0', STR_PAD_LEFT);
            if ($u->matricula !== $novo) {
                DB::table('usuario')->where('id', $u->id)->update(['matricula' => $novo]);
            }
        }

        $porEmpresa = DB::table('usuario')->whereNotNull('empresa_id')->orderBy('id')->get()->groupBy('empresa_id');
        foreach ($porEmpresa as $rows) {
            $seq = 1;
            foreach ($rows as $u) {
                $novo = 'US'.str_pad((string) $seq++, 3, '0', STR_PAD_LEFT);
                if ($u->matricula !== $novo) {
                    DB::table('usuario')->where('id', $u->id)->update(['matricula' => $novo]);
                }
            }
        }
    }

    private function padronizarCategorias(): void
    {
        $globais = DB::table('categoria')->whereNull('empresa_id')->orderBy('id')->get();
        $seqGlobal = 1;
        foreach ($globais as $cat) {
            DB::table('categoria')->where('id', $cat->id)->update([
                'codigo' => 'CAT'.str_pad((string) $seqGlobal++, 3, '0', STR_PAD_LEFT),
            ]);
        }

        $porEmpresa = DB::table('categoria')->whereNotNull('empresa_id')->orderBy('id')->get()->groupBy('empresa_id');
        foreach ($porEmpresa as $rows) {
            $seq = $seqGlobal;
            foreach ($rows as $cat) {
                DB::table('categoria')->where('id', $cat->id)->update([
                    'codigo' => 'CAT'.str_pad((string) $seq++, 3, '0', STR_PAD_LEFT),
                ]);
            }
        }
    }

    private function padronizarUnidadesMedida(): void
    {
        $globais = DB::table('unidade_medida')->whereNull('empresa_id')->orderBy('id')->get();
        $seqGlobal = 1;
        foreach ($globais as $un) {
            DB::table('unidade_medida')->where('id', $un->id)->update([
                'codigo' => 'UM'.str_pad((string) $seqGlobal++, 3, '0', STR_PAD_LEFT),
            ]);
        }

        $porEmpresa = DB::table('unidade_medida')->whereNotNull('empresa_id')->orderBy('id')->get()->groupBy('empresa_id');
        foreach ($porEmpresa as $rows) {
            $seq = $seqGlobal;
            foreach ($rows as $un) {
                DB::table('unidade_medida')->where('id', $un->id)->update([
                    'codigo' => 'UM'.str_pad((string) $seq++, 3, '0', STR_PAD_LEFT),
                ]);
            }
        }
    }

    private function padronizarProdutos(): void
    {
        $grupos = DB::table('produto')->orderBy('id')->get()->groupBy(fn ($r) => (string) ($r->empresa_id ?? 'global'));
        foreach ($grupos as $rows) {
            $seq = 1;
            foreach ($rows as $prod) {
                $novo = 'PRD'.str_pad((string) $seq++, 3, '0', STR_PAD_LEFT);
                if ($prod->codigo !== $novo) {
                    DB::table('produto')->where('id', $prod->id)->update(['codigo' => $novo]);
                }
            }
        }
    }

    private function padronizarFornecedoresETransportadoras(): void
    {
        $porEmpresa = DB::table('fornecedor')->orderBy('id')->get()->groupBy(fn ($r) => (string) ($r->empresa_id ?? 'global'));
        $maiorPorEmpresa = [];

        foreach ($porEmpresa as $chave => $rows) {
            $seq = 1;
            foreach ($rows as $forn) {
                $codigo = 'FOR'.str_pad((string) $seq++, 3, '0', STR_PAD_LEFT);
                DB::table('fornecedor')->where('id', $forn->id)->update(['codigo' => $codigo]);
            }
            $maiorPorEmpresa[$chave] = $seq;
        }

        // Sincroniza fornecedores com categoria reservada "Transportadora" na tabela `transportadora` com o mesmo código FOR00X
        $fornecedoresTransp = DB::table('fornecedor as f')
            ->join('fornecedor_categoria as fc', 'fc.fornecedor_id', '=', 'f.id')
            ->join('categoria as c', 'c.id', '=', 'fc.categoria_id')
            ->where(function ($q): void {
                $q->where('c.reservada', true)->orWhereRaw('LOWER(c.nome) = ?', ['transportadora']);
            })
            ->select('f.*')
            ->distinct()
            ->get();

        foreach ($fornecedoresTransp as $forn) {
            $cnpj = ($forn->tipo_documento ?? 'cnpj') === 'cpf' ? null : ($forn->cnpj ?: null);
            $existente = DB::table('transportadora')
                ->where('empresa_id', $forn->empresa_id)
                ->where(function ($q) use ($forn, $cnpj): void {
                    $q->where('fornecedor_id', $forn->id);
                    if ($cnpj !== null) {
                        $q->orWhere('cnpj', $cnpj);
                    }
                })
                ->first();

            $payload = [
                'empresa_id' => $forn->empresa_id,
                'fornecedor_id' => $forn->id,
                'codigo' => $forn->codigo,
                'razao_social' => $forn->razao_social,
                'nome_fantasia' => $forn->nome_fantasia,
                'cnpj' => $cnpj,
                'status' => (bool) $forn->status,
                'deletado_em' => $forn->deletado_em,
            ];

            if ($existente) {
                DB::table('transportadora')->where('id', $existente->id)->update($payload);
            } else {
                DB::table('transportadora')->insert($payload);
            }
        }

        // Caso exista alguma transportadora órfã antiga sem codigo, vincula pelo CNPJ ou gera FOR sequencial da empresa
        $orfas = DB::table('transportadora')->whereNull('codigo')->orderBy('id')->get();
        foreach ($orfas as $tr) {
            $fornMatch = $tr->cnpj
                ? DB::table('fornecedor')->where('empresa_id', $tr->empresa_id)->where('cnpj', $tr->cnpj)->first()
                : null;

            if ($fornMatch) {
                DB::table('transportadora')->where('id', $tr->id)->update([
                    'fornecedor_id' => $fornMatch->id,
                    'codigo' => $fornMatch->codigo,
                ]);
            } else {
                $chave = (string) ($tr->empresa_id ?? 'global');
                $seq = $maiorPorEmpresa[$chave] ?? 1;
                $maiorPorEmpresa[$chave] = $seq + 1;
                DB::table('transportadora')->where('id', $tr->id)->update([
                    'codigo' => 'FOR'.str_pad((string) $seq, 3, '0', STR_PAD_LEFT),
                ]);
            }
        }
    }

    private function padronizarDocumentosENumeracao(): void
    {
        $config = [
            'solicitacao_produto' => ['tipo' => 'solicitacao', 'datas' => ['criado_em']],
            'cotacao' => ['tipo' => 'cotacao', 'datas' => ['data_abertura', 'criado_em']],
            'ordem_compra' => ['tipo' => 'ordem_compra', 'datas' => ['data_emissao', 'criado_em']],
        ];

        foreach ($config as $tabela => $meta) {
            $rows = DB::table($tabela)->orderBy('id')->get();
            $grupos = [];

            foreach ($rows as $row) {
                $ano = (int) date('Y');
                foreach ($meta['datas'] as $campoData) {
                    $val = $row->{$campoData} ?? null;
                    if (is_string($val) && preg_match('/^(\d{4})/', $val, $m) === 1) {
                        $ano = (int) $m[1];
                        break;
                    }
                }
                if ((int) $row->numero >= 19000000 && (int) $row->numero <= 21009999) {
                    $ano = intdiv((int) $row->numero, 10000);
                }

                $chave = ($row->empresa_id ?? 'null').':'.($row->estabelecimento_id ?? 'null').':'.$ano;
                $grupos[$chave][] = ['id' => $row->id, 'empresa_id' => $row->empresa_id, 'estabelecimento_id' => $row->estabelecimento_id, 'exercicio' => $ano];
            }

            foreach ($grupos as $itens) {
                $seq = 1;
                foreach ($itens as $item) {
                    DB::table($tabela)->where('id', $item['id'])->update([
                        'exercicio' => $item['exercicio'],
                        'numero' => $seq++,
                    ]);
                }

                $primeiro = $itens[0];
                if ($primeiro['empresa_id'] !== null) {
                    DB::table('numeracao_documento')->updateOrInsert(
                        [
                            'empresa_id' => $primeiro['empresa_id'],
                            'estabelecimento_id' => $primeiro['estabelecimento_id'],
                            'tipo' => $meta['tipo'],
                            'exercicio' => $primeiro['exercicio'],
                        ],
                        ['proximo_numero' => $seq]
                    );
                }
            }
        }
    }
};

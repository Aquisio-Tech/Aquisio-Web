# Aquisio — guia de implantação das telas novas

Oct 26, 2026 · @Eleh

O pacote troca as telas de cotação, ordem de compra, nota fiscal, portal do fornecedor e landing sem mexer em dependências. Aplique num branch novo, rode typecheck e build, siga o roteiro de teste e só então corrija o backend na ordem da seção de correções.

## O que vem no pacote

O `aquisio-telas-web.zip` tem quatro coisas. Para as telas, você usa só um dos dois caminhos: o patch ou a cópia de arquivos. Tudo foi gerado contra o `SCOPI-Web (2).zip` que você mandou; as telas mudam só dentro de `aquisio/src`, e o backend tem um patch à parte.

| Item | O que é | Quando usar |
| --- | --- | --- |
| `aquisio-telas-web.patch` | Diferença completa em formato git: 37 arquivos novos, 17 alterados e 22 apagados | Caminho recomendado. O git aplica tudo de uma vez e recusa se algum arquivo estiver diferente do esperado |
| `arquivos/aquisio/...` | Os 54 arquivos novos ou alterados, já no caminho certo | Se o patch não entrar porque você mexeu nos mesmos arquivos depois do zip |
| `APAGAR.txt` | Lista dos 22 arquivos que deixam de existir | Só no caminho da cópia: apague esses à mão |
| `aquisio-backend-correcoes.patch` | Correções do Laravel: 4 controllers, rota e configuração do contato e 2 testes | Depois que as telas estiverem conferidas. Explicado na seção de correções |

O patch das telas não muda `package.json`, `vite.config`, rotas do React nem o backend. Nada precisa ser instalado. O patch do backend também não acrescenta dependência.

## Antes de aplicar

Quatro conferências evitam quase todos os problemas. Todas são feitas na raiz do repositório, a pasta que tem `app/`, `routes/` e `aquisio/` lado a lado, porque os caminhos do patch começam com `aquisio/`.

1. **Árvore limpa.** Rode `git status`. Se aparecer arquivo modificado, faça commit ou `git stash` antes. Assim, se algo der errado, voltar é um comando.
2. **Dependências já instaladas no front.** Dentro de `aquisio`, a pasta `node_modules` precisa existir (`npm install` já rodado alguma vez). O pacote não adiciona dependência nova.
3. **Quebra de linha no Windows.** Se o `git config core.autocrlf` estiver `true`, o patch pode reclamar de espaço em branco. A saída é aplicar com `--ignore-whitespace` (passo 3 da próxima seção).
4. **Backend rodando para o teste de verdade.** As telas foram testadas no navegador com uma API simulada. Para conferir contra o seu Laravel, suba o Docker do projeto (web na porta 8090) e faça antes a correção 1 da seção de backend, senão criar ou editar ordem de compra dá erro 500 de qualquer jeito.

## Passo a passo para aplicar

Os comandos abaixo são para o PowerShell no Windows; no Git Bash troque as barras `\` por `/`. Troque `C:\temp\aquisio-telas` pela pasta onde você extraiu o zip e `C:\projetos\SCOPI-Web` pela raiz do seu repositório.

1. Extraia o zip: botão direito no `aquisio-telas-web.zip`, "Extrair tudo", destino `C:\temp\aquisio-telas`.
2. Abra o terminal na raiz do repositório e crie um branch, para nada cair direto no principal:

   ```
   cd C:\projetos\SCOPI-Web
   git checkout -b telas-capa-itens
   ```
3. Teste o patch sem aplicar. Sem saída nenhuma = vai entrar limpo:

   ```
   git apply --check C:\temp\aquisio-telas\aquisio-telas-web.patch
   ```

   Se reclamar de espaço em branco, repita com `--ignore-whitespace`. Se reclamar que um arquivo "does not apply", você alterou esse arquivo depois do zip: use `git apply --3way` no passo 4 e resolva o conflito que o git marcar, ou vá pelo caminho da cópia no fim desta seção.
4. Aplique de verdade:

   ```
   git apply C:\temp\aquisio-telas\aquisio-telas-web.patch
   git status
   ```

   O `git status` deve listar 17 modificados, 22 apagados e 37 novos, todos em `aquisio/src`.
5. Confira tipos e build dentro do front:

   ```
   cd aquisio
   npm run typecheck
   npm run build
   ```

   Os dois têm de terminar sem erro. O build da raiz (`npm run build` na pasta do Laravel, que usa o `laravel-vite-plugin`) também funciona, porque ele compila o mesmo `aquisio/src/main.tsx`.
6. Suba o front e teste com o roteiro da próxima seção:

   ```
   npm run dev
   ```
7. Só depois de testar, grave:

   ```
   cd ..
   git add -A
   git commit -m "Cotação, OC e NF no padrão capa x itens; portal do fornecedor e landing"
   ```

**Caminho da cópia (se o patch não entrar).** Na raiz do repositório:

```
robocopy C:\temp\aquisio-telas\arquivos\aquisio .\aquisio /E
Get-Content C:\temp\aquisio-telas\APAGAR.txt | Select-Object -Skip 2 | Where-Object { $_ } | ForEach-Object { Remove-Item $_ }
```

O `robocopy` copia os 54 arquivos por cima e o segundo comando apaga os 22 da lista. Depois siga do passo 5. No Git Bash, o equivalente é `cp -r /c/temp/aquisio-telas/arquivos/aquisio/. ./aquisio/` e `tail -n +3 /c/temp/aquisio-telas/APAGAR.txt | xargs rm`.

## Como conferir que nada quebrou

`npm run typecheck` e `npm run build` sem erro são o mínimo. Depois, percorra este roteiro com o backend ligado, logado como comprador ou administrador. Se uma linha falhar, anote a tela e a mensagem e pare antes de seguir.

| Tela | Rota | O que fazer | O que deve acontecer |
| --- | --- | --- | --- |
| Landing | `/` | Abrir a página, clicar em "Pedir demonstração" e enviar o formulário | Topo com ilustração das folhas. O envio mostra erro até existir `POST /api/contato` (correção 7): é o esperado |
| Cotações | `/cotacoes` | Clicar no número de uma cotação aberta | Modal com cabeçalho (situação, comprador, prazo, convites, propostas) e abas Itens, Convites e Dados |
| Cotação: item | mesmo modal | "Editar" num item, mudar o prazo, "Salvar item" | Painel entra pela direita; ao salvar fecha e a lista atualiza. Esc com alteração pede confirmação |
| Cotação: convites | aba Convites | "Reenviar link" | Aviso verde com o link novo e o botão "Copiar link" |
| Cotação nova | `/cotacoes`, "Nova Cotação" | Preencher datas e "Criar e incluir itens" | Modal pequeno; ao criar, abre o painel de importar itens de solicitações |
| Comparar | modal da cotação com proposta | "Comparar propostas" | Abre a comparação por cima; o total usa a quantidade ofertada e desconta o desconto |
| Ordens | `/ordens-compra` | Abrir uma ordem aberta | Cabeçalho com fornecedor, emissão, cotação de origem e totais; aba Itens com a tabela |
| Ordem: itens | mesmo modal | Editar preço, cancelar e reativar item, marcar todos e "Definir condição e prazo" | Cada ação grava e a lista atualiza. Precisa da correção 1 no backend |
| Ordem enviada | abrir uma ordem com situação Enviado | Ver a aba Itens | Aviso amarelo de que só ordens abertas mudam; sem botões de edição |
| Notas | `/notas-fiscais` | Abrir uma nota não lançada | Cabeçalho com itens lançados, totais, "Baixar XML", "Excluir nota" e "Editar dados" |
| Nota: lançar | aba Itens e lançamento | "Lançar" num item, escolher o item da ordem à esquerda | À direita, nota e ordem lado a lado com "Igual" e "Diferente" por campo; com diferença, só confirma depois de marcar a caixa |
| Nota: automático | mesma aba | "Lançar automaticamente" | Lista só os itens com mesmo produto, saldo e preço; o resto fica para lançar à mão |
| Importar NF-e | `/notas-fiscais/importar` | Importar um XML | Depois do aviso de sucesso, abre a nota direto na aba de itens |
| Exportar | as três listagens | "Exportar" | Baixa um CSV com as linhas filtradas, separado por ponto e vírgula |
| Portal | `/portal/cotacao/demo` | "Acessar cotação", preencher um item, "Revisar e enviar" | Itens com erro ficam em vermelho; com tudo preenchido abre a revisão e envia |

No navegador, abra o DevTools (F12), aba Console: não pode aparecer erro vermelho durante o roteiro. Erro 500 ou 422 na aba Network aponta para as correções de backend.

## Como as peças se encaixam

As três telas de documento usam as mesmas peças. Entender a divisão abaixo é o que permite alterar uma tela sem quebrar as outras.

&#91;embedded content: camadas das telas de documento · cotação, ordem e nota\]

A listagem só pede para abrir; o orquestrador decide aba e painel; quem lê e grava é o adaptador. Quando o backend ganhar rotas próprias de item, muda o adaptador e nenhuma tela.

- **Para mudar o visual de todas as telas de documento**, mexa em `components/DocumentoModal/style.css` e `Janela.tsx`.
- **Para mudar o que uma tela mostra**, mexa no componente da aba ou do painel (por exemplo `ItensOrdem.tsx`).
- **Para mudar como algo é salvo ou lido**, mexa só no adaptador (`ordemAdapter.ts`, `cotacaoAdapter.ts`, `notaAdapter.ts`).
- **Regra para não quebrar:** componente de tela nunca chama `apiServices` direto; sempre passa pelo adaptador.

## Inventário: o que cada arquivo faz

São 76 arquivos dentro de `aquisio/src`: 37 novos, 17 alterados e 22 apagados. Os caminhos abaixo partem de `aquisio/src`.

### Peças comuns (usadas pelas três telas de documento)

| Arquivo | Situação | O que faz |
| --- | --- | --- |
| `components/DocumentoModal/Janela.tsx` | Novo | A janela do documento: cabeçalho com situação, fatos, totais e ações; abas; painel lateral (`PainelLateral`); o hook `useEdicaoDocumento`, que guarda o painel aberto e pergunta "Descartar alterações?" antes de perder o que foi digitado |
| `components/DocumentoModal/rodape.tsx` | Novo | Leva os botões Salvar e Cancelar de cada formulário para o rodapé fixo do painel ou da janela |
| `components/DocumentoModal/ListaFilha.tsx` | Novo | Tabela de itens com seleção, ações por linha e ações em lote |
| `components/DocumentoModal/Partes.tsx` | Novo | Blocos de leitura: campos, seções, resumo de totais, avisos e o estado "Carregando" |
| `components/DocumentoModal/formatos.ts` | Novo | Formatação brasileira: moeda, número, percentual, datas, código do documento (`OC-2026-017`) e leitura de número digitado com vírgula |
| `components/DocumentoModal/useLookup.tsx` | Novo | Abre a busca padrão do sistema (fornecedor, produto, condição) a partir de um formulário do painel |
| `components/DocumentoModal/index.tsx` | Novo | Ponto único de importação das peças acima |
| `components/DocumentoModal/style.css` | Novo | Todo o visual das telas de documento (classes `doc-`). Só para desktop |
| `components/DataTable/index.tsx` | Alterado | Largura mínima das colunas de 150 para 120 px, para a coluna Situação caber na tela |
| `utils/exportarCsv.ts` | Novo | Botão Exportar das listagens: CSV com separador `;`, acentos corretos no Excel e proteção contra fórmula maliciosa em célula |
| `services/viewMappers.ts` | Alterado | Códigos com ano (`COT-2026-042`, `OC-2026-019`) nas listagens, inclusive o código da ordem na lista de notas, e o nome do comprador na lista de ordens |

### Cotações

| Arquivo | Situação | O que faz |
| --- | --- | --- |
| `pages/Compras/Cotacoes/index.tsx` | Alterado | Listagem: abre o documento novo e exporta CSV |
| `.../Cotacoes/documento/CotacaoDocumento.tsx` | Novo | Orquestra a cotação: abas Itens, Convites e Dados; painéis de item, capa, importar e lote |
| `.../Cotacoes/documento/ItensCotacao.tsx` | Novo | Aba Itens. A função `travaItensCotacao` diz quando os itens ficam só de leitura (cotação fora de "aberto" ou com propostas) |
| `.../Cotacoes/documento/ItemCotacao.tsx` | Novo | Painel de um item: ver e editar |
| `.../Cotacoes/documento/CapaCotacao.tsx` | Novo | Aba Dados (leitura) e o formulário da capa no painel |
| `.../Cotacoes/documento/ConvitesCotacao.tsx` | Novo | Aba Convites: fornecedores convidados, situação e reenvio |
| `.../Cotacoes/documento/cotacaoAdapter.ts` | Novo | Único arquivo que lê e grava cotação na API |
| `.../Cotacoes/components/ComparacaoModal.tsx` | Alterado | Comparação de propostas mostra quantidade ofertada, desconto e IPI |
| `.../Cotacoes/components/` (7 modais e `cadastro-modal.css`) | Apagados | Cadastro, edição, visualização e os modais de item antigos, trocados pelo documento |

### Ordens de compra

| Arquivo | Situação | O que faz |
| --- | --- | --- |
| `pages/Compras/OrdensCompra/Listagem/index.tsx` | Alterado | Listagem com cabeçalhos mais curtos, filtro de situação e Exportar |
| `.../Listagem/documento/OrdemDocumento.tsx` | Novo | Orquestra a ordem: abas Itens e Dados da ordem; Editar dados no cabeçalho enquanto está Aberto (autorizar continua na tela Autorizações) |
| `.../Listagem/documento/ItensOrdem.tsx` | Novo | Aba Itens; trava edição fora de "Aberto" ou com item já atendido por nota |
| `.../Listagem/documento/ItemOrdem.tsx` | Novo | Painel de um item |
| `.../Listagem/documento/CapaOrdem.tsx` | Novo | Aba Dados e o formulário da capa |
| `.../Listagem/documento/ordemAdapter.ts` | Novo | Único arquivo que fala com a API de ordens; nomes das situações (Aberto, Autorizado, Enviado, Parcialmente atendido, Concluído, Cancelado) |
| `.../Listagem/components/` (6 modais) | Apagados | Modais antigos de cadastro, edição, visualização e itens |

### Compartilhado entre cotação e ordem

| Arquivo | Situação | O que faz |
| --- | --- | --- |
| `pages/Compras/shared/ImportarItensSolicitacao.tsx` | Novo | Painel para trazer itens de solicitações autorizadas |
| `pages/Compras/shared/LoteCondicaoPrazo.tsx` | Novo | Alterar condição de pagamento e prazo de vários itens de uma vez |
| `pages/Compras/shared/condicoes.ts` | Novo | Lista de condições de pagamento com cache, para não buscar a cada painel |

### Notas fiscais de entrada

| Arquivo | Situação | O que faz |
| --- | --- | --- |
| `pages/Fiscal/NotasEntrada/index.tsx` | Alterado | Listagem com Importar XML, situação "Em conferência", Baixar XML e Exportar; abre a nota recém-importada |
| `pages/Fiscal/ImportarNFe/index.tsx` | Alterado | Depois de importar, vai direto para a nota aberta; CNPJ com máscara |
| `.../NotasEntrada/documento/NotaDocumento.tsx` | Novo | Orquestra a nota: abas Itens e Dados; painéis de item, lançamento e lançamento automático |
| `.../NotasEntrada/documento/ItensNota.tsx` | Novo | Aba Itens: a ordem de cada item, a situação e as ações Lançar, Identificar produto e Desfazer lançamento |
| `.../NotasEntrada/documento/ItemNota.tsx` | Novo | Painel de um item da nota |
| `.../NotasEntrada/documento/LancarItem.tsx` | Novo | Lançar um item contra um item de ordem, com conferência campo a campo e bloqueio acima do saldo |
| `.../NotasEntrada/documento/LancamentoAutomatico.tsx` | Novo | Sugere o lançamento de todos os itens que batem com a ordem |
| `.../NotasEntrada/documento/CapaNota.tsx` | Novo | Aba Dados, ações da nota e o formulário de data de entrada e observação |
| `.../NotasEntrada/documento/notaAdapter.ts` | Novo | Único arquivo que fala com a API de notas: carregar, comparar itens, sugerir e gravar lançamento |
| `.../NotasEntrada/components/` (6 arquivos) | Apagados | Modais antigos, inclusive o `VisualizacaoModal` |

### Página inicial

| Arquivo | Situação | O que faz |
| --- | --- | --- |
| `pages/LandingPage/index.tsx` | Alterado | Página reescrita: seções, perguntas frequentes, proteção de dados e formulário de demonstração (`POST /api/contato`, campo isca contra robô) |
| `pages/LandingPage/style.css` | Alterado | Visual com prefixo `lp-`, largura mínima de 1100 px |
| `pages/LandingPage/IlustracaoDocumentos.tsx` | Novo | Desenho das quatro folhas (solicitação, cotação, ordem, nota), sem captura de tela |

### Portal do fornecedor

| Arquivo | Situação | O que faz |
| --- | --- | --- |
| `pages/PortalFornecedor/Acesso/index.tsx` | Alterado | Corrige falha de segurança: antes, qualquer erro na validação liberava o acesso com "sucesso". Agora só os tokens de demonstração entram sem API |
| `.../Cotacao/index.tsx` | Alterado | Tela da proposta em duas colunas; rascunho salvo e apagado quando a cotação fecha |
| `.../Cotacao/proposta.ts` | Novo | Cálculos, validação, montagem do envio e rascunho. A chave do rascunho no navegador é um hash do token, não o token, e o rascunho expira em 30 dias |
| `.../Cotacao/demo.ts` | Novo | Dados de demonstração (tokens `demo`, `teste`, `respondido`), separados do código real |
| `.../Cotacao/components/ItemProposta.tsx`, `CampoNumero.tsx`, `Campos.tsx` | Novos | Linha de item e campos de valor, percentual e texto |
| `.../Cotacao/components/RevisaoEnvioModal.tsx` | Novo | Revisão antes de enviar a proposta |
| `.../Cotacao/components/CabecalhoCotacao.tsx`, `DadosGeraisProposta.tsx`, `ResumoTotaisProposta.tsx` | Alterados | Cabeçalho, dados gerais e totais no layout novo |
| `.../Cotacao/ResponderCotacaoDemo.tsx`, `types.ts` | Alterados | Demonstração passa a usar `demo.ts`; tipos novos de rascunho e erros |
| `.../Cotacao/style.css` | Alterado | Layout desktop; partes de celular removidas |
| `.../Cotacao/components/PreenchimentoItemModal.tsx`, `TabelaItensProposta.tsx` | Apagados | Trocados por `ItemProposta.tsx` |

## Correções no backend

As telas funcionam com a API como ela está, mas o backend tem falhas que aparecem justamente nos fluxos novos. As correções 1 a 5 e a 7 já vêm prontas no arquivo `aquisio-backend-correcoes.patch`, dentro do zip. A 6 é uma decisão sua e está descrita no fim.

### Como aplicar o patch do backend

Na raiz do repositório (a pasta que tem o `artisan`), na mesma branch das telas:

```powershell
git apply --check aquisio-backend-correcoes.patch
git apply aquisio-backend-correcoes.patch
docker compose exec app php artisan test
```

Depois, no `.env`, informe a caixa que recebe os pedidos de demonstração: `CONTATO_DESTINO=comercial@suaempresa.com.br`. Sem ela, o pedido vai para o `MAIL_FROM_ADDRESS`.

**O que foi conferido:** o patch aplica sem conflito no código do zip original, todos os arquivos passam no `php -l` e no Pint do projeto. **O que não foi:** a suíte de testes não rodou aqui, porque o projeto exige PHP 8.4 e este ambiente só tem 8.3. Rode o `php artisan test` antes de subir. O teste `ProcurementLifecycleTest` deve passar a funcionar com a correção 1; sem ela, ele quebra na etapa que cria a ordem de compra.

### 1. Ordem de compra dá erro 500 ao criar ou editar (crítica)

**Problema:** `OrdemCompraController` usa `EmpresaContext::class` sem importar a classe. O PHP procura `App\Http\Controllers\Api\EmpresaContext`, que não existe, e toda gravação de ordem para com erro 500.

**Onde:** `app/Http/Controllers/Api/OrdemCompraController.php`, no bloco de `use` do topo, logo depois de `use App\Models\Usuario;`:

```php
use App\Support\Tenancy\EmpresaContext;
```

### 2. Editar uma nota troca série, fornecedor e responsável sem ninguém pedir

**Problema:** em `NotaFiscalController::prepareData`, três valores padrão rodam também na edição. Uma edição que não mande `serie` grava série 1; sem `fornecedor_id`, a nota passa para o **primeiro fornecedor do banco**; e quem edita vira o responsável. A tela nova sempre manda fornecedor e série para se proteger, mas outra tela ou integração não.

**Onde:** `app/Http/Controllers/Api/NotaFiscalController.php`, método `prepareData`.

Troque `if (empty($data['serie'])) {` por:

```php
if (! $isUpdate && empty($data['serie'])) {
```

Troque `if (empty($data['fornecedor_id'])) {` (o primeiro, que começa a busca pelo CNPJ) por:

```php
if (! $isUpdate && empty($data['fornecedor_id'])) {
```

Dentro desse bloco, troque o último `if`, que hoje faz `Fornecedor::first()?->id ?? 1`, por:

```php
if (empty($data['fornecedor_id'])) {
    throw ValidationException::withMessages([
        'fornecedor_id' => ['Informe o fornecedor da nota (não foi possível identificá-lo pelo CNPJ do emitente).'],
    ]);
}
```

E troque o bloco do responsável (`$user = request()->user();` e o `if` logo abaixo) por:

```php
$user = request()->user();
if (! $isUpdate) {
    if ($user && (! isset($data['usuario_responsavel_id']) || $user->perfil !== 'administrador')) {
        $data['usuario_responsavel_id'] = $user->id;
    }
} elseif (array_key_exists('usuario_responsavel_id', $data) && $user?->perfil !== 'administrador') {
    unset($data['usuario_responsavel_id']);
}
```

### 3. Lançar a nota não baixa o saldo da ordem, e aceita item de outra empresa

**Problema:** quando um item da nota é ligado a um item de ordem, a API só cria o vínculo. A situação do item da ordem continua "pendente" e a ordem nunca vira "Parcialmente atendido" ou "Concluído". Além disso, a regra `exists:ordem_compra_item,id` aceita qualquer item de qualquer empresa, de outro fornecedor ou de ordem ainda não autorizada.

**O que o patch faz:**

- Em `prepareData`, antes do `foreach` final que calcula o subtotal dos itens, recusa o lançamento quando o item de ordem não é da mesma empresa, do mesmo fornecedor da nota ou de ordem com situação Autorizado, Enviado ou Parcialmente atendido.
- Cria o método `recalcularAtendimento`, que soma o que as notas não canceladas já lançaram em cada item, recusa quantidade acima do pedido e acerta a situação do item (pendente, parcial, atendido) e da ordem (Parcialmente atendido, Concluído). A ordem é salva pelo Eloquent, então o `OrdemCompraObserver` continua mandando as notificações.
- Chama esse método no `afterStore`, no `afterUpdate` (inclusive para itens que deixaram a nota e quando a nota é cancelada) e no `afterDestroy`, para devolver o saldo quando a nota é excluída. Tudo roda dentro da transação que o `BaseApiController` já abre.

O método novo, para referência (no patch ele fica antes de `replaceItens`):

```php
protected function recalcularAtendimento(iterable $ocItemIds): void
{
    $ids = collect($ocItemIds)->filter()->map(fn ($id) => (int) $id)->unique()->values();
    if ($ids->isEmpty()) {
        return;
    }

    $itens = OrdemCompraItem::whereIn('id', $ids->all())->lockForUpdate()->get();

    $recebido = DB::table('nota_fiscal_item as nfi')
        ->join('nota_fiscal as nf', 'nf.id', '=', 'nfi.nota_fiscal_id')
        ->whereIn('nfi.ordem_compra_item_id', $ids->all())
        ->whereNull('nfi.deletado_em')
        ->whereNull('nf.deletado_em')
        ->where('nf.status', '!=', 'cancelada')
        ->groupBy('nfi.ordem_compra_item_id')
        ->selectRaw('nfi.ordem_compra_item_id as item_id, SUM(nfi.quantidade) as total')
        ->pluck('total', 'item_id');

    foreach ($itens as $item) {
        if ($item->status === 'cancelado') {
            continue;
        }
        $total = (float) ($recebido[$item->id] ?? 0);
        $pedido = (float) $item->quantidade;
        if ($total - $pedido > 0.000001) {
            throw ValidationException::withMessages([
                'itens' => ['A quantidade lançada passa do saldo de um item da ordem de compra.'],
            ]);
        }
        $item->status = match (true) {
            $total <= 0.000001 => 'pendente',
            $total + 0.000001 >= $pedido => 'atendido',
            default => 'parcial',
        };
        $item->save();
    }

    foreach ($itens->pluck('ordem_compra_id')->unique() as $ordemId) {
        $ordem = OrdemCompra::whereKey($ordemId)->lockForUpdate()->first();
        if (! $ordem || in_array($ordem->status, ['aberto', 'cancelado'], true)) {
            continue;
        }
        $situacoes = OrdemCompraItem::where('ordem_compra_id', $ordemId)
            ->where('status', '!=', 'cancelado')
            ->pluck('status');
        $nova = match (true) {
            $situacoes->isNotEmpty() && $situacoes->every(fn ($s) => $s === 'atendido') => 'concluido',
            $situacoes->contains(fn ($s) => $s !== 'pendente') => 'parcialmente_atendido',
            in_array($ordem->status, ['parcialmente_atendido', 'concluido'], true) => 'enviado',
            default => $ordem->status,
        };
        if ($nova !== $ordem->status) {
            $ordem->status = $nova;
            $ordem->save();
        }
    }
}
```

**Fique atento:** quando todos os lançamentos de uma ordem são desfeitos, ela volta para "Enviado", mesmo que nunca tenha sido marcada como enviada. Se preferir outro comportamento, mude a terceira linha do segundo `match`.

### 4. Regravar itens apaga propostas e vínculos com nota

**Problema:** a API grava os itens de cotação e de ordem apagando todos e criando de novo, com ids novos. Se isso acontece depois de chegar proposta (cotação) ou nota (ordem), as propostas e os lançamentos ficam apontando para itens apagados. A tela nova já trava a edição nesses casos; o patch faz a API recusar também, para nenhuma outra tela conseguir.

**Onde:** no começo do `if ($request->has('itens'))` do `afterUpdate` de `OrdemCompraController` e de `CotacaoController`.

```php
// OrdemCompraController::afterUpdate, antes de $this->replaceItens(...)
$itemEmNota = NotaFiscalItem::query()
    ->whereIn('ordem_compra_item_id', OrdemCompraItem::where('ordem_compra_id', $record->id)->select('id'))
    ->exists();
if ($record->status !== 'aberto' || $itemEmNota) {
    throw ValidationException::withMessages([
        'itens' => ['Os itens só podem ser alterados com a ordem Aberta e sem itens lançados em nota fiscal.'],
    ]);
}
```

```php
// CotacaoController::afterUpdate, primeira coisa do método
if ($request->has('itens')) {
    $temProposta = DB::table('cotacao_proposta as p')
        ->join('cotacao_item as i', 'i.id', '=', 'p.cotacao_item_id')
        ->where('i.cotacao_id', $record->id)
        ->whereNull('p.deletado_em')
        ->exists();
    if ($record->status !== 'aberto' || $temProposta) {
        throw ValidationException::withMessages([
            'itens' => ['Os itens só podem ser alterados com a cotação aberta e sem propostas recebidas.'],
        ]);
    }
}
```

Na ordem, o patch também acrescenta `use App\Models\NotaFiscalItem;` e `use Illuminate\Validation\ValidationException;`. Conferi as telas que gravam ordem e cotação (inclusive Autorizações): nenhuma manda `itens` junto com mudança de situação, então a trava não bloqueia nenhum fluxo atual.

### 5. Importar XML perde impostos e totais e expõe caminho interno

**Problema:** o leitor de XML (`NFeXmlParser`) já extrai alíquotas de ICMS e IPI, valor de impostos, CST e unidade de cada item, além de frete, seguro, desconto e natureza da operação, mas `importarXml` descarta tudo e grava `valor_produtos` igual ao total. Por isso a conferência com a ordem mostra IPI e ICMS zerados. A resposta ainda devolve `xml_path`, o caminho do arquivo no servidor.

**O que o patch faz:** grava esses campos na nota e nos itens e tira o `xml_path` da resposta. O teste `NFeImportTest` foi ajustado no mesmo patch para não esperar mais esse campo. O front não usa `xml_path`.

### 6. Criar nota sem XML gera chave de acesso falsa (decisão sua)

**Problema:** o `store` de nota (`POST /notas-entrada`) inventa uma chave de acesso aleatória e um hash de XML que não existe quando eles não vêm no pedido. Uma nota assim parece real e não é. A tela nova só cria nota pelo Importar XML, então não usa mais essa rota.

**Caminhos possíveis**, por isso ficou fora do patch:

- **Fechar a rota:** em `routes/api.php`, `Route::apiResource('notas-entrada', ...)->except(['store'])`. Exige trocar o `ProcurementLifecycleTest`, que cria nota por ela.
- **Manter, mas exigir dados reais:** em `storeRules`, `chave_acesso` vira `required|digits:44` e o bloco que inventa a chave sai de `prepareData`.

### 7. Formulário da página inicial não tem para onde enviar

**Problema:** a página manda o pedido de demonstração para `POST /api/contato`, que não existe. Hoje ela mostra a mensagem de erro de envio.

**O que o patch faz:**

- Cria `app/Http/Controllers/Api/ContatoController.php`: valida nome, e-mail, empresa e mensagem e envia por e-mail ao comercial, com o e-mail da pessoa em "Responder para". Não grava nada no banco, então não há dado pessoal para guardar nem apagar depois.
- Em `routes/api.php`, acrescenta a rota pública, com limite de 5 pedidos por minuto, antes do bloco do portal:

```php
Route::post('contato', [ContatoController::class, 'store'])
    ->middleware('throttle:5,1')
    ->name('contato.store');
```

- Em `config/services.php`, acrescenta `'contato' => ['destino' => env('CONTATO_DESTINO')]`.
- Cria `tests/Feature/ContatoTest.php`, com um pedido aceito e um recusado por falta de e-mail.

### Outros pontos encontrados, sem código no pacote

| Ponto | Onde | Risco |
| --- | --- | --- |
| Valores inventados ao criar ordem: solicitação `first() ?? 1`, comprador `?? 1` e produto `Produto::first() ?? 1` quando o item vem sem produto | `OrdemCompraController::prepareData` e `replaceItens` | Ordem ligada à solicitação ou ao produto errado sem aviso. Troque por erro de validação |
| Fornecedor achado por nome parecido (`like %nome%`) | `NotaFiscalController::prepareData` | Pode escolher o fornecedor errado; prefira só CNPJ |
| Não há rotas de transportadora e modalidade de frete | `routes/api.php` | A aba Dados da nota só mostra; não dá para escolher |
| Criar cotação ou ordem com itens de uma solicitação não muda a solicitação para "em\_cotacao", e o item da solicitação não tem situação própria | Controllers de cotação e ordem | A solicitação continua na lista de importar e o mesmo item pode entrar em duas cotações ou ordens |
| O zip enviado tem `.env` com `APP_KEY`, senha do banco e senha do e-mail | Raiz do projeto | Troque as três senhas e a chave; confira `APP_DEBUG=false` e `LOG_LEVEL` em produção |

## Como desfazer

O caminho depende de até onde você chegou. Os comandos são para o PowerShell, na raiz do repositório.

### Antes de aplicar as correções do backend: faça um backup do banco

A correção 3 muda dados: ao lançar notas, a situação dos itens e das ordens passa a ser gravada. Voltar o código não volta esses dados. Por isso, antes de testar no banco de verdade:

```powershell
docker compose exec db sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysqldump -u "$MYSQL_USER" --no-tablespaces "$MYSQL_DATABASE" > /tmp/antes.sql'
docker compose cp db:/tmp/antes.sql .\backup-antes-das-correcoes.sql
```

As aspas simples fazem o PowerShell passar as variáveis para dentro do container sem trocá-las, e o arquivo sai do container sem passar pelo `>` do PowerShell, que gravaria em outra codificação.

### Aplicou, mas ainda não fez commit

O patch sabe se desfazer sozinho:

```powershell
git apply -R aquisio-telas-web.patch
git apply -R aquisio-backend-correcoes.patch
```

Rode só a linha do patch que você aplicou. Se copiou a pasta `arquivos` em vez de aplicar o patch, use `git restore .` para os arquivos alterados e apague à mão os novos (os que o `git status` lista como não rastreados). Evite `git clean -fd` sem olhar a lista antes: ele apaga também arquivos seus que ainda não estão no Git.

### Já fez commit na branch `telas-capa-itens`

Voltar para a `main` já tira tudo do ar, e a branch fica guardada para tentar de novo:

```powershell
git switch main
```

Para jogar a branch fora de vez: `git branch -D telas-capa-itens`.

### Já juntou na `main`

Não reescreva o histórico. Crie um commit que desfaz:

```powershell
git log --oneline -5
git revert -m 1 <hash do merge>
```

Use `-m 1` só se foi um merge; se o commit entrou direto, é `git revert <hash>`.

### Voltar o banco

Só se as correções já rodaram contra dados reais e você quer o estado anterior:

```powershell
docker compose cp .\backup-antes-das-correcoes.sql db:/tmp/antes.sql
docker compose exec db sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u "$MYSQL_USER" "$MYSQL_DATABASE" < /tmp/antes.sql'
```

Isso apaga tudo o que foi gravado depois do backup, não só as situações. Num banco com uso de verdade, melhor corrigir as ordens afetadas uma a uma.

### Depois de desfazer

- Rode `npm run build` (ou reinicie o `npm run dev`) para o navegador pegar o código anterior.
- Rascunhos de proposta que fornecedores tenham salvo com a versão nova somem para eles: a versão antiga procura o rascunho com outro nome. A proposta enviada não é afetada.

## Alterações possíveis depois

Esforço em escala grosseira, para alguém que já conhece o projeto: **pequeno** é até um dia, **médio** de dois a quatro dias, **grande** uma semana ou mais. Risco é a chance de quebrar algo que hoje funciona.

| Alteração | O que muda | Esforço | Risco |
| --- | --- | --- | --- |
| Portal do fornecedor em tabela editável | Tira a "cara de IA": uma tabela densa, como planilha, no lugar dos cartões por item. Só front; `proposta.ts` (cálculo, validação, rascunho) continua igual | Médio | Baixo |
| Solicitações no mesmo padrão de documento | `pages/Solicitacoes/Listagem` ainda usa seis modais antigos. Com as peças de `DocumentoModal`, fica igual a cotação e ordem | Médio | Baixo |
| Rotas de item no backend | `PATCH /ordens-compra/{id}/itens/{item}` e equivalentes. Permite mexer em item depois de proposta ou nota sem recriar tudo. No front muda só o adaptador, e a trava pode ser afrouxada | Médio | Médio |
| Um item da nota em duas ordens | Hoje um item da nota aponta para um item de ordem. Dividir exige tabela de ligação com quantidade e ajuste no cálculo de saldo | Grande | Alto |
| Transportadora e modalidade de frete na nota | Precisa das rotas de listagem no backend; a aba Dados ganha dois campos de busca | Pequeno | Baixo |
| Testes automáticos do front | Vitest para `compararItens`, `sugerirLancamentos`, `exportarCsv` e `proposta.ts`. Precisa da sua aprovação para incluir dependências | Médio | Nenhum |
| Lint de TypeScript no projeto | `typescript-eslint` e regras de hooks; acusa os `any` que já existem em `DataTable`, `viewMappers` e `ComparacaoModal`. Também depende de aprovação | Pequeno | Nenhum |
| Documento em tela cheia em vez de modal | Se a equipe preferir, `JanelaDocumento` pode virar página com rota própria (link direto para uma ordem). Abas, painéis e adaptadores não mudam | Médio | Médio |
| Laravel Boost | O `CLAUDE.md` do repositório pede para instalar. Acrescenta dependência de desenvolvimento, por isso ficou de fora | Pequeno | Baixo |

### Receita: um documento novo com as mesmas peças

Para levar o padrão a outra tela (Solicitações, por exemplo), siga a ordem de cotação e ordem de compra:

1. **Adaptador primeiro.** Crie `documento/solicitacaoAdapter.ts` com `carregar`, `salvarCapa` e `salvarItens`. Só ele importa `apiServices`.
2. **Orquestrador.** Um componente que guarda a aba e usa `useEdicaoDocumento` para o painel:

```tsx
import { useState, type ReactNode } from 'react'
import JanelaDocumento, { PainelLateral, useEdicaoDocumento } from '../../../components/DocumentoModal'

type Painel = { tipo: 'capa' } | { tipo: 'item'; id: string }

export default function SolicitacaoDocumento({ doc, onFechar }: { doc: SolicitacaoDetalhe; onFechar: () => void }) {
  const [aba, setAba] = useState('itens')
  const edicao = useEdicaoDocumento<Painel>()

  let painel: ReactNode = null
  if (edicao.painel?.tipo === 'capa') {
    painel = (
      <PainelLateral titulo="Editar dados" subtitulo={doc.codigo} largura="estreito" onFechar={edicao.fecharPainel}>
        <FormularioCapa doc={doc} marcarSujo={edicao.marcarSujo} onSalvo={edicao.fecharPainelSemConfirmar} />
      </PainelLateral>
    )
  }

  return (
    <JanelaDocumento
      aberto
      tipo="Solicitação"
      codigo={doc.codigo}
      situacao={{ rotulo: 'Aberto', tipo: 'warning' }}
      abas={[{ id: 'itens', rotulo: 'Itens', contagem: doc.itens.length }, { id: 'dados', rotulo: 'Dados' }]}
      abaAtiva={aba}
      onTrocarAba={setAba}
      painel={painel}
      onFecharPainel={edicao.fecharPainel}
      onFechar={() => edicao.proteger(onFechar)}
      confirmacao={edicao.confirmacao}
    >
      {aba === 'itens' ? <ItensSolicitacao doc={doc} /> : <DadosSolicitacao doc={doc} />}
    </JanelaDocumento>
  )
}
```

3. **Formulários do painel** chamam `marcarSujo(true)` ao primeiro campo alterado e põem os botões em `<RodapeDocumento>`; assim o rodapé fica fixo e o "Descartar alterações?" funciona sem código extra.
4. **Listagem** só abre o documento com o id; não carrega nem grava nada dele.

`SolicitacaoDetalhe`, `FormularioCapa`, `ItensSolicitacao` e `DadosSolicitacao` são os nomes que você criaria; o resto existe no pacote.

---
name: AQUISIO
description: Sistema Corporativo de Compras e Cotações com precisão executiva e alta densidade operacional
colors:
  primary: "#1e40af"
  primary-hover: "#1d4ed8"
  primary-active: "#1e3a8a"
  secondary: "#6d28d9"
  tertiary: "#0284c7"
  neutral-bg: "#f8fafc"
  neutral-surface: "#ffffff"
  neutral-muted-surface: "#f1f5f9"
  neutral-text: "#0f172a"
  neutral-text-muted: "#64748b"
  neutral-border: "#e2e8f0"
  neutral-border-strong: "#cbd5e1"
  status-success: "#15803d"
  status-success-surface: "#f0fdf4"
  status-info: "#1e40af"
  status-info-surface: "#eff6ff"
  status-warning: "#b45309"
  status-warning-surface: "#fffbeb"
  status-error: "#dc2626"
  status-error-surface: "#fef2f2"
typography:
  display:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "normal"
  body:
    fontFamily: "Inter, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "Inter, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.04em"
rounded:
  xs: "2px"
  sm: "4px"
  md: "6px"
  lg: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral-surface}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.neutral-surface}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-text-muted}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "36px"
  input-field:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-text}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "38px"
  status-pill:
    backgroundColor: "{colors.status-info-surface}"
    textColor: "{colors.status-info}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
---

# Design System: AQUISIO

## Overview

**Creative North Star: "The Corporate Ledger"**

O AQUISIO adota a metáfora do "Livro-Razão Corporativo": um ambiente de alta fidelidade contábil, precisão cirúrgica e sobriedade executiva. Projetado para profissionais que operam volumes expressivos de cotações, requisições de compras e conferências fiscais, o sistema privilegia a densidade informacional, o ritmo ordenado de leitura tabular e o foco absoluto na integridade dos dados.

A filosofia estética fundamenta-se na rejeição consciente de dois extremos opostos: de um lado, o aspecto visual cinzento, pesado e obsoleto dos ERPs legados do início dos anos 2000; de outro, os excessos espalhafatosos dos SaaS modernos orientados a marketing (como gradientes berrantes, botões pílula gigantes, cantos ultra-arredondados e sombras difusas artificiais). O AQUISIO posiciona-se no ápice da maturidade corporativa: superfícies planas limpas, contraste de alto padrão, tipografia geométrica precisa e microinterações rápidas e mecânicas.

**Key Characteristics:**
- Densidade visual orientada a produtividade: base tipográfica nítida de 13px e tabelas fluidas com altura padronizada de 44px por linha.
- Cores de alto contraste e significado estrito: azul cobalto institucional (#1e40af) como cor de confiança e propósito, com superfícies de papel frio em Slate (#f8fafc e #ffffff).
- Disciplina geométrica firme: cantos de 4px para elementos de controle e formulários, evitando bordas arredondadas circenses.
- Feedback de estado imediato: badges tabulares, sinalizadores de status semafóricos contidos e navegação com foco claro.

## Colors

Paleta corporativa de alta confiança baseada em contraste nítido de Slate frio com Azul Cobalto executivo e toques semânticos de auditoria.

### Primary
- **Corporate Cobalt** (#1e40af): Cor primária institucional de maior autoridade. Utilizada exclusivamente em botões de ação principal, títulos destacados, estados ativos da navegação e links de entidades-chave.
- **Cobalt Hover** (#1d4ed8): Estado de sobreposição do cobalto, sinalizando interatividade sem alterar a percepção de tom.
- **Cobalt Active / Deep** (#1e3a8a): Estado de pressão e seleção permanente de elementos de alta hierarquia.

### Secondary
- **Executive Violet** (#6d28d9): Acento secundário reservado a categorizações especiais, tags de fluxo alternativo e indicadores estratégicos complementares.

### Tertiary
- **Slate Cyan** (#0284c7): Destaque terciário funcional para dados auxiliares de auditoria, badges informativas e filtros ativos secundários.

### Neutral
- **Deep Navy Slate** (#0f172a): Cor de texto primária com máximo contraste e excelente legibilidade em fundos claros.
- **Slate Muted** (#64748b): Texto de apoio, rótulos de campos de formulário, contadores e placeholders.
- **Cool Surface** (#ffffff): Fundo principal de cartões de trabalho, células de tabelas e janelas modais.
- **Muted Ledger Surface** (#f1f5f9): Fundo de cabeçalhos de tabela, inputs desabilitados e superfícies utilitárias.
- **Cold Paper Background** (#f8fafc): Plano de fundo geral da aplicação, proporcionando descanso visual em sessões longas.
- **Border Default** (#e2e8f0): Linhas divisórias estruturais de tabelas, painéis e cartões.
- **Border Strong** (#cbd5e1): Delimitação de campos de formulário e botões secundários.

### Status & Feedback
- **Fiscal Valid** (#15803d em superfície #f0fdf4): Indicador de aprovação, notas conciliadas e cotações autorizadas.
- **Process Info** (#1e40af em superfície #eff6ff): Indicador de processos em análise e etapas em andamento.
- **Audit Warning** (#b45309 em superfície #fffbeb): Avisos de divergência de valores, cotações pendentes e prazos no limite.
- **Fiscal Error** (#dc2626 em superfície #fef2f2): Rejeições de solicitação, cancelamentos de OC e discrepâncias graves de NF-e.

### Named Rules
**The Surgical Focus Rule.** O Azul Cobalto (#1e40af) e acentos coloridos nunca devem cobrir mais de 10% da área visual de qualquer tela. Seu valor reside na autoridade e no foco cirúrgico; as telas pertencem à clareza serena do branco e do slate neutro.

**The Semantic Audit Rule.** Cores semânticas de status (verde, âmbar, vermelho) são reservadas estritamente a estados de dados e decisões do ciclo de compras. Nunca utilize verde ou vermelho como cores cosméticas em botões ou ícones de navegação.

## Typography

**Display Font:** Montserrat (sans-serif)
**Body Font:** Inter (sans-serif)
**Label/Data Font:** Inter (com `font-variant-numeric: tabular-nums` para valores monetários e numéricos)

A combinação une o dinamismo geométrico e imponente do Montserrat para títulos e identidades operacionais com a neutralidade funcional, clareza cirúrgica e suporte a números tabulares do Inter para todo o ecossistema de dados.

### Hierarchy
- **Display** (700, 22px, line-height 1.2, letter-spacing -0.02em): Títulos de topo de tela em cartões de cabeçalho (`PageHeader`).
- **Headline** (700, 18px, line-height 1.3, letter-spacing -0.01em): Títulos de seções principais, painéis analíticos e modais.
- **Title** (600, 15px, line-height 1.4): Títulos de cartões de KPI, agrupamentos de formulários e subtítulos de tabelas.
- **Body** (400, 13px, line-height 1.5): Células de dados, descrições, textos de formulário e navegação.
- **Label** (600, 13px, line-height 1.2, letter-spacing 0.04em, uppercase opcional): Rótulos de campos (`FormField`), cabeçalhos de tabela (`th`) e badges de status.

### Named Rules
**The Tabular Baseline Rule.** Toda a aplicação é fundamentada na base métrica de 13px para corpo de texto e dados tabulares. Essa escolha garante alinhamento vertical estrito entre linhas de grade, formulários em linha e listas densas de itens de compras.

**The Numerical Alignment Rule.** Todos os valores financeiros (R$), quantidades, códigos de produto e datas devem utilizar a fonte Inter com formatação tabular (`tabular-nums`), alinhamento numérico à direita em tabelas e formatação monetária brasileira consistente.

## Layout

O modelo espacial do AQUISIO estrutura o espaço de trabalho em painéis firmes, com rolagem isolada e sem quebras visuais:
- **Sidebar Fixa (270px)**: Navegação lateral permanente à esquerda, com rolagem independente, calha estável (`scrollbar-gutter: stable`), agrupamento de módulos expansíveis e rodapé de sessão.
- **TopHeader Superior**: Barra horizontal contínua de status, perfil e notificações rápidas.
- **Canvas de Conteúdo Principal (`.page-container`)**: Área fluida com espaçamento interno de 12px a 20px, preenchendo 100% da viewport útil (`min-height: 0`).
- **Ritmo de Espaçamentos**: Escala linear estrita: 4px (`xs`), 8px (`sm`), 12px (`md`), 16px (`lg`), 20px (`xl`), 24px (`2xl`).

## Elevation & Depth

O sistema utiliza a estratégia de **Tonal Layering** (camadas tonais de fundo) em conjunto com sombras funcionais quase imperceptíveis. A profundidade é comunicada primariamente por linhas limpas de 1px e pela alternância entre superfícies (#f8fafc &rarr; #ffffff &rarr; #f1f5f9).

### Shadow Vocabulary
- **Panel Shadow** (`box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05), 0 1px 2px rgba(15, 23, 42, 0.05)`): Aplicada ao contorno de tabelas de dados (`DataTable`) e cartões de agrupamento de conteúdo.
- **Page Header Shadow** (`box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04)`): Elevação sutil do cabeçalho superior para separá-lo do fluxo de conteúdo.
- **Sticky Column Shadow** (`box-shadow: -4px 0 8px rgba(0, 0, 0, 0.06)`): Sombra direcional para a coluna fixa de ações à direita em tabelas com rolagem horizontal.
- **Modal Overlay** (`box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)`): Elevação profunda e focada para janelas de diálogo e modais de confirmação.

### Named Rules
**The Flat-By-Default Rule.** Elementos de interface nascem planos. Bordas sutis de 1px (#e2e8f0 ou #cbd5e1) realizam 90% da diferenciação espacial. Sombras existem apenas para solucionar problemas funcionais de sobreposição (modais, menus flutuantes e colunas congeladas).

## Shapes

A linguagem de formas do AQUISIO reflete a seriedade e o rigor do ambiente contábil:
- **Controles e Entradas (`--radius-control: 4px`)**: Botões, inputs de texto, selects e botões de paginação utilizam cantos contidos de 4px.
- **Painéis e Estruturas (`--radius-panel: 6px a 8px`)**: Cartões de cabeçalho (6px) e invólucros de tabelas (8px).
- **Sem Pílulas Exageradas**: Nenhum botão interativo ou cartão possui raios excessivos (>8px) ou formatos ovais completos.

### Named Rules
**The Geometric Discipline Rule.** É proibido utilizar bordas ultra-arredondadas (estilo "pill") em botões ou cartões do sistema. Todos os controles mantêm 4px de raio, comunicando estabilidade e precisão técnica.

## Components

### Buttons
- **Shape:** Raio discreto (4px), altura fixa padronizada (36px).
- **Primary:** Fundo em Corporate Cobalt (#1e40af), borda 1px sólida (#1e40af), texto branco (#ffffff), font-weight 600, padding horizontal de 16px.
- **Hover/Focus:** Transição suave de 0.15s para #1d4ed8; foco visível com anel sutil de 2px (`rgba(30, 64, 175, 0.08)`).
- **Secondary:** Fundo branco (#ffffff), borda 1px em Slate forte (#cbd5e1), texto em Slate atenuado (#64748b). Ícones secundários usam filtro monocromático que transiciona para cobalto no hover.

### Inputs & Fields (`FormField`)
- **Shape:** Raio de 4px, altura fixa de 38px, padding horizontal de 12px.
- **Style:** Fundo branco (#ffffff), borda em Slate 300 (#cbd5e1), texto em Navy (#0f172a).
- **Focus:** Borda ativa em Cobalt (#1e40af) e anel de foco `box-shadow: 0 0 0 2px rgba(30, 64, 175, 0.08)`.
- **Selects:** Chevron customizado embutido em SVG inline, com transição de cor no foco para cobalto.
- **Error State:** Borda em #ef4444 e anel de foco em `rgba(239, 68, 68, 0.10)`.
- **Lookup/Busca Aninhada (`type="lookup"`):** Qualquer campo que exija seleção complexa ou busca aninhada DEVE utilizar o padrão de lookup. A regra estrutural chave é: **apenas o código/matrícula deve aparecer dentro do campo de input**, enquanto o **nome/descrição da entidade deve ser exibido logo abaixo dele**. Ele também incorpora o botão com o `IconeLupa` à direita e fornece feedback de erro quando não encontrado. Não crie soluções paralelas.

### Status Pills
- **Style:** Badges compactos com padding de 2px 8px, raio de 4px, peso 600 e tamanho 13px.
- **Variantes:**
  - *Success:* `#f0fdf4` / borda `#bbf7d0` / texto `#15803d`
  - *Info:* `#eff6ff` / borda `#bfdbfe` / texto `#1e40af`
  - *Warning:* `#fffbeb` / borda `#fde68a` / texto `#b45309`
  - *Error:* `#fef2f2` / borda `#fecaca` / texto `#b91c1c`
  - *Neutral:* `#f8fafc` / borda `#e2e8f0` / texto `#64748b`

### DataTable
- **Container:** Painel com borda 1px (#e2e8f0), raio de 8px e preenchimento total do espaço vertical restante.
- **Header (`th`):** Fundo #f1f5f9, texto #475569 em peso 700 e 13px, altura 40px, borda inferior #cbd5e1, cabeçalho sticky no topo e colunas redimensionáveis (`dt__resizer`).
- **Rows (`tr`):** Altura fixa de 44px, listras alternadas suaves (`#ffffff` e `#f8fafc`), hover em `#f0f4ff`. Célula primária/código em azul cobalto clicável com sublinhado sutil.
- **Coluna de Ações:** Fixa à direita (`position: sticky`), com sombra direcional para sugerir continuidade de dados rolantes. Botões de ação visíveis no hover da linha.
- **Paginação:** Barra de rodapé integrada em fundo #f1f5f9, com controles de salto de página, seletor de quantidade e exibição de totalizadores.

### PageHeader
- **Container:** Cartão branco de 20px 24px com borda 1px (#e2e8f0) e raio de 6px.
- **Conteúdo:** Tag superior em caixa alta com fundo azul suave (`#eff6ff`) e indicador circular luminoso, título em Montserrat 22px bold e botões de ação contextuais alinhados à direita.

### Navigation (Sidebar)
- **Container:** Coluna vertical de 270px em fundo branco com borda divisória à direita (#e2e8f0).
- **Links:** Altura e padding confortáveis (8px 12px), ícones SVG de 18px monocromáticos com filtro CSS, estado ativo com fundo em azul tênue (`rgba(239, 246, 255, 0.85)`) e texto em cobalto 600.

## Do's and Don'ts

### Do:
- **Do** manter a altura padronizada de controles (36px para botões, 38px para inputs, 44px para linhas de tabela).
- **Do** formatar todo número monetário ou quantitativo com a propriedade `font-variant-numeric: tabular-nums` e alinhamento à direita em tabelas.
- **Do** utilizar os tokens semânticos definidos em `:root` (`--color-primary`, `--color-border`, etc.) para garantir consistência em novas telas.
- **Do** priorizar a legibilidade dos dados através de alto contraste e separação limpa por bordas de 1px.
- **Do** fornecer feedback imediato para ações assíncronas (aprovações, rejeições, envios de cotação).

### Don't:
- **Don't** aplicar cantos arredondados do tipo pílula (>8px) em botões, campos de texto ou cartões estruturais.
- **Don't** utilizar gradientes coloridos, fundos escuros pesados ou cores neon em telas do fluxo corporativo.
- **Don't** quebrar a densidade visual com espaçamentos vazios gigantescos desnecessários em fluxos de cadastro e listagem.
- **Don't** usar ícones puramente decorativos sem rótulo ou sem função operacional clara.
- **Don't** misturar famílias tipográficas fora do binômio Montserrat (títulos) e Inter (corpo/dados).

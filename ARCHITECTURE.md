# Arquitetura do Sistema - Giro de Atas

## 🏗️ Visão Geral

Este documento descreve a arquitetura do sistema **Giro de Atas** — uma aplicação de dashboard para gestão de compras e Atas de Registro de Preços da Fundação Butantan.

---

## 📐 Arquitetura da Aplicação

### Stack Tecnológico

| Camada | Tecnologia | Descrição |
|--------|-----------|-----------|
| **Framework** | Next.js 16.2.6 | App Router com React Server Components |
| **Interface** | React 19.2.6 + Tailwind CSS 4.1.17 | Componentes declarativos com CSS-in-JS |
| **Processamento de Planilhas** | SheetJS (XLSX) ^0.18.5 | Leitura de .xlsx/.xls/.csv no navegador |
| **Armazenamento** | IndexedDB | Banco de dados transacional no navegador |
| **Testes** | Vitest ^3.2.7 + 117 testes unitários | Framework de testes moderno |
| **Validação** | TypeScript 5.9.3 + ESLint 9.39.4 | Type safety + regras de estilo + a11y |

---

## 🔄 Fluxo de Dados

### 1. Importação de Planilhas

```mermaid
sequenceDiagram
    participant User as Usuário
    participant UI as ImportWizard UI
    participant Parser as ClientParse (XLSX)
    participant Extractor as ConsolidatedGiro
    participant DB as IndexedDB
    participant Store as StaticDashboardData

    User->>UI: Seleciona até 2 arquivos .xlsx/.xls/.csv
    UI->>Parser: parseFile(file)
    Parser->>Parser: Valida MIME type, tamanho, extensão
    Parser->>Parser: Converte planilha para matriz (sheet_to_json)
    Parser->>Parser: Remove linhas vazias (trimTrailingEmptyRows)
    Parser-->>UI: ParsedFile {fileName, sheets: []}
    
    UI->>UI: Mostra resumo automático (blocos reconhecidos/ausentes)
    User->>UI: Confirma importação
    UI->>Extractor: extractConsolidatedGiro(sheets)
    Extractor->>Extractor: Processa todas as abas (GIRO 01-07 ou consolidated)
    Extractor-->>UI: DashboardSnapshotPayload ou null
    
    UI->>DB: Salva snapshot + registros operacionais
    DB-->>UI: Confirmação
    UI->>Store: Atualiza StaticDashboardData
    Store-->>User: Atualiza Panorama e Processos
```

### 2. Layout Consolidado (Nova Pasta)

**Aba obrigatórias**: `Negociação`, `Renovação`, `Base - Controle de Contratos`

**Cabeçalhos detectados**:
- `CW`, `Status do CW`, `Data Assinatura`, `Valor`, `Fornecedor`, `Contrato`

**Estrutura**:
```
Base - Controle de Contratos → Processos (Andamento/Contratos/Histórico)
Negociação → Bloco "Negociação" no Panorama
Renovação → Bloco "Renovações" no Panorama
```

### 3. Layout Antigo (GIRO 01–07)

**Aba**: `GIRO 01 - Panorama` + `GIRO 02` até `GIRO 07`

**Detecção automática** baseada em:
- Bloco `Status Atual` (leitura atual)
- Bloco `Status Semana Anterior` (comparação)
- Tabelas `EVOLUÇÃO POR ÁREA`, `FORNECEDORES GERAL`, `TOP COMP`

---

## 📊 Componentes Principais

### `src/app/layout.tsx`
- Root layout com `AppShell`
- Inicialização de `@axe-core/react` (desenvolvimento)
- Tema claro/escuro (localStorage)

### `src/components/app-shell.tsx`
- Layout com header, sidebar, navegação
- Links globais: Panorama, Processos, Importar, Documentos
- Acessibilidade: skip-link para conteúdo principal

### `src/components/import-wizard.tsx`
- Wizard de 3 etapas:
  1. **Upload**: Seleção de arquivos (.xlsx, .xls, .csv)
  2. **Configuração**: Tipo de base (Substituir/Combinar), data de referência
  3. **Resumo**: Bloco de validação e confirmação
- Processamento assíncrono com feedback visual

### `src/components/processos-browser.tsx`
- Tabela completa de processos (Andamento, Contratos, Histórico)
- Filtros avançados (área, etapa, prazo, comprador, fornecedor)
- Ordenação, paginação, exportação CSV
- Diálogo de detalhes com vínculos (CW, contrato, Ariba)

---

## 🔐 Camada de Dados

### `src/lib/client-parse.ts`

**Funções principais**:
- `parseFile(file)`: Validação + parsing de arquivos
- `trimTrailingEmptyRows(matrix)`: Filtra linhas vazias do Excel
- `buildCsv(rows)`: Construção segura de CSV (proteção contra injeção)

**Validações**:
- Extensão: `.xlsx`, `.xls`, `.csv`
- Tipo MIME: lista permitida
- Tamanho: máximo 25 MB
- Linhas: máximo 60.000 (apenas com conteúdo)

### `src/lib/consolidated-giro.ts`

**Extrator do layout consolidado**:
- `extractConsolidatedGiro(sheets)`: Processa todas as abas
- Detecta novos blocos (Negociação, Renovação, Contratos)
- Gera `DashboardSnapshotPayload`

### `src/lib/dashboard-snapshot.ts`

**Extrator do layout antigo (GIRO 01-07)**:
- `extractSnapshotPayload(sheets)`: Processa abas `GIRO 01` até `GIRO 07`
- Suporta formato visual (cards) e tabular (pivôs)

---

## 🧪 Camada de Testes

### Arquitetura de Testes

| Tipo | Framework | Cobertura |
|------|-----------|-----------|
| **Unitários** | Vitest ^3.2.7 | 117 testes |
| **Componentes** | *Não implementado* | - |
| **E2E** | *Não implementado* | - |

### Testes Implementados (117)

| Arquivo | Testes | Funções Cobertas |
|---------|--------|------------------|
| `domain.test.ts` | 59 | parseDateBR, parseNumberBR, sanitizeUrl, transformAndValidate |
| `csv.test.ts` | 13 | csvEscape (proteção contra injeção), buildCsv |
| `format.test.ts` | 17 | fmtCurrency, fmtInt, fmtNum, fmtDate, fmtDateLong, todayISO, prazoRelativo |
| `mapping.test.ts` | 9 | suggestMapping (match exato, partial, desempate por peso) |
| `dashboard-snapshot.test.ts` | 15 | emptyDashboardSnapshot, hasSnapshotPayloadMeaningfulData, extractSnapshotPayload |
| `consolidated-giro.test.ts` | 4 | extractConsolidatedGiro (sheets vazias, detecção parcial) |

---

## 🌐 Armazenamento Local (IndexedDB)

### Estrutura do Banco

```javascript
// Banco: giro-atas-db
// Versão: 1

Stores:
├── snapshots → { ref, fileName, payload: DashboardSnapshotPayload }
├── processos → { id, tipo, dados, ref }
├── atas → { id, dados, ref }
└── history → { ref, snapshots: [] }
```

### Funcionalidades
- Persistência entre sessões
- Histórico de bases substituídas
- Comparações entre importações (`finalizado` desde a última)

---

## 🛡️ Segurança

### Validações de Entrada

1. **Arquivo**
   - Extensão permitida: `.xlsx`, `.xls`, `.csv`
   - Tipo MIME validado
   - Tamanho máximo: 25 MB
   - Linhas máximas: 60.000

2. **CSV**
   - Escape de caracteres perigosos: `=`, `+`, `-`, `@`, `\t`, `\r`
   - Prefixo de aspas simples (`'`)
   - BOM UTF-8

3. **URLs**
   - Protocolos permitidos: `http`, `https`, `mailto`
   - Sanitização automática

### Privacidade

- ✅ Processamento 100% no navegador (nada sai para servidor)
- ✅ Dados ficam no IndexedDB local
- ✅ Não há telemetria ou analytics
- ❌ Não há sincronização entre usuários/dispositivos

---

## 📱 Acessibilidade (WCAG AA)

### Regras Ativas (ESLint + @axe-core/react)

- `alt-text`: Imagens com texto alternativo
- `aria-props`: Props ARIA válidas
- `aria-role`: Elementos com role válido
- `click-events-have-key-events`: Elementos clicáveis com teclado
- `heading-has-content`: Títulos com conteúdo
- `html-has-lang`: Linguagem do HTML
- `iframe-has-title`: Iframes com título
- `interactive-supports-focus`: Elementos interativos com foco
- `label-has-associated-control`: Labels associados a controles
- `media-has-caption`: Média com legendas
- `no-autofocus`: Evitar autofocus
- `no-distracting-elements`: Elementos não distrativos
- `role-supports-aria-props`: Role compatível com ARIA props
- `scope`: Elementos de escopo com atributo scope
- `tabindex-no-positive`: Tabindex não positivo

### Recursos de Acessibilidade

- Skip-link para conteúdo principal
- Tema claro/escuro com persistência
- Formatação pt-BR para moeda, data, números
- Navegação por teclado
- Contraste adequado (WCAG AA)

---

## 🔄 CI/CD Pipeline

```mermaid
flowchart LR
    A[Push to main] --> B[Checkout]
    B --> C[Install dependencies]
    C --> D[Run Lint]
    D --> E[Run TypeCheck]
    E --> F[Run Tests]
    F --> G[Build Static]
    G --> H[Upload Artifact]
    H --> I[Deploy to GitHub Pages]
```

### Comandos no Pipeline

```bash
npm ci          # Instala dependências
npm run lint    # ESLint (0 erros)
npm run typecheck # TypeScript (0 erros)
npm test        # Vitest (117/117 passando)
npm run build   # Next.js static export
```

---

## 🚀 Deploy

### GitHub Pages (Atual)

- **URL**: `https://lucasdorta-a11y.github.io/Atas/`
- **Branch**: `main`
- **Fonte**: GitHub Actions (workflow: `.github/workflows/deploy.yml`)
- **Build**: `out/` (HTML/CSS/JS estáticos)

### Azure Static Web Apps (Futuro)

- **Autenticação**: Microsoft Entra ID
- **API**: Azure Functions protegida
- **Roles**: `giro-admin` configurado em `staticwebapp.config.json`

---

## 📚 Documentação

| Arquivo | Descrição |
|---------|-----------|
| `README.md` | Documentação de uso (usuários finais) |
| `CHANGELOG.md` | Histórico de versões e mudanças |
| `SECURITY.md` | Política de segurança e reporte de vulnerabilidades |
| `CONTRIBUTING.md` | Guia para contribuidores |
| `CODIGO-FONTE.md` | Documentação completa do código-fonte (100%) |
| `ARCHITECTURE.md` | Este arquivo |

---

## 🎯 Próximos Passos Recomendados

1. **Testes de componentes** (Vitest + Testing Library)
2. **Testes E2E** (Playwright para fluxos críticos)
3. **Tratamento de erros IndexedDB** (quota excedida, navegador privado)
4. **Auditoria manual de acessibilidade** (leitores de tela, navegação por teclado)
5. **Lighthouse CI** no GitHub Actions para performance

---

**Versão**: 1.0  
**Data**: 10 de dezembro de 2026  
**Autor**: Equipe de Desenvolvimento - Fundação Butantan

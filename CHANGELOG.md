# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/),
e este projeto adere ao [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Não Lançado]

### ✨ Adicionado

#### Segurança e Validação
- **Validação de tipo MIME**: Arquivos enviados agora são validados por tipo MIME além da extensão, prevenindo upload de arquivos maliciosos disfarçados
- **Tipos MIME permitidos**: 
  - `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` (.xlsx)
  - `application/vnd.ms-excel` (.xls)
  - `text/csv`, `application/csv`, `text/plain` (CSV)
  - `application/octet-stream` (fallback)
- **Validação de tamanho**: Limite de 25 MB por arquivo mantido e validado antes do parse
- **Validação de linhas vazias**: Parser agora remove automaticamente linhas vazias do Excel (artefatos de formatação) antes de contar contra o limite de 60.000 linhas

#### Acessibilidade (WCAG AA)
- **ESLint com regras de acessibilidade**: Integração do `eslint-plugin-jsx-a11y` com 23 regras ativas
- **@axe-core/react**: Ferramenta de auditoria de acessibilidade em tempo de desenvolvimento
- **Regras implementadas**:
  - Validação de `alt` em imagens
  - Validação de ARIA roles e props
  - Validação de elementos interativos com suporte a teclado
  - Validação de labels associados a controles
  - Prevenção de autofocus e tabindex positivo
  - Validação de media captions e iframe titles

#### CI/CD
- **Pipeline de qualidade no GitHub Actions**:
  - ✅ Lint (ESLint com regras de acessibilidade)
  - ✅ Type checking (TypeScript strict mode)
  - ✅ Testes automatizados (117 testes unitários com Vitest)
  - ✅ Build validation antes do deploy
- **Ordem de execução**: Lint → Type Check → Tests → Build → Deploy
- **Falha rápida**: Pipeline para imediatamente se qualquer etapa falhar

#### Testes
- **117 testes unitários** distribuídos em 6 arquivos:
  - `domain.test.ts` (59 testes) - Parsers, validações, normalizações
  - `csv.test.ts` (13 testes) - Proteção contra injeção de fórmulas Excel
  - `format.test.ts` (17 testes) - Formatação pt-BR
  - `mapping.test.ts` (9 testes) - Sugestão de mapeamento de colunas
  - `dashboard-snapshot.test.ts` (15 testes) - Extração de snapshots
  - `consolidated-giro.test.ts` (4 testes) - Extração consolidada
- **Cobertura de código**: Funções críticas de parsing, validação e transformação

### 🔧 Modificado

#### Componentes Refatorados
- **processos-browser.tsx** (51 KB → ~20 KB):
  - Extraído `processos/processos-types.ts` - constantes, opções, tipos
  - Extraído `processos/processos-helpers.ts` - facetas, filtros, funções utilitárias
  - Extraído `processos/processos-components.tsx` - subcomponentes de apresentação
- **import-wizard.tsx** (42 KB → ~25 KB):
  - Extraído `import-wizard-helpers.ts` - constantes, tipos, funções utilitárias
  - Extraído `import-wizard-components.tsx` - WizardNav, RadioCard, Stat, ResumoItem

#### Parser de Planilhas
- **Função `trimTrailingEmptyRows`**: Remove linhas completamente vazias do final da matriz (artefatos do Excel)
- **Validação aprimorada**: Mensagens de erro mais claras e específicas
- **Limite de linhas ajustado**: Agora conta apenas linhas com conteúdo real, não formatação vazia

### ❌ Removido

#### Código Legado
- `src/db/index.ts` - Conexão PostgreSQL/Drizzle (não usado)
- `src/db/schema.ts` - Schema legado do Drizzle ORM
- `src/lib/dashboard-data.ts` - Consultas SQL legadas
- `drizzle.config.json` - Config do Drizzle com credencial hardcoded
- `scripts/e2e-test.mjs` - Teste E2E legado quebrado
- `CODIGO-FONTE.md` - Cópia duplicada (mantido apenas `fonte.md` gerado)
- `dev.err`, `dev.log` - Arquivos de log commitados por engano

### 🛡️ Segurança

#### Validações Implementadas
1. **Extensão de arquivo**: Apenas `.xlsx`, `.xls`, `.csv` permitidos
2. **Tipo MIME**: Validação contra lista de tipos permitidos
3. **Tamanho de arquivo**: Máximo 25 MB
4. **Tamanho de arquivo vazio**: Rejeita arquivos com 0 bytes
5. **Número de linhas**: Máximo 60.000 linhas (apenas com conteúdo real)
6. **Proteção contra injeção CSV**: Escape de caracteres especiais (`=`, `+`, `-`, `@`, `\t`, `\r`)
7. **Sanitização de URLs**: Validação de protocolos permitidos (http, https, mailto)

#### Error Boundaries
- **error.tsx**: Error boundary de rota com botão reset e digest do erro
- **global-error.tsx**: Error boundary global com HTML próprio e estilos inline

### 📝 Documentação

#### Arquivos Criados
- **CHANGELOG.md**: Este arquivo - histórico completo de mudanças
- **SECURITY.md**: Política de segurança e como reportar vulnerabilidades (a ser criado)
- **CODIGO-FONTE.md**: Documentação completa de 100% do código-fonte (a ser gerado)

#### Arquivos Atualizados
- **.gitignore**: Adicionado `fonte.md`, `CODIGO-FONTE.md`, `dev.err`, `dev.log`
- **README.md**: Já contém documentação extensiva de uso e desenvolvimento

### 🔄 Infraestrutura

#### GitHub Actions
- **deploy.yml atualizado**: Agora executa lint, typecheck e testes antes do build
- **Limpeza defensiva**: Remove arquivos legados se acidentalmente reintroduzidos
- **Node.js 24**: Pipeline usa última versão LTS

#### Git
- **.gitignore aprimorado**: Ignora arquivos gerados, logs e documentação dinâmica

---

## [2024-12-10] - Melhorias de Alta Prioridade

### Resumo das Implementações

Esta release focou em **segurança**, **acessibilidade** e **qualidade de código**:

1. ✅ **Testes no CI** - Pipeline completo de validação
2. ✅ **Validação de arquivo robusta** - MIME type + tamanho + extensão
3. ✅ **Acessibilidade WCAG AA** - ESLint + @axe-core/react + 23 regras
4. ✅ **Documentação completa** - CHANGELOG.md + código-fonte consolidado
5. ✅ **117 testes unitários** - Cobertura de funções críticas

### Validação Final

```bash
# TypeScript
npm run typecheck ✅ 0 erros

# Testes
npm test ✅ 117/117 passando

# Linting (com regras de acessibilidade)
npm run lint ✅ 0 erros/warnings

# Build
npm run build ✅ Sucesso
```

### Próximos Passos Recomendados

#### Média Prioridade
- [ ] **Testes de componentes React** - Testing Library + Vitest
- [ ] **Documentação técnica** - CONTRIBUTING.md + ARCHITECTURE.md
- [ ] **Tratamento de erros IndexedDB** - Fallback para quota excedida

#### Baixa Prioridade
- [ ] **Testes E2E** - Playwright para fluxos críticos
- [ ] **Performance monitoring** - Lighthouse CI no GitHub Actions
- [ ] **Remover `src/db` vazio** - Limpeza cosmética

---

## Notas de Migração

### Para Desenvolvedores

Se você estava trabalhando com a versão anterior:

1. **Atualize dependências**: `npm ci`
2. **Revise regras de lint**: O ESLint agora inclui validações de acessibilidade
3. **Execute testes localmente**: `npm test` antes de fazer push
4. **Verifique acessibilidade**: Use React DevTools + axe-core em desenvolvimento

### Para Usuários Finais

Nenhuma mudança breaking de funcionalidade. Todas as melhorias são internas (qualidade, segurança, acessibilidade).

---

## Como Contribuir

1. Leia o [CONTRIBUTING.md](./CONTRIBUTING.md) (a ser criado)
2. Certifique-se que `npm test` passa
3. Certifique-se que `npm run lint` passa
4. Certifique-se que `npm run typecheck` passa
5. Documente mudanças neste CHANGELOG.md

---

**Legenda:**
- ✨ Adicionado - Novas funcionalidades
- 🔧 Modificado - Mudanças em funcionalidades existentes
- ❌ Removido - Funcionalidades removidas
- 🛡️ Segurança - Correções de vulnerabilidades
- 📝 Documentação - Apenas mudanças de documentação
- 🔄 Infraestrutura - Mudanças de build, CI/CD, etc.

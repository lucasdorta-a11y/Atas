# Política de Segurança

## 🔒 Versões Suportadas

| Versão | Suporte          |
| ------ | ---------------- |
| main   | ✅ Suportada     |
| outras | ❌ Não suportada |

Este projeto está em desenvolvimento ativo na branch `main`. Apenas a versão mais recente recebe atualizações de segurança.

---

## 🛡️ Medidas de Segurança Implementadas

### 1. Validação de Upload de Arquivos

#### Extensões Permitidas
- `.xlsx` - Excel moderno (Office Open XML)
- `.xls` - Excel legado
- `.csv` - Valores separados por vírgula/ponto-e-vírgula

#### Validação de Tipo MIME
Tipos MIME aceitos:
- `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- `application/vnd.ms-excel`
- `text/csv`
- `application/csv`
- `text/plain` (CSV)
- `application/octet-stream` (fallback genérico)

#### Limites de Tamanho
- **Tamanho máximo**: 25 MB por arquivo
- **Linhas máximas**: 60.000 linhas com conteúdo (linhas vazias são automaticamente removidas)
- **Arquivos simultâneos**: Máximo 5 arquivos por importação

### 2. Proteção Contra Injeção de Fórmulas CSV

O sistema protege automaticamente contra injeção de fórmulas em arquivos CSV exportados:
- Escape de caracteres perigosos: `=`, `+`, `-`, `@`, `\t`, `\r`
- Prefixo de aspas simples (`'`) quando necessário
- BOM UTF-8 para compatibilidade com Excel

### 3. Sanitização de URLs

URLs são validadas e sanitizadas:
- **Protocolos permitidos**: `http://`, `https://`, `mailto:`
- **URLs inválidas**: Substituídas por string vazia
- Proteção contra `javascript:`, `data:`, `file:`, etc.

### 4. Processamento Local (Privacidade)

**Nenhum dado é enviado a servidores externos**:
- ✅ Parsing de planilhas: 100% no navegador (SheetJS/XLSX)
- ✅ Armazenamento: IndexedDB local (não sincronizado)
- ✅ Processamento: JavaScript client-side
- ❌ Sem backend ou API de terceiros
- ❌ Sem telemetria ou analytics

### 5. Error Boundaries

Erros são capturados e isolados:
- **Error Boundary de rota** (`error.tsx`): Captura erros em páginas específicas
- **Error Boundary global** (`global-error.tsx`): Captura erros não tratados em toda a aplicação
- Digest do erro exposto para debug (não inclui dados sensíveis)

### 6. Proteção no Build

Pipeline CI/CD valida:
- ✅ Type safety (TypeScript strict mode)
- ✅ Linting com regras de segurança
- ✅ Testes automatizados (117 testes)
- ✅ Limpeza defensiva de código legado (PostgreSQL, API, Drizzle)

---

## 🚨 Como Reportar uma Vulnerabilidade

### Para Vulnerabilidades Críticas

Se você descobriu uma **vulnerabilidade crítica de segurança** (que pode comprometer dados de usuários ou o sistema):

1. **NÃO** abra uma issue pública
2. Entre em contato diretamente via:
   - **Email**: [lucas.dorta@fundacaobutantan.org.br](mailto:lucas.dorta@fundacaobutantan.org.br)
   - **Assunto**: `[SEGURANÇA] Vulnerabilidade no Giro de Atas`

### Informações a Incluir

Por favor, inclua no seu reporte:

1. **Descrição detalhada** da vulnerabilidade
2. **Passos para reproduzir** o problema
3. **Impacto potencial** (o que pode ser explorado?)
4. **Versão afetada** (commit hash ou data)
5. **Possível correção** (se você tiver uma sugestão)
6. **Evidências** (screenshots, logs - sem dados sensíveis)

### O Que Esperar

Após reportar:

1. **Confirmação** em até 48 horas
2. **Avaliação** da severidade em até 5 dias úteis
3. **Correção** prioritária para vulnerabilidades confirmadas
4. **Crédito** no CHANGELOG.md (se você autorizar)
5. **Notificação** quando a correção for lançada

### Para Vulnerabilidades Não-Críticas

Para problemas menores (melhorias de segurança, sugestões):

- Abra uma **issue** normal no GitHub
- Use o label `security`
- Descreva a melhoria sugerida

---

## 🔐 Práticas de Segurança para Desenvolvedores

Se você está contribuindo para este projeto:

### 1. Nunca Commite Segredos

**NUNCA** commite no repositório:
- ❌ Credenciais de API
- ❌ Tokens de acesso
- ❌ Senhas ou chaves privadas
- ❌ Conexões de banco de dados com credenciais
- ❌ Certificados ou chaves SSH

Use `.env.local` (já no `.gitignore`) para desenvolvimento local.

### 2. Validação de Entrada

**Sempre valide** entrada de usuário:
- Tipo de dados esperado
- Tamanho/comprimento
- Formato (regex quando apropriado)
- Sanitização (HTML, SQL, etc.)

### 3. Dependências

**Mantenha dependências atualizadas**:
```bash
# Verificar vulnerabilidades conhecidas
npm audit

# Corrigir automaticamente (quando possível)
npm audit fix
```

**Antes de adicionar uma nova dependência**:
1. Verifique a reputação (npm, GitHub stars, maintainers)
2. Verifique vulnerabilidades conhecidas
3. Use versões específicas (não `^` ou `~` em produção)

### 4. Code Review

Pull requests devem passar por:
- ✅ Type checking (`npm run typecheck`)
- ✅ Linting (`npm run lint`)
- ✅ Testes (`npm test`)
- ✅ Build (`npm run build`)
- ✅ Revisão humana de segurança

---

## 📋 Checklist de Segurança

Antes de fazer deploy:

- [ ] Sem credenciais hardcoded no código
- [ ] `.env` files no `.gitignore`
- [ ] Validação de entrada implementada
- [ ] Sanitização de saída implementada
- [ ] Error boundaries funcionando
- [ ] Testes de segurança passando
- [ ] `npm audit` sem vulnerabilidades críticas
- [ ] HTTPS configurado (produção)
- [ ] Headers de segurança configurados (produção)

---

## 🌐 Considerações de Produção

### GitHub Pages (Atual)

**Limitações conhecidas**:
- ✅ Site estático (sem backend = menor superfície de ataque)
- ✅ Dados ficam no navegador (IndexedDB local)
- ⚠️ Sem autenticação nativa
- ⚠️ Sem controle de acesso granular
- ⚠️ Dados não sincronizam entre usuários/dispositivos

### Azure Static Web Apps (Futuro)

Quando migrar para Azure:
- ✅ Autenticação Microsoft Entra ID
- ✅ Roles (`giro-admin`) já configurados em `staticwebapp.config.json`
- ✅ API protegida com Azure Functions
- ✅ HTTPS obrigatório
- ✅ Headers de segurança configuráveis

---

## 🔗 Recursos Externos

### Documentação de Segurança
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP Client-Side Security](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html)
- [Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP)

### Ferramentas Recomendadas
- [npm audit](https://docs.npmjs.com/cli/v10/commands/npm-audit) - Vulnerabilidades em dependências
- [Snyk](https://snyk.io/) - Análise de segurança contínua
- [OWASP ZAP](https://www.zaproxy.org/) - Testes de penetração

---

## 📊 Histórico de Vulnerabilidades

Nenhuma vulnerabilidade reportada até o momento.

Quando houver, serão documentadas aqui com:
- Data de descoberta
- Severidade (Crítica/Alta/Média/Baixa)
- Descrição
- Versão afetada
- Correção implementada
- Créditos ao descobridor

---

## ✉️ Contato

**Equipe de Desenvolvimento**:
- Lucas Dorta - [lucas.dorta@fundacaobutantan.org.br](mailto:lucas.dorta@fundacaobutantan.org.br)

**Fundação Butantan**:
- Instituto Butantan - Compras e Suprimentos
- São Paulo, Brasil

---

**Última atualização**: 10 de dezembro de 2026

**Versão deste documento**: 1.0

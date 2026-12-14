# Guia de Controle de Acesso por Lista de E-mails

## Resumo das Opções

### Opção 1: Lista no Cloudflare Access ⭐ **RECOMENDADO**
**Nível de Segurança:** 🟢🟢🟢🟢🟢 (Muito Alto)

#### Como Configurar:

1. **Acesse o Cloudflare Dashboard**
   - Zero Trust → Access → Applications
   - Selecione sua aplicação "Giro de Atas"

2. **Edite a Policy**
   ```
   Policy Name: Lista de E-mails Autorizados
   Action: Allow
   
   Include:
     Selector: Emails
     Value: 
       - lucas.dorta@butantan.gov.br
       - maria.silva@butantan.gov.br
       - joao.santos@butantan.gov.br
   ```

3. **Adicionar novos usuários:**
   - Apenas edite a lista no painel
   - Sem necessidade de deploy ou alteração de código

#### ✅ Vantagens:
- **Mais seguro** - Validação antes mesmo de chegar no site
- **Sem código** - Gerenciamento visual
- **Auditoria completa** - Logs de quem tentou acessar
- **Instantâneo** - Mudanças aplicadas imediatamente
- **Sem custo** - Até 50 usuários no plano Free

#### ⚠️ Desvantagens:
- Precisa acessar o painel do Cloudflare para adicionar usuários
- Limite de 50 usuários no plano gratuito

---

### Opção 2: Lista no Código + Cloudflare Access
**Nível de Segurança:** 🟢🟢🟢🟢⚪ (Alto)

Combina autenticação do Cloudflare com validação adicional no código.

#### Arquitetura:

```
1. Usuário tenta acessar
   ↓
2. Cloudflare Access → Autentica (qualquer @butantan.gov.br)
   ↓
3. Site carrega
   ↓
4. Código verifica lista específica
   ↓
5. Se não estiver na lista → Tela de "Acesso Negado"
   ↓
6. Se estiver na lista → Acesso completo
```

#### Arquivos Criados:

- `config/authorized-users.js` - Lista de e-mails
- `config/auth-middleware.js` - Lógica de validação

#### Como Usar:

**Para Cloudflare Pages Functions:**

```javascript
// functions/api/data.js
import { validateUser, AUTHORIZED_EMAILS } from '../../config/authorized-users.js';

export async function onRequest(context) {
  // Valida se usuário está na lista
  const authError = await validateUser(context.request);
  if (authError) return authError;
  
  // Usuário autorizado, retorna dados
  const data = await fetchSheetData();
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json' }
  });
}
```

**Para Node.js/Express:**

```javascript
import express from 'express';
import { checkAuthorization } from './config/auth-middleware.js';

const app = express();

// Aplica verificação em todas as rotas
app.use(checkAuthorization);

app.get('/api/atas', async (req, res) => {
  // req.userEmail já está disponível
  const data = await fetchAtasData();
  res.json(data);
});
```

#### Para Adicionar Usuários:

1. Edite `config/authorized-users.js`
2. Adicione o e-mail na array `AUTHORIZED_EMAILS`
3. Faça commit e push
4. Deploy automático aplicará as mudanças

#### ✅ Vantagens:
- Controle versionado (Git)
- Pode adicionar lógica personalizada
- Histórico de quem foi adicionado/removido
- Funciona junto com Cloudflare Access

#### ⚠️ Desvantagens:
- Precisa fazer deploy para adicionar usuários
- Lista fica exposta no código (ainda que GitHub seja privado)
- Mais complexo de gerenciar

---

### Opção 3: Lista em Variável de Ambiente
**Nível de Segurança:** 🟢🟢🟢🟢🟢 (Muito Alto)

Lista armazenada como variável de ambiente secreta.

#### Configuração no Cloudflare:

```
Settings → Environment Variables → Add variable

Name: AUTHORIZED_EMAILS
Value: lucas.dorta@butantan.gov.br,maria.silva@butantan.gov.br,joao.santos@butantan.gov.br
Type: Secret (encrypted)
```

#### Código:

```javascript
// Lê lista de e-mails da variável de ambiente
const authorizedEmails = (process.env.AUTHORIZED_EMAILS || '')
  .split(',')
  .map(e => e.trim().toLowerCase());

export function isAuthorizedUser(email) {
  return authorizedEmails.includes(email.toLowerCase());
}
```

#### ✅ Vantagens:
- **Mais seguro** - Lista não fica no código
- **Flexível** - Pode alterar sem deploy
- **Secreto** - Variável encriptada

#### ⚠️ Desvantagens:
- Mais difícil de gerenciar lista longa
- Precisa acessar painel do Cloudflare

---

## Comparação Rápida

| Critério | Opção 1 (Cloudflare) | Opção 2 (Código) | Opção 3 (Env Var) |
|----------|---------------------|------------------|-------------------|
| **Segurança** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Facilidade** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ |
| **Auditoria** | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐ |
| **Tempo real** | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐⭐ |
| **Versionamento** | ⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐ |

---

## Recomendação para o Butantan

### 🏆 Melhor Opção: **Opção 1 (Cloudflare Access com Lista)**

**Por quê?**
- Mais seguro (bloqueia antes mesmo do site carregar)
- Mais fácil de gerenciar
- Auditoria completa de acessos
- Sem necessidade de deploy para adicionar usuários
- Gratuito até 50 usuários

### Configuração Passo a Passo:

1. **Configure Cloudflare Access**
   ```
   Zero Trust → Access → Applications → Add application
   
   Application name: Giro de Atas
   Session Duration: 24 hours
   Application domain: giro-atas.pages.dev
   ```

2. **Crie Policy de E-mails**
   ```
   Add a policy
   Policy name: Usuários Autorizados
   Action: Allow
   
   Configure rules:
     Include → Emails:
       lucas.dorta@butantan.gov.br
       gestor1@butantan.gov.br
       compras@butantan.gov.br
       (adicione todos os autorizados)
   ```

3. **Configure Login Methods**
   ```
   Settings → Authentication
   Add login method: Google
   Add login method: Microsoft
   ```

### Como os Usuários Acessam:

1. Usuário digita: `giro-atas.pages.dev`
2. Cloudflare intercepta e mostra tela de login
3. Usuário faz login com e-mail institucional (@butantan.gov.br)
4. Cloudflare verifica se o e-mail está na lista
   - ✅ **Está na lista** → Acessa o site normalmente
   - ❌ **Não está** → Mensagem "Acesso negado"

### Para Adicionar Novos Usuários:

1. Acesse Cloudflare Dashboard
2. Zero Trust → Access → Applications → Giro de Atas
3. Edit Policy → Add email
4. Save
5. ✅ Usuário já pode acessar (instantâneo)

---

## Exemplo de Fluxo Completo

```
👤 lucas.dorta@butantan.gov.br tenta acessar
   ↓
🔒 Cloudflare Access: "Faça login"
   ↓
🔑 Lucas faz login com Google/Microsoft
   ↓
📋 Cloudflare verifica lista:
   ✅ lucas.dorta@butantan.gov.br está autorizado
   ↓
🌐 Acesso liberado ao site
   ↓
📊 Site carrega dados da planilha
   ↓
✅ Lucas vê o dashboard de atas

---

👤 usuario.nao.autorizado@butantan.gov.br tenta acessar
   ↓
🔒 Cloudflare Access: "Faça login"
   ↓
🔑 Usuário faz login com Google/Microsoft
   ↓
📋 Cloudflare verifica lista:
   ❌ usuario.nao.autorizado@butantan.gov.br NÃO está na lista
   ↓
🚫 Tela: "Acesso negado. Entre em contato com o administrador."
   ↓
❌ Usuário não consegue acessar
```

---

## Dúvidas Frequentes

**Q: E se eu quiser combinar as opções?**  
A: Pode usar Cloudflare Access com lista E validação no código. Adiciona camada extra de segurança (defesa em profundidade).

**Q: Como adiciono 50+ usuários?**  
A: Cloudflare Free permite até 50. Para mais, considere:
- Upgrade para plano pago ($3/usuário/mês)
- Usar grupos de e-mail corporativo
- Validação híbrida (Cloudflare + código)

**Q: A lista fica visível no código?**  
A: 
- Opção 1: NÃO (fica no Cloudflare)
- Opção 2: SIM (mas repo pode ser privado)
- Opção 3: NÃO (variável encriptada)

**Q: Posso mudar de ideia depois?**  
A: Sim! As opções não são mutuamente exclusivas. Pode começar com uma e migrar depois.

---

## Arquivos de Configuração Criados

- ✅ `config/authorized-users.js` - Lista de e-mails e funções de validação
- ✅ `config/auth-middleware.js` - Middleware para Node.js e Cloudflare Workers
- ✅ `docs/CONTROLE-ACESSO.md` - Este guia completo

Quer que eu implemente a **Opção 1 (recomendada)** com instruções detalhadas do painel do Cloudflare?

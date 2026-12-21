# Guia Passo a Passo: Configurar Cloudflare Access com Lista de E-mails

## 📋 Informações da Configuração

**Total de usuários:** 50 e-mails autorizados
**Domínios:** @fundacaobutantan.org.br e @terceiros.butantan.org.br
**Plano Cloudflare:** Free (até 50 usuários)

---

## Passo 1: Criar Conta Cloudflare (se ainda não tiver)

1. Acesse: https://dash.cloudflare.com/sign-up
2. Crie conta com e-mail institucional
3. Confirme o e-mail

---

## Passo 2: Configurar Cloudflare Zero Trust

### 2.1 Ativar Zero Trust

1. Acesse o Dashboard: https://dash.cloudflare.com/
2. No menu lateral, clique em **"Zero Trust"**
3. Se for a primeira vez:
   - Clique em **"Get Started"**
   - Escolha um nome para sua organização: `Fundacao-Butantan`
   - Clique em **"Complete setup"**

### 2.2 Configurar Login Methods (Métodos de Autenticação)

1. No painel Zero Trust, vá em:
   ```
   Settings → Authentication → Login methods → Add new
   ```

2. **Adicione Google:**
   - Clique em **"Add"** ao lado de "Google"
   - Selecione **"Use Google as a identity provider"**
   - Clique em **"Save"**

3. **Adicione Microsoft:**
   - Clique em **"Add"** ao lado de "Microsoft Azure AD"
   - Selecione **"Use Microsoft as a identity provider"**
   - Clique em **"Save"**

---

## Passo 3: Criar Aplicação no Cloudflare Access

### 3.1 Adicionar Aplicação

1. No Zero Trust, vá em:
   ```
   Access → Applications → Add an application
   ```

2. Selecione **"Self-hosted"**

3. Configure a aplicação:

   **Application configuration:**
   ```
   Application name: Giro de Atas - Sistema de Registros de Preço
   Session Duration: 24 hours
   Application domain: 
     - Subdomain: giro-atas
     - Domain: [seu-dominio].pages.dev
   ```

4. Clique em **"Next"**

---

## Passo 4: Criar Policy com Lista de E-mails

### 4.1 Configurar Policy

1. Na tela "Add policies":

   **Policy configuration:**
   ```
   Policy name: Lista de Usuários Autorizados Fundacao Butantan
   Action: Allow
   Session duration: 24 hours
   ```

2. Em **"Configure rules"**, clique em **"Add include"**

3. Selecione **"Emails"**

4. Cole TODOS os 50 e-mails (disponíveis em `config/emails-autorizados.txt`)

5. Clique em **"Save"**

6. Clique em **"Next"** e depois **"Add application"**

---

## Passo 5: Testar o Acesso

### 5.1 Teste com Usuário Autorizado

1. Abra uma aba anônima/privativa
2. Acesse: `https://giro-atas.pages.dev`
3. Você será redirecionado para a tela de login do Cloudflare
4. Escolha **"Login with Google"** ou **"Login with Microsoft"**
5. Faça login com um dos e-mails autorizados
6. ✅ Você deve acessar o sistema normalmente

### 5.2 Teste com Usuário NÃO Autorizado

1. Abra outra aba anônima
2. Acesse o mesmo link
3. Faça login com um e-mail que NÃO está na lista
4. ❌ Você verá: **"Access Denied - You don't have permission to access this application"**

---

## Passo 6: Visualizar Logs de Acesso (Auditoria)

### 6.1 Ver Quem Tentou Acessar

1. No Zero Trust, vá em:
   ```
   Logs → Access → Access requests
   ```

2. Você verá:
   - ✅ Acessos permitidos (verde)
   - ❌ Acessos negados (vermelho)
   - E-mail do usuário
   - Data e hora
   - Método de autenticação usado

---

## Como Adicionar Novos Usuários no Futuro

### Método 1: Pelo Painel (Recomendado)

1. Zero Trust → Access → Applications
2. Clique em **"Giro de Atas"**
3. Clique em **"Policies"**
4. Clique em **"Edit"** na policy "Lista de Usuários Autorizados"
5. Em **"Include"**, adicione o novo e-mail
6. Clique em **"Save"**
7. ✅ Usuário já pode acessar (efeito imediato)

### Método 2: Usar Arquivo de Configuração (Backup)

Se preferir manter backup local, edite:
```
config/authorized-users.js
```

Adicione o e-mail na lista e faça commit no Git.

---

## Resumo da Configuração

✅ **Total de usuários autorizados:** 50
✅ **Domínios aceitos:** @fundacaobutantan.org.br e @terceiros.butantan.org.br
✅ **Login Methods:** Google e Microsoft
✅ **Duração da sessão:** 24 hours
✅ **Plano:** Cloudflare Free (suficiente para 50 usuários)
✅ **Segurança:** Alta (autenticação institucional + lista restrita)

---

**Última atualização:** 10/12/2026
**Responsável:** Lucas Dorta
**Versão:** 2.0

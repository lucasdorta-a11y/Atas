# Guia de Contribuição

Obrigado pelo interesse em contribuir para o **Giro de Atas — Fundação Butantan**! Este documento fornece diretrizes e instruções para contribuir com o projeto.

---

## 🧭 Código de Conduta

Ao participar deste projeto, você concorda em manter um ambiente profissional, acolhedor e respeitoso para todos os colaboradores.

---

## 🛠️ Requisitos do Ambiente

- **Node.js**: Versão 20.x ou superior
- **Gerenciador de pacotes**: npm (versão 10+)
- **Git**

---

## 🚀 Configuração Inicial do Ambiente

1. **Clone o repositório**:
   ```bash
   git clone https://github.com/lucasdorta-a11y/Atas.git
   cd Atas
   ```

2. **Instale as dependências**:
   ```bash
   npm ci
   ```

3. **Inicie o servidor de desenvolvimento**:
   ```bash
   npm run dev
   ```

4. Abra [http://localhost:3000](http://localhost:3000) no navegador.

---

## 🧪 Executando Testes e Validações

Antes de enviar qualquer alteração, certifique-se de que todas as validações passam localmente:

```bash
# Executar testes unitários (Vitest)
npm test

# Executar testes em modo watch
npm run test:watch

# Executar verificação de tipos (TypeScript)
npm run typecheck

# Executar linter (ESLint)
npm run lint

# Validar build de produção estático
npm run build
```

---

## 📁 Estrutura do Projeto

```text
src/
├── app/                  # App Router do Next.js (páginas e rotas)
│   ├── documentos/       # Seção de regras e documentos
│   ├── importar/         # Wizard de importação de planilhas
│   ├── processos/        # Browser completo de processos
│   ├── error.tsx         # Error boundary de rota
│   ├── global-error.tsx  # Error boundary global
│   ├── layout.tsx        # Layout raiz com AppShell
│   └── page.tsx          # Página principal (Panorama)
├── components/           # Componentes compartilhados e de layout
│   ├── app-shell.tsx     # Shell principal da aplicação
│   ├── a11y-audit.tsx    # Auditoria Axe-core para desenvolvimento
│   ├── import-wizard.tsx # Wizard refatorado
│   └── processos-browser.tsx # Browser refatorado
└── lib/                  # Lógica de negócio, extratores e utilitários
    ├── client-parse.ts   # Parser seguro de Excel/CSV no navegador
    ├── consolidated-giro.ts # Extrator do layout consolidado
    ├── dashboard-snapshot.ts # Extrator do layout antigo (GIRO 01-07)
    ├── domain.ts         # Tipos de domínio e parsers
    ├── format.ts         # Formatadores pt-BR (moeda, data, número)
    └── mapping.ts        # Sugestão inteligente de mapeamento de colunas
```

---

## 🌿 Fluxo de Trabalho de Desenvolvimento

1. Crie uma branch para sua feature ou correção:
   ```bash
   git checkout -b feature/minha-feature
   ```
2. Faça suas alterações seguindo o estilo de código existente.
3. Adicione testes para novos comportamentos ou correções de bugs.
4. Execute todas as validações (`npm test`, `npm run typecheck`, `npm run lint`).
5. Faça commit das alterações seguindo o padrão convencional:
   ```bash
   git commit -m "feat(area): descrição clara da alteração"
   ```
6. Envie para o repositório remoto:
   ```bash
   git push origin feature/minha-feature
   ```
7. Abra um **Pull Request** no GitHub.

---

## 📝 Padrões de Código

- **TypeScript**: Estrito (strict mode), sem uso de `any` implícito.
- **Estilização**: Tailwind CSS v4.
- **Comentários**: Apenas onde necessário para esclarecer lógica complexa (conforme regras do projeto).
- **Caminhos**: Sempre use caminhos relativos ou alias `@/` apontando para `src/`.

---

## 📞 Suporte

Dúvidas sobre o projeto? Entre em contato com a equipe de suprimentos da Fundação Butantan.

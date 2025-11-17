# TrendlyAI PWA

Aplicação principal da TrendlyAI construída em Next.js (App Router) com Supabase. Este guia resume como preparar o ambiente, rodar a aplicação, validar mudanças e contribuir sem bagunçar o repositório.

## Requisitos
- Node.js 20.x LTS e npm 10+
- Git
- macOS, Linux ou WSL são recomendados

## Primeiros passos
1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie o arquivo de exemplo de variáveis de ambiente:
   ```bash
   cp .env.local.example .env.local
   ```
3. Preencha `.env.local`. Valores seguros para desenvolvimento:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=placeholder-supabase-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=placeholder-anon-key
   NEXT_PUBLIC_USE_MOCK_SUBSCRIPTION=true
   NEXT_PUBLIC_MOCK_SUBSCRIPTION_SCENARIO=active
   NEXT_PUBLIC_USE_MOCK_HELP=true
   NEXT_PUBLIC_MOCK_HELP_SCENARIO=default
   ADMIN_API_TOKEN=dev-admin-token
   ```
4. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
   Acesse http://localhost:3000.

## Rotas úteis
- `/` landing pública (redireciona usuários autenticados)
- `/login`, `/register`, `/forgot-password`
- `/dashboard`, `/tools`, `/tracks`, `/chat`, `/profile`, `/settings`
- `/onboarding` e `/test-supabase` para validar fluxo inicial/Supabase
- `/debug-auth` para diagnósticos simples

## Testes rápidos
Com o dev server rodando, execute:
```bash
npm run smoke:dev [baseURL]
```
Por padrão verifica `http://localhost:3000` em `/`, `/api/auth/admin`, `/test-supabase` e `/help`.

Playwright está configurado em `tests/playwright`. Para rodar:
```bash
npx playwright test
```
Configure `PLAYWRIGHT_BASE_URL` se necessário.

## Qualidade
- Lint: `npm run lint`
- Typecheck: `npx tsc -p tsconfig.json --noEmit`
- Rodar lint e typecheck antes de abrir PR é obrigatório.

## Supabase
- Variáveis de produção devem ser configuradas no Vercel (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` etc.).
- Os arquivos de schema e seed agora vivem em `supabase/migrations` e `supabase/seed`.
- Para smoke tests rápidos no painel, use `/test-supabase`.

## Padrões de contribuição
- Mantenha PRs pequenos e focados. Inclua uma checklist de validação.
- Evite expor segredos no cliente. Para operações com service role, use rotas server-side.
- Prefira feature flags/env vars a criar infraestrutura nova.
- Consulte `AGENTS.md` e os documentos em `docs/` para contextos (UX, desempenho, Supabase).

## Ferramentas úteis
- `scripts/smoke-dev.mjs`: garante que rotas básicas respondem 200 durante o desenvolvimento.
- `docs/` guarda guias de deploy, troubleshooting, performance etc.

Manter o repositório limpo significa remover protótipos legados, evitar arquivos temporários e seguir o fluxo acima. Se algo não estiver documentado, abra uma issue antes de adicionar novos diretórios ou stacks.

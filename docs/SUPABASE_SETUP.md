# 📦 Supabase Setup

Atualização 2025: o front-end legados (CRA) e o backend em FastAPI/Mongo foram removidos. Toda a integração com Supabase acontece dentro da PWA em `src/`. Use este guia para preparar o ambiente local e aplicar o schema com segurança.

---

## Dependências já instaladas
- `@supabase/supabase-js@^2.57.4`
- `@supabase/auth-helpers-nextjs@^0.10.0`
- `@supabase/ssr`, `@supabase/auth-ui-react`, `@supabase/auth-ui-shared`
- Tipagens em `src/types/database.ts`

## Variáveis de ambiente (`.env.local`)
```env
NEXT_PUBLIC_SUPABASE_URL=placeholder-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=placeholder-anon-key
SUPABASE_SERVICE_ROLE_KEY=placeholder-service-role
ADMIN_API_TOKEN=dev-admin-token

# Flags de mock (para desenvolvimento)
NEXT_PUBLIC_USE_MOCK_SUBSCRIPTION=true
NEXT_PUBLIC_MOCK_SUBSCRIPTION_SCENARIO=active
NEXT_PUBLIC_USE_MOCK_HELP=true
NEXT_PUBLIC_MOCK_HELP_SCENARIO=default
```
> **Produção (Vercel):** defina `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` e demais segredos apenas nas envs do projeto.

## Arquivos relevantes no front-end
| Arquivo | Função |
| --- | --- |
| `src/lib/supabase.ts` | Cliente público (anon key) usado no app |
| `src/lib/supabase-admin.ts` | Cliente server-side com service role |
| `src/app/api/auth/admin/route.ts` | Endpoint protegido por `ADMIN_API_TOKEN` para utilidades admin |
| `src/app/test-supabase/page.tsx` | Página de diagnóstico que confirma conexão |
| `src/contexts/AuthContext.tsx` | Provider que lida com sessão Supabase |

## Schema e dados
O schema oficial e arquivos seed estão em `supabase/migrations` e `supabase/seed`. Aplique na ordem:
1. `create_extensions.sql`
2. `create_tables.sql`
3. `functions_and_triggers.sql`
4. `policies_and_rls.sql`
5. `buckets_setup_safe.sql`
6. `seed_data.sql`

> Rodar: abra o editor SQL do Supabase, cole cada arquivo e execute em sequência. Evite scripts locais com credenciais embutidas.

### Buckets recomendados
- `avatars` – público para fotos de perfil
- `attachments` – público para uploads de chat
- `content` – assets gerais

## Testes rápidos
1. Suba o dev server: `npm run dev`.
2. Rode o smoke: `npm run smoke:dev [baseURL]`.
3. Abra `/test-supabase` para confirmar que a API responde (mesmo com dados mockados).
4. Para fluxos UI básicos, execute `npx playwright test` (usa `PLAYWRIGHT_BASE_URL`, default `http://localhost:3000`).

## Migração / sincronização de dados
- **Chats** → `conversations`, `conversation_participants`, `messages`.
- **Ferramentas e trilhas** → tabelas `tools`, `tracks`, `user_tools`, `user_tracks`.
- **Perfis** → `profiles` (criados automaticamente via trigger `handle_new_user`).
- O mock atual vive em `src/lib/mockData`. Use feature flags para ligar/desligar conforme os dados reais entram.

## Checklist antes de subir para produção
- [ ] `.env.local` preenchido e testado.
- [ ] Schema aplicado na ordem acima.
- [ ] Buckets criados no Supabase Storage.
- [ ] `npm run lint` e `npx tsc --noEmit` sem erros.
- [ ] `npm run smoke:dev` passa com server rodando.
- [ ] Rotas protegidas verificadas (login → dashboard).

Mantemos este arquivo como fonte de verdade para Supabase. Se precisar recuperar a versão antiga (CRA/Python), consulte o histórico git antes do cleanup de março/2025.***

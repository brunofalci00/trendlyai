# Supabase Assets

Todos os artefatos de banco vivem aqui:

- `supabase/migrations/` – scripts SQL aplicados em ordem:  
  `create_extensions.sql` → `create_tables.sql` → `functions_and_triggers.sql` → `policies_and_rls.sql` → `buckets_setup_safe.sql` → `seed_data.sql` (+ arquivos auxiliares como `profile_progress_functions.sql` e `user_tracks_constraints.sql`).
- `supabase/seed/` – inserts de dados de exemplo (`seed_all_data.sql` para lotes completos, arquivos individuais por tabela).

### Como aplicar
1. Configure `psql` ou use o editor SQL do Supabase.
2. Execute cada arquivo na ordem definida acima.
3. Rode os arquivos de constraints/funcs adicionais conforme necessário.
4. Use os arquivos em `supabase/seed/` apenas em ambientes de desenvolvimento (não subir dados sensíveis).

> Scripts que estavam em `context/Supabase/*` foram migrados para cá em março/2025. Evite criar cópias paralelas em `docs/` ou na raiz.

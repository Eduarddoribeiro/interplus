# Banco

- Este é o banco de **produção**. Nada daqui é executado por você: ver `docs/operacao/banco.md`.
- Nunca editar um SQL já aplicado; criar outro. Arquivo novo entra na tabela de `docs/operacao/banco.md` (há teste que cobra).
- Todo SQL: `begin`/`commit`, comentário dizendo o que cria e o que **não** muda, RLS ligado, `revoke` de `anon`, `grant` só do necessário.
- Função `SECURITY DEFINER`: `set search_path = ''`, nomes com `public.`, `revoke all ... from public, anon` e a checagem de quem chama logo no começo.
- Entregar junto a consulta de verificação (só leitura, sem dado pessoal) e a de reversão.
- Mudou uma função que a demo imita? Mudar `src/demo/client.js` no mesmo PR.

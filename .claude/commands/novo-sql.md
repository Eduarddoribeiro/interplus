---
description: Prepara um SQL para o Supabase, com verificação e reversão, sem executar nada.
---
Prepare o SQL para: $ARGUMENTS

1. Leia `supabase/CLAUDE.md` e `docs/operacao/banco.md`.
2. Crie `supabase/migrations/<data>_<assunto>.sql`, aditivo, e a linha na tabela de `docs/operacao/banco.md` como "falta aplicar".
3. Leve a mudança para `src/demo/client.js` e `seed.js`.
4. Entregue ao usuário: o que faz em palavras simples, o que não muda, a consulta de verificação com o resultado esperado e a de reversão.
5. **Não execute.** Só marque "aplicado e conferido" quando o usuário colar o resultado da verificação.

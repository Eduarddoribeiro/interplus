# Serviços

- Único lugar que fala com o Supabase. Sem React e sem regra de negócio (ela fica em `src/helpers`).
- Sempre `if (error) throw error`. Nunca devolver lista vazia no lugar do erro: a tela diria que está tudo em dia.
- `select` com as colunas pelo nome. Saúde nunca vem junto com outra consulta.
- Consulta nova: conferir se `src/demo/client.js` a cobre.

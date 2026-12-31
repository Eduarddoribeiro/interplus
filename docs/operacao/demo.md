# Modo demonstração

- Com `VITE_DEMO=1`, `src/lib/supabase.js` troca o cliente real por `createDemoClient()` (`src/demo/client.js`). Ele imita o que o painel usa do supabase-js (select com relações, filtros, insert/update/delete, rpc e auth) sobre tabelas na memória.
- Os dados vêm de `src/demo/seed.js`: inventados, determinísticos e com datas calculadas a partir de hoje. Os telefones usam o DDD 00, que não existe.
- O que o visitante muda fica na `sessionStorage` da aba. A faixa "Demonstração" no topo tem o botão "Restaurar dados".
- O login já vem preenchido, e qualquer senha entra. No menu aparece "Visitante", nunca o nome de alguém real.
- O build normal não inclui a demo: o módulo só é carregado quando `VITE_DEMO=1`.
- Na demo, a raiz `/` abre direto o painel (`App.jsx`), e o `vite.config.js` troca o título, a descrição e as tags `og:` do `index.html` por textos do CRM, para o cartão do link no LinkedIn. A imagem do cartão é `public/og-demo.png` (1200×630); se o endereço da demo mudar, atualizar `DEMO_URL` no `vite.config.js`.
- Deploy da demo: um projeto **separado** na Vercel, a partir do mesmo repositório, com só `VITE_DEMO=1` nas variáveis (sem as do Supabase).
- Se o painel passar a usar uma consulta nova (filtro, relação ou rpc), conferir se `src/demo/client.js` a cobre e se `seed.js` tem os campos.
- Demo sem a marca do Inter, para apresentar o CRM a outras escolas: outro projeto na Vercel com `VITE_DEMO=1` e `VITE_BRAND=exemplo`. Vira "Escola de Futebol Exemplo", com logo e favicon próprios (`public/exemplo/`), azul no lugar do vermelho (`tailwind.config.js`), sem o WhatsApp da escola, "sistema financeiro" no lugar do Sogni, cidade e campeonato fictícios e título do cartão "CRM para escolas de futebol" (sem imagem). Sem `VITE_BRAND`, tudo continua com a marca do Inter (site real e demo do LinkedIn). Textos da marca em `src/constants/brand.js`: texto novo com o nome da escola, Sogni ou cidade deve usar `BRAND`, nunca o nome fixo.
- Rodar a demo neutra: `VITE_DEMO=1 VITE_BRAND=exemplo npx vite --port 5174` (a variável precisa estar no terminal, não no `.env`, porque o Tailwind lê a cor dela).

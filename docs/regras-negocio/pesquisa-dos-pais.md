# Pesquisa dos pais

Pesquisa anônima do ano (`/pesquisa`) e o resultado no painel (`/admin/pesquisa`).

**Código:** `src/pages/ParentSurvey.jsx`, `src/admin/pages/ParentSurveyResults.jsx`, `src/services/parentSurvey.js`, `src/helpers/parentSurvey.js`, `src/constants/parentSurvey.js`

## Regras

- Anônima por padrão. Só quem escolhe, no fim, deixa nome e WhatsApp, com aviso claro de que a resposta deixa de ser anônima. Nunca gravar dado que identifique sem essa escolha.
- Sem ligação com contatos. O banco guarda só o dia, sem a hora.
- A nota de 1 a 5 é a única pergunta obrigatória.
- O público grava só pela função `public_survey_submit`; a equipe lê e apaga (com confirmação).
- Para um novo ano, trocar `SURVEY_SEASON` e `SURVEY_CLOSES_AT`. O encerramento é só na tela: o banco ainda aceita envio direto pela função.

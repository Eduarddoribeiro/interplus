---
description: Planeja uma mudança antes do código. Usar em qualquer pedido que não seja trivial.
---
Planeje sem escrever código: $ARGUMENTS

1. Leia `STATE.md`, a regra do módulo em `docs/regras-negocio/` e o código que já existe.
2. Se faltar uma decisão que só o usuário pode tomar, pergunte. O que tem padrão óbvio, decida e diga.
3. Escreva `docs/planejamento/<assunto>.md` com: o pedido, o que muda para quem usa, regras (as que viram teste), arquivos, SQL se houver, e o que fica de fora.
4. Responda quatro perguntas de segurança: quem poderia abusar disto; que dado novo aparece e para quem (equipe, família, professor, público); que limite precisa existir; o que acontece se falhar no meio.
5. Divida em PRs pequenos. Mostre o plano e espere o ok.

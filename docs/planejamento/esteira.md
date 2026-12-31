# Esteira: do Meu quadro ao PR

Status: aprovado em 2026-12-31 e implementado. SQL aplicado e conferido. Falta ligar a chave e testar com um card real.

## O pedido

Colocar um card no Meu quadro, arrastar, e o Claude fazer a tarefa quando for programação deste CRM.

## Como ficaria

1. O card ganha a marca **"Programação do CRM"**. Só card marcado entra: tarefa da escola nunca sai do quadro, e o Claude não precisa adivinhar.
2. Arrastar o card marcado para **Em andamento** é a ordem de começar. Backlog e A fazer continuam sendo só lista.
3. O Claude Code, aberto no computador, vigia a fila a cada minuto (`/esteira vigiar`), faz o card e abre o PR.
4. O card mostra a situação: na fila, fazendo, com dúvida (e qual), PR pronto (com o link).
5. O usuário revisa, aprova o merge e arrasta para Concluído.

## Acesso ao banco

O Claude não ganha acesso ao banco. Ganha uma chave que só abre a fila:

- `esteira_fila(chave)`: devolve número, título, descrição e checklist dos cards marcados e em andamento do dono da chave. Mais nada.
- `esteira_situacao(chave, card, situacao, texto)`: grava só a situação e o link. Não cria, não move e não apaga card.
- O banco guarda só o hash da chave, que pode ser trocada ou desligada na hora. A chave fica num arquivo fora do git, lida por um script (`scripts/esteira/`), nunca pela conversa.

## Segurança

- **Quem poderia abusar:** quem tiver a chave leria os cards de programação do dono. Por isso ela não alcança contato, aluno nem card sem marca.
- **Dado exposto:** o texto do card. Não escrever nome de aluno nem telefone em card marcado; o quadro avisa ao lado da marca.
- **Limite:** um card por vez; merge e SQL continuam pedindo o ok.
- **Se falhar no meio:** o card fica "com dúvida", com o motivo, e nada vai para a `main`.

## Limites

O computador precisa estar ligado, com o Claude Code aberto. Um card por vez: se houver outro em andamento, o novo espera.

## Partes

1. SQL (marca, situação, chave e as duas funções) e demo.
2. Marca e situação no quadro.
3. Script e o `/esteira` lendo a fila.

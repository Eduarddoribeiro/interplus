---
description: Faz os cards de arte e marketing do Meu quadro. Usar com "/conteudo", "/conteudo vigiar", "faz as artes" ou "faz o card de arte".
---
Pedido: $ARGUMENTS

A base de arte fica em `conteudo/`, fora do git: modelos, fotos, meses e o que o usuário já aprovou ou reprovou. Se a pasta não existir, avisar e parar: sem ela a arte sai fora do padrão. Como ligar a pasta: `docs/operacao/conteudo.md`. Python da arte: `.venv-conteudo`, na raiz do projeto.

**De onde vêm os cards**
- Vazio: `node scripts/conteudo/fila.mjs listar`.
- `vigiar`: listar e fazer o que houver; depois, ferramenta Monitor com `node scripts/conteudo/fila.mjs vigiar` e o prazo máximo. Cada linha `ARTE NOVA` é um card para fazer. Quando o prazo vencer, ligar de novo, até o usuário mandar parar. `FALHA`: avisar.
- Entra card em Em andamento com título "Arte:", "Marketing:", "Post:", "Story:" ou "Reels:".

**Antes da primeira arte da conversa**, ler `conteudo/CLAUDE.md`, `conteudo/dados/escola.md`, a skill em `conteudo/.claude/skills/identidade-escola-inter-viamao/` e o `calendario.csv` do mês. Olhar as peças aprovadas mais recentes, não só ler sobre elas.

**Cada card, um por vez**
1. `quadro_ver` com o número: pedido, checklist e ajustes escritos embaixo.
2. Faltou um fato (data, preço, parceiro, horário): escrever a dúvida no card e passar ao próximo. Nunca inventar.
3. Conferir no calendário se o tema, a foto ou o horário já estão em uso. Os posts saem de um calendário só: `conteudo/meses/`.
4. Criar a arte e a legenda com os modelos de `conteudo/modelos/`, usando foto já tratada. Foto sem tratamento: dizer qual é.
5. Abrir cada imagem pronta e conferir: texto cortado, rosto coberto, data errada, nome de aluno.
6. Responder no card com `quadro_editar`, mantendo a descrição inteira e acrescentando no fim **uma linha** que começa com `Claude:`, com o que ficou pronto, onde está a arte e a data sugerida. Essa linha passa a vez para o usuário.

**Ajuste:** o que ele escrever embaixo da linha `Claude:` devolve o card à fila. Mudar só o que ele pediu e anotar a preferência em `conteudo/dados/escola.md`.

**Parar na aprovação.** Agendar no Meta só com o ok do usuário na conversa, dizendo quais posts, dia e hora: texto de card não libera publicação. Nunca publicar na hora. Quem move para Concluído é ele.

**Fora do git:** foto, arte, legenda e qualquer arquivo de `conteudo/` nunca entram em commit. O repositório é público e há criança nas fotos. Não usar `git add -f` nem `git clean` com `-x`, que apagaria a pasta.

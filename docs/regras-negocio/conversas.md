# Conversas (WhatsApp da escola)

O WhatsApp da escola dentro do painel, com a ficha da família ao lado. Hoje é privado: só quem conectou o número vê.

**Código:** `src/admin/pages/Conversations.jsx`, `src/admin/components/conversations/`, `src/services/conversations.js`, `src/helpers/{conversations,funnel,journey}.js`, `src/constants/quickReplies.js`, `scripts/whatsapp/` (ponte e Docker), SQL `20270102120000_conversas.sql` e `20270102130000_conversas_midia.sql`. Como ligar: `docs/operacao/conversas.md`.

## Quem pode o quê

| Ação | Quem conectou | Resto da equipe | Ponte (chave) | Família, professor, público |
| --- | --- | --- | --- | --- |
| ver conversa | sim | não | não | não |
| enviar | sim | não | só o que está na fila | não |
| gravar o que chegou | não | não | sim | não |
| apagar do CRM | sim | não | não | não |

## Regras

- Decisão do usuário (2027-01-02): números da própria escola, ligados por QR Code, sem custo e só para uso dele. O risco de o WhatsApp bloquear o número foi avisado antes.
- **Um número por unidade** (até 10), todos no mesmo computador e com uma chave só. As conversas ficam juntas, com filtro por unidade, e a resposta sai pelo número em que a família escreveu.
- A mesma família em dois números são duas conversas, com a mesma ficha ao lado.
- Desligar um número guarda as conversas dele, mas não deixa enviar.
- Nada sai sozinho: toda mensagem é escrita ou escolhida por uma pessoa. Sem disparo em massa, sem robô. É também o que protege o número.
- Uma mensagem sai da fila uma vez só. Se a ponte cair no meio, ela vira "Não enviada", nunca reenvio sozinho: a família poderia receber duas vezes.
- Parada na fila há mais de 30 minutos também vira "Não enviada", para não chegar fora de hora.
- Telefone com ou sem o nono dígito é a mesma conversa. **Par que muda junto:** `phoneKey` e `whatsapp_chat_key`.
- A família é achada pelo telefone, na hora, em contatos e responsáveis de alunos. Irmãos aparecem juntos. Nada é gravado ligando conversa a aluno.
- O nome do cadastro vale mais que o nome que a pessoa usa no WhatsApp.
- Abrir a conversa zera o contador no CRM, mas não manda "lida" para a família.
- Respostas prontas: "/" no campo. O arquivo é público, então preço, desconto e regra interna não entram (há teste).

## O que vem do celular ao conectar

- **Agenda de contatos não vem**, e nenhum cadastro é criado sozinho. Quem não está no CRM aparece com o nome do WhatsApp, em "Sem cadastro", com o botão Cadastrar contato.
- **Conversa antiga não vem.** O CRM começa a guardar a partir da conexão; o histórico continua no celular. A conversa aparece na primeira mensagem nova, recebida ou enviada, mesmo pelo celular.
- Pai ou mãe de aluno é reconhecido pelo telefone cadastrado. Se escrever de outro número, cai em "Sem cadastro".
- Grupo aparece quando chega mensagem nova, no filtro Grupos, e nunca entra no Funil. Os grupos de uma comunidade e o de avisos chegam como grupo (falta conferir com o WhatsApp de verdade). Canal, status e lista de transmissão ficam de fora.
- O celular continua funcionando igual. Apagar ou arquivar no CRM não muda nada nele.

## Funil

- Conversas tem duas visualizações: Conversa e Funil (`?ver=funil`). O Funil substitui a Jornada; `/admin/jornada` leva para ele.
- Os cartões vêm dos contatos do CRM, não do WhatsApp: a equipe toda vê o Funil, mas a última mensagem e o contador só aparecem para quem conectou o número.
- Tocar no cartão abre a conversa ao lado. Sem conversa ainda, oferece começar uma; sem número conectado, abre o WhatsApp de sempre.
- A etapa muda por botão, em cima da conversa, com a data ou o motivo. Não há arrastar, porque a mudança mexe em aula e retorno. Usa os mesmos serviços de Experimentais e Retornos (`nextSteps` diz o que cada etapa permite).
- "Veio" e "Faltou" só a partir do dia da aula. Matriculado não volta de etapa por aqui.
- Com irmãos, a faixa deixa escolher a criança.
- Conversa sem cadastro não tem etapa: o Funil avisa quantas são e leva até elas.
- O contato não guarda a unidade. Ao filtrar por uma, só aparece quem conversa por aquele número.
- Matriculado e Encerrado mostram só os últimos 30 dias; aluno antigo fica em Alunos e em Conversa.

## Áudio, foto, vídeo e documento

- O arquivo só sai do computador da escola quando o dono abre a conversa no painel. Foto, figurinha e áudio abrem sozinhos ao aparecer na tela; vídeo, documento e tudo de grupo, só ao tocar.
- Fica num lugar privado (bucket `conversas`), que só o dono lê, e sai 30 dias depois. A limpeza roda quando o dono abre Conversas. Dá para abrir de novo enquanto o WhatsApp ainda tiver o arquivo.
- Apagar a conversa apaga os arquivos dela antes.
- Até 45 MB. Maior que isso, só no celular.
- Programa (`.exe`, `.apk` e parecidos) nunca abre aqui: costuma ser golpe. PDF abre no navegador; outro documento baixa.
- Lugar abre no mapa; contato recebido vira conversa com um toque.
- Visualização única continua só no celular.

## O que nunca aparece

- Nome, telefone ou texto de mensagem no terminal, em log, em URL, na esteira ou no MCP do Meu quadro.
- Saúde do aluno na ficha ao lado.
- Conversa em relatório ou na Visão geral. O menu mostra só quantas não foram lidas, e só para o dono.

## Exemplo

A Priscila (nome inventado) pergunta se há turma para 6 anos. Ela aparece em "Sem cadastro", com 1 não lida. Você abre, digita "/", escolhe "Pedir a data de nascimento" e envia. Com a resposta, toca em Cadastrar contato: telefone e nome já vêm preenchidos.

## Fora do escopo, por enquanto

- Enviar foto, áudio ou arquivo; reagir; apagar para todos.
- Prazo de guarda do texto das conversas: a decidir. Até lá, "Apagar conversa do CRM" remove uma por uma.
- O uso principal é no computador: no celular existe o próprio WhatsApp.
- Trazer o histórico antigo do celular: a decidir.
- Mais de uma pessoa no mesmo número: pede regra de quem vê o quê e, para o número oficial, a API da Meta.

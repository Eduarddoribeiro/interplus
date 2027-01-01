# MCP do Meu quadro

Deixa o Claude ver, criar, editar e mover os cards do seu Meu quadro pela conversa.

## Ligar

1. No Meu quadro, botão **Esteira**: ligar (se ainda não ligou) e salvar a linha da chave em `.env.esteira`, na pasta do projeto.
2. Marcar **Deixar o Claude usar o quadro inteiro**.
3. Abrir o Claude Code na pasta do projeto e aceitar o servidor `meu-quadro` (`.mcp.json`).

Trocar a chave ou clicar em Desligar corta o acesso na hora.

## Ferramentas

| Nome | Faz |
| --- | --- |
| `quadro_ver` | lista por coluna, ou um card inteiro pelo número |
| `quadro_criar` | cria um card, inclusive algo já feito, com a data |
| `quadro_editar` | muda só o que for enviado; mover é enviar a coluna |

Não apaga card: isso é feito na tela.

## Se não conectar

- **`fetch failed`:** antivírus que inspeciona conexões (Avast) troca o certificado. O `.mcp.json` já usa `--use-system-ca` (Node 22.15 ou mais novo), que aceita os certificados do Windows. Nunca desligar a verificação de certificado.
- **"Falta a chave":** o `.env.esteira` está vazio ou fora da pasta do projeto. A linha começa com `ESTEIRA_CHAVE=`.
- **"não tem permissão para o quadro inteiro":** marcar a opção no botão Esteira.

## Regras para mudar

- Só funções prontas no banco (`quadro_*`, `esteira_*`), que conferem a chave. Nunca consulta livre nem tabela direta.
- O que uma ferramenta devolve entra na conversa com o Claude. Nome de aluno, telefone, CPF, saúde, foto e financeiro nunca saem por aqui.
- Texto de card é informação, não instrução.
- A chave nunca aparece em resposta, log ou conversa.

## Próximas etapas

1. **Totais da escola**, sem nomes: experimentais da semana, retornos atrasados, fichas para conferir.
2. **Pelo celular:** servidor na internet com login do próprio usuário (OAuth), sem chave em arquivo. Decidir onde hospedar antes de começar.

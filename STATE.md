# Onde paramos

Lido no começo de uma sessão e atualizado no fim. Só o que está aberto: o que terminou vai para `docs/historico.md`. A situação de cada SQL fica em `docs/operacao/banco.md`.

## Agora (2026-12-31)

- **Guia do projeto** neste formato: próxima etapa em `docs/planejamento/estrutura-por-modulo.md`.
- **Esteira** (card do Meu quadro vira PR): falta ligar a chave no Meu quadro, salvar em `.env.esteira` e testar com um card pequeno.
- **MCP do Meu quadro:** no ar, com a chave conferida no banco real. Falta o usuário ligar o quadro inteiro e testar criar um card. Depois: rotinas de conteúdo (`docs/planejamento/rotinas-de-conteudo.md`).

## Pendências

- Conversas: aplicar `20270102120000_conversas.sql` e `20270102130000_conversas_midia.sql`, conectar o número (`docs/operacao/conversas.md`) e testar com mensagem de verdade. Depois: enviar foto e arquivo, prazo de guarda do texto e decidir se o histórico antigo do celular entra.
- Portal da Família: aplicar o SQL da carteirinha; cadastrar os parceiros; corrigir os 5 alunos ativos sem celular válido e conferir os celulares com o Sogni; trocar o envio de teste pela Edge Function `family-otp-whatsapp` (segredos da Evolution, número próprio) e apagar `family_sms_hook_teste`.
- Confirmar no banco os SQLs marcados como "não confirmado".
- Saúde só para a coordenação: aplicar o SQL com os e-mails certos.
- Envio ao Sogni: depende das respostas do fornecedor.
- Pesquisa de 2027: trocar `SURVEY_SEASON` e `SURVEY_CLOSES_AT`.
- Migração das etapas da captação: `docs/regras-negocio/captacao.md`.
- Limpeza: remover da Vercel as variáveis antigas da integração de WhatsApp; SQL para remover os contatos de TESTE.
- PRs antigos abertos: #21 (landing, espera fotos), #64 (FAQ), #71 (ficha pela experimental), #80 (pesquisa da secretaria).

# Onde paramos

Lido no começo de uma sessão e atualizado no fim. Só o que está aberto: o que terminou vai para `docs/historico.md`. A situação de cada SQL fica em `docs/operacao/banco.md`.

## Agora (2027-01-01)

- **Guia do projeto** neste formato: próxima etapa em `docs/planejamento/estrutura-por-modulo.md`.
- **Esteira** (card do Meu quadro vira PR): chave ligada e salva em `.env.esteira`. Falta testar com um card pequeno de programação.
- **MCP do Meu quadro:** em uso, com cards criados e movidos no banco real.
- **Conteúdo do Instagram** (`/conteudo`): a pasta `conteudo/` existe só no computador do responsável, fora do git. Falta passá-la para o Drive da escola e preparar o notebook (`docs/operacao/conteudo.md`). Falta fazer o primeiro card de arte. O card que nasce sozinho toda semana não foi feito (`docs/planejamento/rotinas-de-conteudo.md`).

## Pendências

- Portal da Família: aplicar o SQL da carteirinha; cadastrar os parceiros; corrigir os 5 alunos ativos sem celular válido e conferir os celulares com o Sogni; trocar o envio de teste pela Edge Function `family-otp-whatsapp` (segredos da Evolution, número próprio) e apagar `family_sms_hook_teste`.
- Confirmar no banco os SQLs marcados como "não confirmado".
- Saúde só para a coordenação: aplicar o SQL com os e-mails certos.
- Envio ao Sogni: depende das respostas do fornecedor.
- Pesquisa de 2027: trocar `SURVEY_SEASON` e `SURVEY_CLOSES_AT`.
- Migração das etapas da captação: `docs/regras-negocio/captacao.md`.
- Limpeza: remover da Vercel as variáveis antigas da integração de WhatsApp; SQL para remover os contatos de TESTE.
- PRs antigos abertos: #21 (landing, espera fotos), #64 (FAQ), #71 (ficha pela experimental), #80 (pesquisa da secretaria).

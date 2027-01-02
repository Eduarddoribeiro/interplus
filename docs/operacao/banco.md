# Banco (Supabase de produção)

Dados reais de menores. Quem executa SQL é o usuário, no SQL Editor.

## Como um SQL entra

1. Arquivo novo em `supabase/migrations/` (nunca editar um já aplicado), aditivo sempre que der.
2. Explicação em palavras simples, com a consulta de verificação e a de reversão.
3. O usuário executa e cola o resultado da verificação. "Success" não prova nada.
4. A tabela abaixo muda para "aplicado e conferido" e o PR que depende dele pode ir para a `main`.

Apagar ou converter dado vai em duas publicações: primeiro o código para de usar, depois sai a coluna.

## Situação

O histórico de migrations do Supabase **não** está alinhado com esta pasta; a verdade é esta tabela. "Não confirmado" quer dizer que ninguém registrou a verificação.

| Arquivo | O que faz | Situação |
| --- | --- | --- |
| `20260805163338_remote_schema.sql` | retrato parcial do banco | não confirmado |
| `20260805170000_add_contacts_preferred_days.sql` | dias preferidos do contato | não confirmado |
| `20260823120000_add_increment_schedule_experimentals_rpc.sql` | contagem de experimentais por horário | não confirmado |
| `20260823130000_add_training_group_schedule_id_to_experimental_sessions.sql` | horário da turma na experimental | não confirmado |
| `20260823140000_add_modality_unit_training_group_to_contacts.sql` | modalidade, unidade e turma no contato | não confirmado |
| `20261030120000_pos_matricula.sql` | alunos, matrículas, eventos | aplicado (2026-10-30) |
| `20261031120000_numero_camisa.sql` | camisa e goleiro | aplicado (2026-10-31) |
| `20261102120000_formulario_matricula.sql` | ficha pela família | aplicado e conferido (2026-11-02) |
| `20261103120000_fichas_conferidas.sql` | conferência da ficha | aplicado e conferido (2026-11-03) |
| `20261104120000_tarefas_equipe.sql` | tarefas da equipe | não confirmado |
| `20261107120000_saude_coordenacao.sql` | saúde só para quem foi liberado | falta aplicar |
| `20261126120000_tarefas_dias_uteis.sql` | repetição em dias úteis | não confirmado |
| `20261218120000_pesquisa_pais.sql` | pesquisa dos pais | aplicado e conferido (2026-12-18) |
| `20261230120000_portal_familia.sql` | portal da família | aplicado e conferido (2026-12-30) |
| `20261230130000_portal_familia_hook_teste.sql` | envio de código de TESTE | aplicado (2026-12-30); sai com a Edge Function |
| `20261231120000_portal_familia_carteirinha.sql` | mais dados na carteirinha | falta aplicar |
| `20261231130000_meu_quadro.sql` | quadro pessoal | aplicado e conferido (2026-12-31) |
| `20261231140000_esteira.sql` | marca de programação, situação e chave da esteira | aplicado e conferido (2026-12-31) |
| `20261231150000_mcp_meu_quadro.sql` | quadro inteiro para o Claude, com permissão separada | aplicado e conferido (2026-12-31) |
| `20270102120000_conversas.sql` | conversas do WhatsApp e a chave da ponte | falta aplicar |
| `20270102130000_conversas_midia.sql` | áudio, foto, vídeo e documento das conversas, em bucket privado | falta aplicar (depois do anterior) |

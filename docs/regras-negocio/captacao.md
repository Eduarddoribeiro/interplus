# Captação: do contato à matrícula

Contatos, experimentais, retornos, lista de interesse e etapas.

**Código:** `src/services/contacts.js`, `src/services/schedule.js`, `src/services/publicRegistration.js`, `src/helpers/{followUpRules,experimentalRules,journey,contactTimeline}.js`, `src/constants/{contactStatus,followUpRules,lostReasons}.js`

## Regras

- Status do contato (`src/constants/contactStatus.js`): `new_contact`, `pending_confirmation`, `confirmed`, `attended`, `no_show`, `cancelled`, `follow_up`, `waiting_list`, `enrolled`, `lost`.
- Status da experimental: `pending_confirmation`, `confirmed`, `attended`, `no_show`, `cancelled`.
- Retornos: no máximo 3 tentativas em 14 dias (`followUpRules.js`). Cada "Reagendar retorno" conta como uma tentativa. No menu Registrar, "Tentar de novo" tem os atalhos Em 2 dias, Em 3 dias e Em 1 semana (um toque, com Desfazer, que volta data e tentativas por `restoreFollowUp`); "Retorno em outra data" abre a janela com calendário.
- Nomes dos status: sempre `CONTACT_STATUS_LABEL` (ex.: `follow_up` = "Em retorno", `lost` = "Encerrado"), nunca uma lista própria na tela.
- Motivos de encerramento: sempre `LOST_REASON_OPTIONS` e `getLostReasonLabel()` de `constants/lostReasons.js`. Na tela, o motivo é escolhido em botões (`common/LostReasonPicker`), nunca em lista suspensa, e nada vem marcado de antemão. Os códigos antigos que já estão no banco (`financial`, `location`, `no_interest`, `chose_competitor`) só são traduzidos na exibição.
- Irmãos ficam como contatos separados. O aviso de duplicado só aparece quando o telefone e o primeiro nome da criança são iguais.
- Reagendar cancela todas as aulas ativas da criança, não só a mais recente. A falta já remarcada não oferece Reagendar, Programar retorno nem Encerrar.
- Programar retorno é recusado quando já há experimental marcada.
- Experimentais canceladas saem da agenda e ficam no histórico do contato.
- O quadro por etapa é o Funil, dentro de Conversas (`docs/regras-negocio/conversas.md`). Matriculado e Encerrado aparecem só dos últimos 30 dias.

## Migração planejada (não aplicada)

- 7 etapas: `new_contact`, `trial_scheduled`, `trial_done`, `follow_up`, `waiting_list`, `enrolled`, `lost`. O status da aula passa a existir só em `experimental_sessions`.
- Decisões D1–D11 já tomadas; D2 e D3 continuam abertas.
- Só começa quando "Presenças sem baixa" estiver em zero.
- Ao migrar, `public_register` precisa passar a gravar `trial_scheduled`.

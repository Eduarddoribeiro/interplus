# Conversas: ligar o WhatsApp

Tudo roda no computador da escola, sem custo: a Evolution API (Docker) fala com o WhatsApp, e a ponte leva as mensagens ao CRM.

```
WhatsApp ⇄ Evolution (Docker, 127.0.0.1:8085) ⇄ ponte (Node, 127.0.0.1:8086) ⇄ funções whatsapp_ponte_* ⇄ CRM
```

## Primeira vez

1. Aplicar `20270102120000_conversas.sql` e conferir (abaixo).
2. No CRM, abrir Conversas, **Conectar** e salvar a linha em `.env.whatsapp`, na pasta do projeto.
3. Com o Docker Desktop aberto, rodar `npm run conversas`. Na primeira vez baixa a Evolution (cerca de 400 MB) e cria as senhas locais sozinho.
4. No CRM, **Ver conexão** mostra o QR Code. No celular: Aparelhos conectados, Conectar um aparelho.

Depois disso, basta rodar `npm run conversas` ao ligar o computador.

## Saber

- `.env.whatsapp` está fora do git. Nunca colar no chat nem pôr no Drive.
- A Evolution fica na **2.3.8**: a partir da 2.4.0 ela exige ativar licença.
- Ela guarda uma cópia das mensagens no volume `conversas_banco`, neste computador. Apagar a conversa no CRM não apaga essa cópia.
- Trocar a chave ou Desligar corta a ponte na hora. Para tirar o aparelho de vez, desconecte também no celular.
- Parar: Ctrl+C na janela e `docker compose -p conversas stop`.

## Conferir o SQL (só leitura, sem dado pessoal)

```sql
select
  (select count(*) from pg_class where relname in ('whatsapp_links','whatsapp_chats','whatsapp_messages') and relrowsecurity) as tabelas_com_rls,
  (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname like 'whatsapp\_%') as funcoes,
  has_table_privilege('anon', 'public.whatsapp_messages', 'select') as publico_le,
  has_function_privilege('anon', 'public.whatsapp_send(uuid, text, text)', 'execute') as publico_envia;
```

Esperado: `3`, `12`, `false`, `false`.

## Desfazer

Apaga as conversas guardadas no CRM. Contatos e alunos não mudam.

```sql
begin;
drop table public.whatsapp_messages, public.whatsapp_chats, public.whatsapp_links;
drop function public.whatsapp_chat_key(text), public.whatsapp_key_create(), public.whatsapp_status(), public.whatsapp_key_revoke(),
  public.whatsapp_send(uuid, text, text), public.whatsapp_start(text, text), public.whatsapp_ponte_owner(text),
  public.whatsapp_ponte_situacao(text, text, text), public.whatsapp_ponte_receber(text, jsonb), public.whatsapp_ponte_fila(text),
  public.whatsapp_ponte_enviada(text, uuid, text), public.whatsapp_ponte_tique(text, text, text);
commit;
```
